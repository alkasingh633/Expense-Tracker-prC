const mongoose = require("mongoose");
const { categories } = require("../schemas/expenseSchemas");

const budgetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    category: { type: String, enum: categories, required: true },
    monthlyLimit: { type: Number, min: 0.01, max: 1000000000, required: true },
  },
  { timestamps: true },
);

budgetSchema.index({ user: 1, category: 1 }, { unique: true });
module.exports =
  mongoose.models.Budget || mongoose.model("Budget", budgetSchema);
