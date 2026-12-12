const Expense = require("../models/Expense");
const RecurringRule = require("../models/RecurringRule");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const safeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const buildFilter = (userId, query) => {
  const filter = { user: userId };
  for (const key of ["type", "category", "paymentMethod"])
    if (query[key])
      filter[key] =
        key === "category" && Array.isArray(query[key])
          ? { $in: query[key] }
          : query[key];
  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = query.from;
    if (query.to) filter.date.$lte = query.to;
  }
  if (query.search) {
    const search = new RegExp(safeRegex(query.search), "i");
    filter.$or = [{ title: search }, { description: search }];
  }
  return filter;
};

exports.getExpenses = asyncHandler(async (req, res) => {
  await materializeDueRules(req.user.id);
  const { page, limit, sort, ...filters } = req.validatedQuery;
  const filter = buildFilter(req.user.id, filters);
  const [data, total] = await Promise.all([
    Expense.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Expense.countDocuments(filter),
  ]);
  res.json({
    data,
    expenses: data,
    count: total,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

async function materializeDueRules(userId) {
  const now = new Date();
  const rules = await RecurringRule.find({
    user: userId,
    active: true,
    nextRunDate: { $lte: now },
  }).lean();
  for (const dueRule of rules) {
    const dueDate = new Date(dueRule.nextRunDate);
    const nextRunDate = new Date(dueDate);
    if (dueRule.frequency === "weekly")
      nextRunDate.setDate(nextRunDate.getDate() + 7);
    if (dueRule.frequency === "monthly")
      nextRunDate.setMonth(nextRunDate.getMonth() + 1);
    if (dueRule.frequency === "yearly")
      nextRunDate.setFullYear(nextRunDate.getFullYear() + 1);
    const rule = await RecurringRule.findOneAndUpdate(
      { _id: dueRule._id, nextRunDate: dueRule.nextRunDate, active: true },
      { $set: { nextRunDate } },
      { new: true },
    );
    if (!rule) continue;
    await Expense.create({
      user: rule.user,
      title: rule.title,
      amount: rule.amount,
      category: rule.category,
      type: rule.type,
      date: dueDate,
      paymentMethod: rule.paymentMethod || "cash",
      description: rule.description || "",
    });
    if (nextRunDate <= now) await materializeDueRules(userId);
  }
}

exports.getExpenseById = asyncHandler(async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id))
    throw new ApiError(400, "Invalid transaction id");
  const expense = await Expense.findOne({
    _id: req.params.id,
    user: req.user.id,
  });
  if (!expense) throw new ApiError(404, "Transaction not found");
  res.json(expense);
});

exports.addExpense = asyncHandler(async (req, res) => {
  const fields = (({
    title,
    amount,
    category,
    type,
    date,
    description,
    paymentMethod,
  }) => ({ title, amount, category, type, date, description, paymentMethod }))(
    req.body,
  );
  const expense = await Expense.create({ ...fields, user: req.user.id });
  res.status(201).json({ message: "Transaction added successfully", expense });
});

exports.updateExpense = asyncHandler(async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id))
    throw new ApiError(400, "Invalid transaction id");
  const fields = (({
    title,
    amount,
    category,
    type,
    date,
    description,
    paymentMethod,
  }) =>
    Object.fromEntries(
      Object.entries({
        title,
        amount,
        category,
        type,
        date,
        description,
        paymentMethod,
      }).filter(([, value]) => value !== undefined),
    ))(req.body);
  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: fields },
    { returnDocument: "after", runValidators: true },
  );
  if (!expense) throw new ApiError(404, "Transaction not found");
  res.json({ message: "Transaction updated successfully", expense });
});

exports.deleteExpense = asyncHandler(async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id))
    throw new ApiError(400, "Invalid transaction id");
  const expense = await Expense.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id,
  });
  if (!expense) throw new ApiError(404, "Transaction not found");
  res.json({ message: "Transaction deleted successfully", expense });
});

exports.getSummary = asyncHandler(async (req, res) => {
  const match = {
    user: require("mongoose").Types.ObjectId.createFromHexString(req.user.id),
  };
  if (req.query.from || req.query.to) {
    match.date = {};
    if (req.query.from) match.date.$gte = new Date(req.query.from);
    if (req.query.to) match.date.$lte = new Date(req.query.to);
  }
  const rows = await Expense.aggregate([
    { $match: match },
    {
      $facet: {
        totals: [{ $group: { _id: "$type", total: { $sum: "$amount" } } }],
        byCategory: [
          { $match: { type: "expense" } },
          { $group: { _id: "$category", total: { $sum: "$amount" } } },
          { $project: { _id: 0, category: "$_id", total: 1 } },
        ],
        byMonth: [
          {
            $group: {
              _id: {
                year: { $year: "$date" },
                month: { $month: "$date" },
                type: "$type",
              },
              total: { $sum: "$amount" },
            },
          },
          {
            $project: {
              _id: 0,
              year: "$_id.year",
              month: "$_id.month",
              type: "$_id.type",
              total: 1,
            },
          },
          { $sort: { year: 1, month: 1 } },
        ],
        dailySpend: [
          { $match: { type: "expense" } },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
              total: { $sum: "$amount" },
            },
          },
          { $project: { _id: 0, date: "$_id", total: 1 } },
          { $sort: { date: 1 } },
        ],
        byPaymentMethod: [
          { $match: { type: "expense" } },
          { $group: { _id: "$paymentMethod", total: { $sum: "$amount" } } },
          { $project: { _id: 0, paymentMethod: "$_id", total: 1 } },
          { $sort: { total: -1 } },
        ],
        topExpenses: [
          { $match: { type: "expense" } },
          { $sort: { amount: -1, date: -1 } },
          { $limit: 5 },
          { $project: { _id: 1, title: 1, amount: 1, date: 1, category: 1 } },
        ],
      },
    },
  ]);
  const result = rows[0];
  const totals = Object.fromEntries(
    result.totals.map((row) => [row._id, row.total]),
  );
  const totalIncome = totals.income || 0;
  const totalExpense = totals.expense || 0;
  res.json({
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    byCategory: result.byCategory,
    byMonth: result.byMonth,
    dailySpend: result.dailySpend,
    byPaymentMethod: result.byPaymentMethod,
    topExpenses: result.topExpenses,
  });
});

exports.exportExpenses = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.user.id, req.query);
  const rows = await Expense.find(filter).sort({ date: -1 }).lean();
  const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  res
    .type("text/csv")
    .set("Content-Disposition", "attachment; filename=transactions.csv");
  res.write("date,title,amount,type,category,paymentMethod,description\r\n");
  for (const row of rows)
    res.write(
      [
        row.date.toISOString(),
        row.title,
        row.amount,
        row.type,
        row.category,
        row.paymentMethod,
        row.description,
      ]
        .map(quote)
        .join(",") + "\r\n",
    );
  res.end();
});

exports.bulkDelete = asyncHandler(async (req, res) => {
  const { ids } = req.body;
  const result = await Expense.deleteMany({
    user: req.user.id,
    _id: { $in: ids },
  });
  res.json({ deletedCount: result.deletedCount });
});
