import { Request, Response } from "express";
import { ABSOLUTE_TIMEOUT_MS } from "../../config/session";
import { EmailSender } from "../../services/email.service";
import { AppError } from "../../utils/AppError";
import { sendSuccess } from "../../utils/response";
import { recordAudit } from "../audit/audit.service";
import {
  changeUserPassword,
  loginUser,
  requestPasswordReset,
  resetPasswordWithToken,
} from "./auth.service";

function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });
}

function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });
}

function destroySession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.destroy((err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });
}

/**
 * Handles `POST /auth/login`.
 */
export async function handleLogin(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as { email: string; password: string };
  const user = await loginUser(email, password, req.ip);

  await regenerateSession(req);
  req.session.userId = user.id;
  req.session.storeId = user.storeId;
  req.session.role = user.role;
  req.session.absoluteExpiresAt = Date.now() + ABSOLUTE_TIMEOUT_MS;
  await saveSession(req);

  sendSuccess(res, { user });
}

/**
 * Handles `POST /auth/logout`.
 */
export async function handleLogout(req: Request, res: Response): Promise<void> {
  const authUser = req.authUser;
  await destroySession(req);
  res.clearCookie("ms.sid");

  if (authUser) {
    await recordAudit({
      storeId: authUser.storeId,
      userId: authUser.id,
      action: "auth.logout",
      entity: "user",
      entityId: authUser.id,
      ip: req.ip,
    });
  }

  sendSuccess(res, { loggedOut: true });
}

/**
 * Handles `GET /auth/me`.
 */
export function handleMe(req: Request, res: Response): void {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }
  sendSuccess(res, { user: req.authUser });
}

/**
 * Handles `POST /auth/change-password`.
 */
export async function handleChangePassword(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }

  const { currentPassword, newPassword } = req.body as {
    currentPassword: string;
    newPassword: string;
  };

  await changeUserPassword(
    req.authUser.id,
    req.authUser.storeId,
    currentPassword,
    newPassword,
    req.ip
  );

  sendSuccess(res, { passwordChanged: true });
}

/**
 * Creates the `POST /auth/forgot-password` handler with injected siteUrl and emailSender.
 */
export function createForgotPasswordHandler(
  siteUrl: string,
  emailSender: EmailSender
) {
  return async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body as { email: string };
    await requestPasswordReset(email, siteUrl, emailSender, req.ip);

    sendSuccess(res, {
      message:
        "If an account with that email exists, a password reset link has been sent.",
    });
  };
}

/**
 * Handles `POST /auth/reset-password`.
 */
export async function handleResetPassword(
  req: Request,
  res: Response
): Promise<void> {
  const { token, newPassword } = req.body as {
    token: string;
    newPassword: string;
  };

  await resetPasswordWithToken(token, newPassword, req.ip);

  sendSuccess(res, { passwordReset: true });
}
