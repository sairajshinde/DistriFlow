import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const booleanString = z
  .string()
  .optional()
  .transform((value) => value === "true" || value === "1");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),

  // MySQL: prefer MYSQL_URL (TiDB Cloud / Aiven / Railway), else DB_* fields
  MYSQL_URL: z.string().optional(),
  DB_HOST: z.string().default("127.0.0.1"),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_NAME: z.string().default("distriflow"),
  DB_USER: z.string().default("root"),
  DB_PASS: z.string().default(""),
  DB_SSL: booleanString,
  DB_SSL_REJECT_UNAUTHORIZED: z
    .string()
    .optional()
    .transform((value) => (value === undefined ? true : value !== "false" && value !== "0")),

  // Redis (optional — Upstash TLS supported via rediss://)
  REDIS_URL: z.string().optional(),

  // JWT & Cookies
  JWT_ACCESS_SECRET: z.string().min(16).default("dev-only-access-secret-change-in-production"),
  JWT_REFRESH_SECRET: z.string().min(16).default("dev-only-refresh-secret-change-in-production"),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(7),
  COOKIE_SECURE: booleanString,

  // Uploads
  UPLOAD_DIR: z.string().default("uploads"),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().int().positive().max(50).default(10),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean),
};

