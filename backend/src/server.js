require("dotenv").config();
const mongoose = require("mongoose");
const { z } = require("zod");
const app = require("./app");

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  MONGO_URI: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  JWT_EXPIRES_IN: z.string().default("7d"),
  CLIENT_URL: z.string().url().default("http://localhost:5173"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  process.stderr.write(
    `Invalid environment configuration: ${parsed.error.message}\n`,
  );
  process.exit(1);
}
Object.assign(process.env, parsed.data);

let server;
const shutdown = async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  process.exit(0);
};

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    server = app.listen(process.env.PORT, () =>
      process.stdout.write(`Server running on port ${process.env.PORT}\n`),
    );
  })
  .catch((error) => {
    process.stderr.write(`MongoDB connection failed: ${error.message}\n`);
    process.exit(1);
  });

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
