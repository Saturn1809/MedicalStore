import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { errorHandler } from "../../src/middleware/errorHandler";
import { createOriginCheck } from "../../src/middleware/originCheck";
import { validate } from "../../src/middleware/validate";
import { safeText } from "../../src/utils/validation";

const testEnv = parseEnv({
  NODE_ENV: "test",
  FRONTEND_URL: "http://localhost:3000",
  SITE_URL: "http://localhost:3000",
});

describe("Phase 1 security hardening", () => {
  it("rejects state-changing requests missing Origin or with forged Origin", async () => {
    const app = createApp(testEnv);

    const noOrigin = await request(app).post("/api/v1/healthz").send({});
    expect(noOrigin.status).toBe(403);
    expect(noOrigin.body.error.code).toBe("FORBIDDEN_ORIGIN");

    const forgedOrigin = await request(app)
      .post("/api/v1/healthz")
      .set("Origin", "https://evil.example.com")
      .send({});
    expect(forgedOrigin.status).toBe(403);
    expect(forgedOrigin.body.error.code).toBe("FORBIDDEN_ORIGIN");
  });

  it("rejects JSON payloads larger than 100 KB", async () => {
    const app = createApp(testEnv);
    const largePayload = { data: "x".repeat(120 * 1024) };

    const res = await request(app)
      .post("/api/v1/healthz")
      .set("Origin", "http://localhost:3000")
      .send(largePayload);

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("rejects unknown keys, HTML payloads, and hides stack traces", async () => {
    const app = express();
    app.use(express.json({ limit: "100kb" }));
    app.use(createOriginCheck("http://localhost:3000"));

    const strictSchema = z
      .object({
        name: safeText(50),
      })
      .strict();

    app.post("/test-validate", validate({ body: strictSchema }), (req, res) => {
      res.json({ data: req.body, meta: {} });
    });

    app.get("/test-crash", () => {
      throw new Error("Sensitive internal crash details");
    });

    app.use(errorHandler);

    const unknownKeyRes = await request(app)
      .post("/test-validate")
      .set("Origin", "http://localhost:3000")
      .send({ name: "Valid", role: "owner" });
    expect(unknownKeyRes.status).toBe(400);
    expect(unknownKeyRes.body.error.code).toBe("VALIDATION_ERROR");

    const xssRes = await request(app)
      .post("/test-validate")
      .set("Origin", "http://localhost:3000")
      .send({ name: "<img src=x onerror=alert(1)>" });
    expect(xssRes.status).toBe(400);
    expect(xssRes.body.error.code).toBe("VALIDATION_ERROR");

    const crashRes = await request(app).get("/test-crash");
    expect(crashRes.status).toBe(500);
    expect(crashRes.body.error.code).toBe("INTERNAL_ERROR");
    expect(JSON.stringify(crashRes.body)).not.toContain("Sensitive internal crash details");
    expect(JSON.stringify(crashRes.body)).not.toContain("stack");
  });
});
