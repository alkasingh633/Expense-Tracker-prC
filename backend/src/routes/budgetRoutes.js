const router = require("express").Router();
const { z } = require("zod");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { categories } = require("../schemas/expenseSchemas");
const controller = require("../controllers/budgetController");
const budgetBody = z
  .object({
    category: z.enum(categories),
    monthlyLimit: z.coerce.number().positive().max(1000000000),
  })
  .strict();
router.use(protect);
router.get(
  "/status",
  validate(
    z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }).strict(),
    "query",
  ),
  controller.getBudgetStatus,
);
router.get(
  "/",
  validate(z.object({}).strict(), "query"),
  controller.listBudgets,
);
router.post("/", validate(budgetBody), controller.createBudget);
router.patch(
  "/:id",
  validate(
    budgetBody
      .partial()
      .refine(
        (body) => Object.keys(body).length > 0,
        "At least one field is required",
      ),
  ),
  controller.updateBudget,
);
router.delete("/:id", controller.deleteBudget);
module.exports = router;
