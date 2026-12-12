const { z } = require("zod");

const categories = [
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
];
const paymentMethods = ["cash", "card", "upi", "bank_transfer", "other"];
const expenseFields = {
  title: z.string().trim().min(1).max(100),
  amount: z.coerce.number().positive().max(1000000000),
  category: z.enum(categories),
  type: z.enum(["income", "expense"]).default("expense"),
  date: z.coerce.date().optional(),
  description: z.string().trim().max(500).optional(),
  paymentMethod: z.enum(paymentMethods).default("cash"),
};

const createExpenseSchema = z.object(expenseFields);
const updateExpenseSchema = z
  .object(
    Object.fromEntries(
      Object.entries(expenseFields).map(([key, value]) => [
        key,
        value.optional(),
      ]),
    ),
  )
  .refine(
    (body) => Object.keys(body).length > 0,
    "At least one field is required",
  );
const listQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
    search: z.string().max(100).optional(),
    type: z.enum(["income", "expense"]).optional(),
    category: z.preprocess(
      (value) =>
        typeof value === "string" ? value.split(",").filter(Boolean) : value,
      z.array(z.enum(categories)).min(1).optional(),
    ),
    paymentMethod: z.enum(paymentMethods).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    sort: z.enum(["date", "-date", "amount", "-amount"]).default("-date"),
  })
  .strict();

module.exports = {
  createExpenseSchema,
  updateExpenseSchema,
  listQuerySchema,
  categories,
  paymentMethods,
};
