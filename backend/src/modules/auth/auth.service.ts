import mongoose from "mongoose";
import { destroyUserSessions } from "../../config/session";
import { EmailSender } from "../../services/email.service";
import { AppError } from "../../utils/AppError";
import {
  generateResetToken,
  hashPassword,
  hashResetToken,
  verifyPassword,
} from "../../utils/password";
import { recordAudit } from "../audit/audit.service";
import { PasswordResetModel } from "./passwordReset.model";
import { UserModel, UserRole } from "./user.model";

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
const DUMMY_ARGON2_HASH =
  "$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHQxMjM0NTY3OA$0000000000000000000000000000000000000000000";

export interface AuthenticatedSessionUser {
  id: string;
  storeId: string;
  email: string;
  name: string;
  role: UserRole;
  mustChangePassword: boolean;
}

/**
 * Authenticates a user with email + password and records login/failed-login audits.
 */
export async function loginUser(
  email: string,
  password: string,
  ip?: string
): Promise<AuthenticatedSessionUser> {
  const user = await UserModel.findOne({ email }).lean();

  if (!user) {
    await verifyPassword(DUMMY_ARGON2_HASH, password);
    await recordAudit({
      action: "auth.login_failed",
      entity: "user",
      changes: { email, reason: "unknown_email" },
      ip,
    });
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const valid = await verifyPassword(user.passwordHash, password);
  if (!valid || !user.active) {
    await recordAudit({
      storeId: user.storeId,
      userId: user._id,
      action: "auth.login_failed",
      entity: "user",
      entityId: user._id.toString(),
      changes: { reason: !valid ? "wrong_password" : "inactive_user" },
      ip,
    });
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  await recordAudit({
    storeId: user.storeId,
    userId: user._id,
    action: "auth.login",
    entity: "user",
    entityId: user._id.toString(),
    ip,
  });

  return {
    id: user._id.toString(),
    storeId: user.storeId.toString(),
    email: user.email,
    name: user.name,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
  };
}

/**
 * Changes the logged-in user's password and clears the mustChangePassword flag.
 */
export async function changeUserPassword(
  userId: string,
  storeId: string,
  currentPassword: string,
  newPassword: string,
  ip?: string
): Promise<void> {
  const user = await UserModel.findOne({ _id: userId, storeId });
  if (!user || !user.active) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }

  const valid = await verifyPassword(user.passwordHash, currentPassword);
  if (!valid) {
    throw new AppError(
      400,
      "INVALID_CURRENT_PASSWORD",
      "Current password is incorrect"
    );
  }

  if (currentPassword === newPassword) {
    throw new AppError(
      400,
      "SAME_PASSWORD",
      "New password must differ from current password"
    );
  }

  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  await user.save();

  await recordAudit({
    storeId,
    userId,
    action: "auth.password_changed",
    entity: "user",
    entityId: userId,
    ip,
  });
}

/**
 * Initiates a password reset email with a 15-minute single-use hashed token.
 */
export async function requestPasswordReset(
  email: string,
  siteUrl: string,
  emailSender: EmailSender,
  ip?: string
): Promise<void> {
  const user = await UserModel.findOne({ email }).lean();
  if (!user || !user.active) {
    return;
  }

  const { rawToken, tokenHash } = generateResetToken();
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

  await PasswordResetModel.create({
    userId: user._id,
    tokenHash,
    usedAt: null,
    expiresAt,
  });

  const baseUrl = siteUrl.replace(/\/$/, "");
  const resetLink = `${baseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

  await emailSender.send({
    to: user.email,
    subject: "Reset your pharmacy dashboard password",
    text: `Use this link within 15 minutes to reset your password: ${resetLink}`,
    html: `<p>Use the link below within 15 minutes to reset your password:</p><p><a href="${resetLink}">Reset Password</a></p>`,
  });

  await recordAudit({
    storeId: user.storeId,
    userId: user._id,
    action: "auth.forgot_password",
    entity: "user",
    entityId: user._id.toString(),
    ip,
  });
}

/**
 * Consumes a single-use reset token, updates the password, and revokes all active sessions.
 */
export async function resetPasswordWithToken(
  rawToken: string,
  newPassword: string,
  ip?: string
): Promise<void> {
  const tokenHash = hashResetToken(rawToken);
  const now = new Date();

  const resetRecord = await PasswordResetModel.findOneAndUpdate(
    {
      tokenHash,
      usedAt: null,
      expiresAt: mongoose.trusted({ $gt: now }),
    },
    { $set: { usedAt: now } },
    { new: true }
  );

  if (!resetRecord) {
    throw new AppError(
      400,
      "INVALID_OR_EXPIRED_TOKEN",
      "Password reset token is invalid or has expired"
    );
  }

  const user = await UserModel.findById(resetRecord.userId);
  if (!user || !user.active) {
    throw new AppError(
      400,
      "INVALID_OR_EXPIRED_TOKEN",
      "Password reset token is invalid or has expired"
    );
  }

  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  await user.save();

  await destroyUserSessions(user._id.toString());

  await recordAudit({
    storeId: user.storeId,
    userId: user._id,
    action: "auth.password_reset",
    entity: "user",
    entityId: user._id.toString(),
    ip,
  });
}
