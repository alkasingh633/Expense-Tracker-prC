const { z } = require("zod");

const registerSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(254),
    password: z.string().min(6).max(128),
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(128),
    remember: z.boolean().default(true),
  })
  .strict();

module.exports = { registerSchema, loginSchema };
