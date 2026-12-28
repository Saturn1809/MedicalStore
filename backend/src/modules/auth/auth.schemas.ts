import { z } from "zod";
import { passwordSchema } from "../../utils/password";
import { safeText } from "../../utils/validation";

const emailSchema = z
  .string()
  .trim()
  .email("Invalid email address")
  .max(254)
  .transform((val) => val.toLowerCase());

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1).max(128),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: passwordSchema,
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(32).max(128),
    newPassword: passwordSchema,
  })
  .strict();

export const createStaffSchema = z
  .object({
    name: safeText(100),
    email: emailSchema,
  })
  .strict();

export const updateStaffSchema = z
  .object({
    name: safeText(100).optional(),
    active: z.boolean().optional(),
  })
  .strict()
  .refine((val) => val.name !== undefined || val.active !== undefined, {
    message: "At least one field (name or active) must be provided",
  });

export const userIdParamSchema = z
  .object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID"),
  })
  .strict();
