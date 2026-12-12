const RecurringRule = require("../models/RecurringRule");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");

exports.listRules = asyncHandler(async (req, res) =>
  res.json(
    await RecurringRule.find({ user: req.user.id }).sort({ nextRunDate: 1 }),
  ),
);
exports.createRule = asyncHandler(async (req, res) =>
  res
    .status(201)
    .json(
      await RecurringRule.create({
        ...req.body,
        user: req.user.id,
        nextRunDate: req.body.startDate,
      }),
    ),
);
exports.updateRule = asyncHandler(async (req, res) => {
  const rule = await RecurringRule.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: req.body },
    { returnDocument: "after", runValidators: true },
  );
  if (!rule) throw new ApiError(404, "Recurring rule not found");
  res.json(rule);
});
exports.deleteRule = asyncHandler(async (req, res) => {
  const rule = await RecurringRule.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id,
  });
  if (!rule) throw new ApiError(404, "Recurring rule not found");
  res.json({ message: "Recurring rule deleted" });
});
