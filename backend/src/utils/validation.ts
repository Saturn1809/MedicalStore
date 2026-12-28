import { z } from "zod";

const HTML_TAG_RE = /<[^>]*>/;

/**
 * Validates plain text fields without HTML tags to prevent stored XSS.
 */
export function safeText(maxLength: number, minLength = 1) {
  return z
    .string()
    .trim()
    .min(minLength)
    .max(maxLength)
    .refine((val) => !HTML_TAG_RE.test(val), {
      message: "HTML tags are not allowed in text fields",
    });
}

/**
 * Escapes special RegExp characters before using user input in anchored prefix queries.
 */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Validates search query strings with a strict 60-character cap.
 */
export const safeSearchQuerySchema = z
  .string()
  .trim()
  .max(60, "Search query must be at most 60 characters")
  .refine((val) => !HTML_TAG_RE.test(val), {
    message: "HTML tags are not allowed",
  });
