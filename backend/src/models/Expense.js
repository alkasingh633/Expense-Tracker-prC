const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: [true, "Expense title is required"],
      trim: true,
      maxlength: 100,
    },

    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than zero"],
      max: [1000000000, "Amount exceeds the maximum allowed value"],
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      enum: [
        "Food",
        "Shopping",
        "Travel",
        "Bills",
        "Entertainment",
        "Health",
        "Education",
        "Groceries",
        "Rent",
        "Other",
      ],
    },

    type: {
      type: String,
      enum: ["income", "expense"],
      default: "expense",
    },

    date: {
      type: Date,
      default: Date.now,
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },

    paymentMethod: {
      type: String,
      enum: ["cash", "card", "upi", "bank_transfer", "other"],
      default: "cash",
    },
  },
  {
    timestamps: true,
  },
);

// Index for faster user-wise transaction queries
expenseSchema.index({ user: 1, date: -1 });
expenseSchema.index({ user: 1, type: 1, category: 1, date: -1 });

module.exports =
  mongoose.models.Expense || mongoose.model("Expense", expenseSchema);
