import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { disconnectDb } from "../../src/config/db";
import { parseEnv } from "../../src/config/env";
import { startTestDb, stopTestDb } from "../helpers/db";

const testEnv = parseEnv({
  NODE_ENV: "test",
  FRONTEND_URL: "http://localhost:3000",
  SITE_URL: "http://localhost:3000",
});

describe("health endpoints", () => {
  const app = createApp(testEnv);

  beforeAll(async () => {
    await startTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  it("returns 200 on GET /api/v1/healthz with request-id header", async () => {
    const res = await request(app).get("/api/v1/healthz");
    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBeTruthy();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.body.data).toEqual({ status: "ok" });
    expect(res.body.meta.timestamp).toBeTypeOf("string");
  });

  it("returns 200 on GET /api/v1/readyz when MongoDB is connected", async () => {
    const res = await request(app).get("/api/v1/readyz");
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ status: "ready", db: "connected" });
  });

  it("returns 200 on root /readyz for Render health probe", async () => {
    const res = await request(app).get("/readyz");
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ status: "ready", db: "connected" });
  });

  it("returns 404 envelope on unknown route", async () => {
    const res = await request(app).get("/api/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: "NOT_FOUND",
        message: "Route not found",
        details: null,
      },
    });
  });

  it("returns 503 on GET /api/v1/readyz when DB is disconnected", async () => {
    await disconnectDb();
    const res = await request(app).get("/api/v1/readyz");
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe("SERVICE_UNAVAILABLE");
  });
});
