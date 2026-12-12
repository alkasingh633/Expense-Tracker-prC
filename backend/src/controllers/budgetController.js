const Budget = require("../models/Budget");
const Expense = require("../models/Expense");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");

exports.listBudgets = asyncHandler(async (req, res) =>
  res.json(await Budget.find({ user: req.user.id })),
);
exports.createBudget = asyncHandler(async (req, res) =>
  res.status(201).json(await Budget.create({ ...req.body, user: req.user.id })),
);
exports.updateBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: req.body },
    { returnDocument: "after", runValidators: true },
  );
  if (!budget) throw new ApiError(404, "Budget not found");
  res.json(budget);
});
exports.deleteBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id,
  });
  if (!budget) throw new ApiError(404, "Budget not found");
  res.json({ message: "Budget deleted" });
});
exports.getBudgetStatus = asyncHandler(async (req, res) => {
  const [year, month] = req.query.month.split("-").map(Number);
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  const [budgets, spent] = await Promise.all([
    Budget.find({ user: req.user.id }).lean(),
    Expense.aggregate([
      {
        $match: {
          user: require("mongoose").Types.ObjectId.createFromHexString(
            req.user.id,
          ),
          type: "expense",
          date: { $gte: start, $lt: end },
        },
      },
      { $group: { _id: "$category", spent: { $sum: "$amount" } } },
    ]),
  ]);
  const spentByCategory = Object.fromEntries(
    spent.map((row) => [row._id, row.spent]),
  );
  res.json(
    budgets.map((budget) => ({
      category: budget.category,
      limit: budget.monthlyLimit,
      spent: spentByCategory[budget.category] || 0,
      percentage:
        ((spentByCategory[budget.category] || 0) / budget.monthlyLimit) * 100,
    })),
  );
});
