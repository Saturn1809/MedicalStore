import { describe, expect, it } from "vitest";
import {
  generateResetToken,
  generateTemporaryPassword,
  hashPassword,
  hashResetToken,
  passwordSchema,
  verifyPassword,
} from "../../src/utils/password";

describe("password utilities", () => {
  it("hashes and verifies passwords with argon2id", async () => {
    const hash = await hashPassword("MyStrongPharmacyPass99");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword(hash, "MyStrongPharmacyPass99")).toBe(true);
    expect(await verifyPassword(hash, "WrongPassword12345")).toBe(false);
  });

  it("enforces 12-char minimum and rejects common passwords", () => {
    expect(() => passwordSchema.parse("short123")).toThrow();
    expect(() => passwordSchema.parse("password123456")).toThrow();
    expect(() => passwordSchema.parse("123456789012")).toThrow();
    expect(passwordSchema.parse("LucknowMedStore#2026")).toBe("LucknowMedStore#2026");
  });

  it("generates high-entropy temporary passwords", () => {
    const temp = generateTemporaryPassword();
    expect(temp.length).toBeGreaterThanOrEqual(12);
    expect(passwordSchema.parse(temp)).toBe(temp);
  });

  it("hashes reset tokens with SHA-256 without storing raw token", () => {
    const { rawToken, tokenHash } = generateResetToken();
    expect(rawToken).not.toBe(tokenHash);
    expect(hashResetToken(rawToken)).toBe(tokenHash);
  });
});
