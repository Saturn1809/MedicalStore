import { Router } from "express";
import { noCache, requireAuth } from "../../middleware/auth";
import {
  createLoginAccountLimiter,
  createLoginIpLimiter,
  createPasswordResetLimiter,
} from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { EmailSender } from "../../services/email.service";
import {
  createForgotPasswordHandler,
  handleChangePassword,
  handleLogin,
  handleLogout,
  handleMe,
  handleResetPassword,
} from "./auth.controller";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
} from "./auth.schemas";

export interface AuthRouterDeps {
  siteUrl: string;
  emailSender: EmailSender;
  loginIpMax?: number;
  loginAccountMax?: number;
  resetMax?: number;
}

/**
 * Builds the `/auth` router with rate limits, strict Zod validation, and session guards.
 */
export function createAuthRouter(deps: AuthRouterDeps): Router {
  const router = Router();
  const loginIpLimiter = createLoginIpLimiter(deps.loginIpMax);
  const loginAccountLimiter = createLoginAccountLimiter(deps.loginAccountMax);
  const passwordResetLimiter = createPasswordResetLimiter(deps.resetMax);

  router.use(noCache);

  router.post(
    "/login",
    loginIpLimiter,
    loginAccountLimiter,
    validate({ body: loginSchema }),
    handleLogin
  );

  router.post(
    "/logout",
    requireAuth({ allowPasswordChangePending: true }),
    handleLogout
  );

  router.get(
    "/me",
    requireAuth({ allowPasswordChangePending: true }),
    handleMe
  );

  router.post(
    "/change-password",
    requireAuth({ allowPasswordChangePending: true }),
    validate({ body: changePasswordSchema }),
    handleChangePassword
  );

  router.post(
    "/forgot-password",
    passwordResetLimiter,
    validate({ body: forgotPasswordSchema }),
    createForgotPasswordHandler(deps.siteUrl, deps.emailSender)
  );

  router.post(
    "/reset-password",
    passwordResetLimiter,
    validate({ body: resetPasswordSchema }),
    handleResetPassword
  );

  return router;
}
