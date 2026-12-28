import crypto from "node:crypto";
import { Request, Response } from "express";
import pino from "pino";
import pinoHttp from "pino-http";
import { env } from "../config/env";

export const logger = pino({
  level: env.NODE_ENV === "test" ? "silent" : "info",
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers['set-cookie']",
      "*.password",
      "*.passwordHash",
      "*.newPassword",
      "*.currentPassword",
      "*.token",
      "*.tokenHash",
      "*.secret",
    ],
    censor: "[REDACTED]",
  },
});

const SAFE_REQUEST_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

export const httpLogger = pinoHttp({
  logger,
  genReqId(req: Request, res: Response): string {
    const incoming = req.headers["x-request-id"];
    const requestId =
      typeof incoming === "string" && SAFE_REQUEST_ID_RE.test(incoming)
        ? incoming
        : crypto.randomUUID();
    res.setHeader("x-request-id", requestId);
    return requestId;
  },
});
