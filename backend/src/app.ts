import cors from "cors";
import express, { Express } from "express";
import helmet from "helmet";
import { env, EnvConfig } from "./config/env";
import { createSessionMiddleware } from "./config/session";
import { errorHandler } from "./middleware/errorHandler";
import { createOriginCheck } from "./middleware/originCheck";
import { globalRateLimiter } from "./middleware/rateLimit";
import { createRequestTimeout } from "./middleware/requestTimeout";
import { createAuthRouter } from "./modules/auth/auth.routes";
import { usersRouter } from "./modules/auth/users.routes";
import { healthRouter } from "./modules/health/health.routes";
import { importsRouter } from "./modules/imports/import.routes";
import { jobsRouter } from "./modules/jobs/jobs.routes";
import { createMediaRouter } from "./modules/media/media.routes";
import { createMediaVerifier, MediaVerifier } from "./modules/media/media.service";
import { createMedicinesRouter } from "./modules/medicines/medicine.routes";
import { createPharmacistRouter } from "./modules/pharmacists/pharmacist.routes";
import { createPublicRouter } from "./modules/public/public.routes";
import { stockRouter } from "./modules/stock/stock.routes";
import { storeRouter } from "./modules/stores/store.routes";
import { createEmailSender, EmailSender } from "./services/email.service";
import { httpLogger } from "./utils/logger";
import { sendError } from "./utils/response";

export interface CreateAppOptions {
  emailSender?: EmailSender;
  mediaVerifier?: MediaVerifier;
  loginIpMax?: number;
  loginAccountMax?: number;
  resetMax?: number;
}

/**
 * Builds and configures the Express 5 application without binding a network port.
 */
export function createApp(
  config: EnvConfig = env,
  options: CreateAppOptions = {}
): Express {
  const app = express();

  app.set("trust proxy", config.TRUST_PROXY);
  app.disable("x-powered-by");

  app.use(
    helmet({
      hsts: config.NODE_ENV === "production",
      xContentTypeOptions: true,
    })
  );

  app.use(
    cors({
      origin: config.FRONTEND_ORIGIN,
      credentials: true,
    })
  );

  app.use(httpLogger);
  app.use(createRequestTimeout(config.REQUEST_TIMEOUT_MS));
  app.use(globalRateLimiter);
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: false, limit: "100kb" }));
  app.use(createOriginCheck(config.FRONTEND_ORIGIN));
  app.use(createSessionMiddleware(config));

  const emailSender =
    options.emailSender ??
    createEmailSender(config.RESEND_API_KEY, config.EMAIL_FROM, config.NODE_ENV);
  const mediaVerifier = options.mediaVerifier ?? createMediaVerifier(config);

  // Health endpoints at both /api/v1 and root for Render probes
  app.use("/api/v1", healthRouter);
  app.use("/", healthRouter);

  // Public (no login)
  app.use("/api/v1/public", createPublicRouter(config));

  // Admin (session required)
  app.use(
    "/api/v1/auth",
    createAuthRouter({
      siteUrl: config.SITE_URL,
      emailSender,
      loginIpMax: options.loginIpMax,
      loginAccountMax: options.loginAccountMax,
      resetMax: options.resetMax,
    })
  );
  app.use("/api/v1/users", usersRouter);
  app.use("/api/v1/store", storeRouter);
  app.use("/api/v1/pharmacist", createPharmacistRouter(mediaVerifier));
  app.use("/api/v1/medicines", createMedicinesRouter(mediaVerifier));
  app.use("/api/v1/stock", stockRouter);
  app.use("/api/v1/imports", importsRouter);
  app.use("/api/v1/jobs", jobsRouter);
  app.use("/api/v1/media", createMediaRouter(config));

  app.use((_req, res) => {
    sendError(res, 404, "NOT_FOUND", "Route not found");
  });

  app.use(errorHandler);

  return app;
}
