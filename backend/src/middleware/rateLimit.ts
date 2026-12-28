import { Request } from "express";
import rateLimit from "express-rate-limit";

const RATE_LIMIT_RESPONSE = {
  error: {
    code: "RATE_LIMITED",
    message: "Too many requests, please try again shortly",
    details: null,
  },
};

/**
 * Baseline global rate limiter to mitigate DoS bursts.
 */
export const globalRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: RATE_LIMIT_RESPONSE,
});

/**
 * Creates a per-IP login rate limiter (isolated per app instance for clean testing).
 */
export function createLoginIpLimiter(maxAttempts = 15) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: maxAttempts,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: RATE_LIMIT_RESPONSE,
  });
}

/**
 * Creates a per-account login rate limiter keyed by normalized email.
 */
export function createLoginAccountLimiter(maxAttempts = 5) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: maxAttempts,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: (req: Request): string => {
      const email =
        typeof req.body?.email === "string"
          ? req.body.email.trim().toLowerCase()
          : "";
      return email || req.ip || "unknown";
    },
    message: RATE_LIMIT_RESPONSE,
  });
}

/**
 * Creates a rate limiter for forgot-password and reset-password endpoints.
 */
export function createPasswordResetLimiter(maxAttempts = 5) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: maxAttempts,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: RATE_LIMIT_RESPONSE,
  });
}
