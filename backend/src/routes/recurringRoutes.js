const router = require("express").Router();
const { z } = require("zod");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { categories, paymentMethods } = require("../schemas/expenseSchemas");
const controller = require("../controllers/recurringController");
const ruleBody = z
  .object({
    title: z.string().trim().min(1).max(100),
    amount: z.coerce.number().positive().max(1000000000),
    category: z.enum(categories),
    type: z.enum(["income", "expense"]).default("expense"),
    frequency: z.enum(["weekly", "monthly", "yearly"]),
    startDate: z.coerce.date(),
    active: z.boolean().optional(),
    paymentMethod: z.enum(paymentMethods).default("cash"),
    description: z.string().max(500).optional(),
  })
  .strict();
router.use(protect);
router.get("/", validate(z.object({}).strict(), "query"), controller.listRules);
router.post("/", validate(ruleBody), controller.createRule);
router.patch(
  "/:id",
  validate(
    ruleBody
      .partial()
      .refine(
        (body) => Object.keys(body).length > 0,
        "At least one field is required",
      ),
  ),
  controller.updateRule,
);
router.delete("/:id", controller.deleteRule);
module.exports = router;
