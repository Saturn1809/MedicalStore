import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    MONGODB_URI: z.string().min(1).optional(),
    FRONTEND_URL: z.string().url().default("http://localhost:3000"),
    SITE_URL: z.string().url().default("http://localhost:3000"),
    SESSION_SECRET: z
      .string()
      .min(32, "SESSION_SECRET must be at least 32 characters")
      .optional(),
    TRUST_PROXY: z.coerce.number().int().min(0).default(1),
    REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(15000),
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().min(1).default("noreply@localhost"),
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.NODE_ENV === "production") {
      if (!val.MONGODB_URI) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["MONGODB_URI"],
          message: "MONGODB_URI is required in production",
        });
      }
      if (!val.SESSION_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["SESSION_SECRET"],
          message: "SESSION_SECRET is required in production",
        });
      }
    }
  });

export interface EnvConfig {
  NODE_ENV: "development" | "test" | "production";
  PORT: number;
  MONGODB_URI: string;
  FRONTEND_URL: string;
  FRONTEND_ORIGIN: string;
  SITE_URL: string;
  SESSION_SECRET: string;
  TRUST_PROXY: number;
  REQUEST_TIMEOUT_MS: number;
  RESEND_API_KEY: string | undefined;
  EMAIL_FROM: string;
  CLOUDINARY_CLOUD_NAME: string | undefined;
  CLOUDINARY_API_KEY: string | undefined;
  CLOUDINARY_API_SECRET: string | undefined;
}

/**
 * Parses and validates raw environment variables using strict Zod rules.
 */
export function parseEnv(rawEnv: Record<string, string | undefined>): EnvConfig {
  const parsed = envSchema.parse(rawEnv);
  const frontendOrigin = new URL(parsed.FRONTEND_URL).origin;

  return {
    NODE_ENV: parsed.NODE_ENV,
    PORT: parsed.PORT,
    MONGODB_URI:
      parsed.MONGODB_URI ?? "mongodb://127.0.0.1:27017/medicalstore_dev?replicaSet=rs0",
    FRONTEND_URL: parsed.FRONTEND_URL,
    FRONTEND_ORIGIN: frontendOrigin,
    SITE_URL: parsed.SITE_URL,
    SESSION_SECRET:
      parsed.SESSION_SECRET ?? "dev-only-insecure-session-secret-change-me-32",
    TRUST_PROXY: parsed.TRUST_PROXY,
    REQUEST_TIMEOUT_MS: parsed.REQUEST_TIMEOUT_MS,
    RESEND_API_KEY: parsed.RESEND_API_KEY || undefined,
    EMAIL_FROM: parsed.EMAIL_FROM,
    CLOUDINARY_CLOUD_NAME: parsed.CLOUDINARY_CLOUD_NAME || undefined,
    CLOUDINARY_API_KEY: parsed.CLOUDINARY_API_KEY || undefined,
    CLOUDINARY_API_SECRET: parsed.CLOUDINARY_API_SECRET || undefined,
  };
}

export const env: EnvConfig = parseEnv(process.env);
