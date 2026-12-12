const mongoose = require("mongoose");
const { categories } = require("../schemas/expenseSchemas");

const recurringRuleSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0.01, max: 1000000000 },
    category: { type: String, enum: categories, required: true },
    type: { type: String, enum: ["income", "expense"], default: "expense" },
    frequency: {
      type: String,
      enum: ["weekly", "monthly", "yearly"],
      required: true,
    },
    startDate: { type: Date, required: true },
    nextRunDate: { type: Date, required: true },
    active: { type: Boolean, default: true },
    paymentMethod: {
      type: String,
      enum: ["cash", "card", "upi", "bank_transfer", "other"],
      default: "cash",
    },
    description: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: true },
);

module.exports =
  mongoose.models.RecurringRule ||
  mongoose.model("RecurringRule", recurringRuleSchema);
