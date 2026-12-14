import dotenv from "dotenv";
import path from "node:path";
import { existsSync } from "node:fs";
import { z } from "zod";

const localEnv = path.resolve(".env");
dotenv.config({ path: process.env.DOTENV_CONFIG_PATH ?? (existsSync(localEnv) ? localEnv : path.resolve("..", ".env")) });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(24, "JWT_SECRET must be at least 24 characters long"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  CORS_ORIGIN: z.string().default("*"),
  WEB_ROOT: z.string().min(1).optional(),
  UPLOAD_DIR: z.string().min(1).default("uploads"),
  TRUST_PROXY_HOPS: z.coerce.number().int().nonnegative().default(0),
  PUBLIC_WEB_URL: z.string().url().optional(),
  RESET_MAIL_WEBHOOK_URL: z.string().url().optional(),
  RESET_MAIL_WEBHOOK_TOKEN: z.string().min(24).optional(),
  OPENAI_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  AI_PROVIDER: z.string().default("mock")
});

export const env = envSchema.superRefine((config, ctx) => {
  if (config.NODE_ENV === "production" &&
      (config.JWT_SECRET === "replace-with-a-long-random-secret" || config.CORS_ORIGIN === "*")) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Set a private JWT_SECRET and an explicit CORS_ORIGIN for production" });
  }
}).parse(process.env);

export const corsOrigins =
  env.CORS_ORIGIN === "*"
    ? "*"
    : env.CORS_ORIGIN.split(",").map((origin) => origin.trim());
