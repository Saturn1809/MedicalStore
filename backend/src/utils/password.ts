import crypto from "node:crypto";
import argon2 from "argon2";
import { z } from "zod";

const COMMON_PASSWORDS = new Set([
  "password1234",
  "password12345",
  "password123456",
  "123456789012",
  "1234567890123",
  "qwerty123456",
  "admin1234567",
  "welcome12345",
  "letmein12345",
  "changeme1234",
  "medicalstore",
  "pharmacy1234",
]);

/**
 * Enforces minimum 12-character password length and rejects common weak passwords.
 */
export const passwordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .max(128, "Password must be at most 128 characters")
  .refine((val) => !COMMON_PASSWORDS.has(val.toLowerCase()), {
    message: "Password is too common; choose a stronger password",
  });

/**
 * Hashes a plaintext password using argon2id.
 */
export async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, { type: argon2.argon2id });
}

/**
 * Verifies a plaintext password against a stored argon2id hash.
 */
export async function verifyPassword(
  hash: string,
  plain: string
): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

/**
 * Generates a high-entropy one-time temporary password (16 chars, URL-safe).
 */
export function generateTemporaryPassword(): string {
  return crypto.randomBytes(12).toString("base64url");
}

/**
 * Generates a random reset token and its SHA-256 hash for DB storage.
 */
export function generateResetToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("hex");
  return {
    rawToken,
    tokenHash: hashResetToken(rawToken),
  };
}

/**
 * Computes the SHA-256 hash of a raw password-reset token.
 */
export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}
