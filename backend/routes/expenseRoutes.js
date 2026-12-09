const express = require("express");
const router = express.Router();

const {
    getExpenses,
    addExpense,
    updateExpense,
    deleteExpense
} = require("../controllers/expenseController");

const { protect } = require("../middleware/authMiddleware");

// Get all expenses
router.get("/", protect, getExpenses);

// Add new expense
router.post("/", protect, addExpense);

// Update expense
router.put("/:id", protect, updateExpense);

// Delete expense
router.delete("/:id", protect, deleteExpense);

module.exports = router;