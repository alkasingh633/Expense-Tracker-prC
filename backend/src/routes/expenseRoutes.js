const express = require("express");
const router = express.Router();

const {
  getExpenses,
  getExpenseById,
  addExpense,
  updateExpense,
  deleteExpense,
  getSummary,
  exportExpenses,
  bulkDelete,
} = require("../controllers/expenseController");

const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const {
  createExpenseSchema,
  updateExpenseSchema,
  listQuerySchema,
} = require("../schemas/expenseSchemas");
const { z } = require("zod");

router.use(protect);
router.get(
  "/summary",
  validate(
    z
      .object({
        from: z.coerce.date().optional(),
        to: z.coerce.date().optional(),
      })
      .strict(),
    "query",
  ),
  getSummary,
);
router.get(
  "/export",
  validate(listQuerySchema.partial(), "query"),
  exportExpenses,
);
router.post(
  "/bulk-delete",
  validate(
    z
      .object({
        ids: z
          .array(z.string().regex(/^[a-f\d]{24}$/i))
          .min(1)
          .max(100),
      })
      .strict(),
  ),
  bulkDelete,
);

// Get all expenses
router.get("/", validate(listQuerySchema, "query"), getExpenses);

// Add new expense
router.post("/", validate(createExpenseSchema), addExpense);

router.get("/:id", getExpenseById);

// Update expense
router.put("/:id", validate(updateExpenseSchema), updateExpense);

// Delete expense
router.delete("/:id", deleteExpense);

module.exports = router;
