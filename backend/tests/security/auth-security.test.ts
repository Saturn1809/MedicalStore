import { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { PasswordResetModel } from "../../src/modules/auth/passwordReset.model";
import { UserModel } from "../../src/modules/auth/user.model";
import { StoreModel } from "../../src/modules/stores/store.model";
import { generateResetToken, hashPassword } from "../../src/utils/password";
import { startTestDb, stopTestDb } from "../helpers/db";

const FRONTEND_ORIGIN = "http://localhost:3000";
const testEnv = parseEnv({
  NODE_ENV: "test",
  FRONTEND_URL: FRONTEND_ORIGIN,
  SITE_URL: "https://app.example.in",
  SESSION_SECRET: "test-session-secret-must-be-at-least-32-chars",
});

describe("Phase 2 auth security controls", () => {
  let app: Express;
  let storeAOwnerEmail: string;
  let storeBStaffId: string;
  const ownerPassword = "OwnerStrongPassword#2026";

  beforeAll(async () => {
    await startTestDb();
    app = createApp(testEnv, {
      loginIpMax: 10,
      loginAccountMax: 3,
      resetMax: 5,
    });
  });

  afterAll(async () => {
    await stopTestDb();
  });

  beforeEach(async () => {
    await Promise.all([
      StoreModel.deleteMany({}),
      UserModel.deleteMany({}),
      PasswordResetModel.deleteMany({}),
    ]);

    const [storeA, storeB] = await StoreModel.create([
      {
        slug: "store-a",
        name: "Store A",
        type: "retail",
        licences: [],
        licenceHolder: { name: "Owner A" },
        address: {
          line1: "1 Road",
          city: "Lucknow",
          district: "Lucknow",
          pincode: "226001",
        },
        phone: "9999999999",
        settings: { showQuantity: false },
      },
      {
        slug: "store-b",
        name: "Store B",
        type: "retail",
        licences: [],
        licenceHolder: { name: "Owner B" },
        address: {
          line1: "2 Road",
          city: "Kanpur",
          district: "Kanpur",
          pincode: "208001",
        },
        phone: "8888888888",
        settings: { showQuantity: false },
      },
    ]);

    storeAOwnerEmail = "ownera@example.in";
    await UserModel.create({
      storeId: storeA!._id,
      email: storeAOwnerEmail,
      passwordHash: await hashPassword(ownerPassword),
      name: "Owner A",
      role: "owner",
      active: true,
      mustChangePassword: false,
    });

    const storeBStaff = await UserModel.create({
      storeId: storeB!._id,
      email: "staffb@example.in",
      passwordHash: await hashPassword("StaffBStrongPass#2026"),
      name: "Staff B",
      role: "staff",
      active: true,
      mustChangePassword: false,
    });
    storeBStaffId = storeBStaff._id.toString();
  });

  it("rejects NoSQL operator injection in login payload", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: { $ne: null }, password: { $ne: null } });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects mass assignment of role or storeId on POST /users", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: storeAOwnerEmail, password: ownerPassword });

    const res = await agent
      .post("/api/v1/users")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        name: "Mallory",
        email: "mallory@example.in",
        role: "owner",
        storeId: "000000000000000000000001",
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("isolates users by storeId so Owner A cannot access or modify Store B staff", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: storeAOwnerEmail, password: ownerPassword });

    const patchRes = await agent
      .patch(`/api/v1/users/${storeBStaffId}`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ active: false });
    expect(patchRes.status).toBe(404);
    expect(patchRes.body.error.code).toBe("USER_NOT_FOUND");

    const resetRes = await agent
      .post(`/api/v1/users/${storeBStaffId}/reset-password`)
      .set("Origin", FRONTEND_ORIGIN);
    expect(resetRes.status).toBe(404);
  });

  it("rejects expired password reset tokens", async () => {
    const user = await UserModel.findOne({ email: storeAOwnerEmail });
    const { rawToken, tokenHash } = generateResetToken();

    await PasswordResetModel.create({
      userId: user!._id,
      tokenHash,
      usedAt: null,
      expiresAt: new Date(Date.now() - 60 * 1000),
    });

    const res = await request(app)
      .post("/api/v1/auth/reset-password")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ token: rawToken, newPassword: "NewValidPassword#2026" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_OR_EXPIRED_TOKEN");
  });

  it("rate-limits repeated failed logins by account", async () => {
    const targetEmail = "ratelimited@example.in";

    for (let i = 0; i < 3; i += 1) {
      const attempt = await request(app)
        .post("/api/v1/auth/login")
        .set("Origin", FRONTEND_ORIGIN)
        .send({ email: targetEmail, password: "WrongPassword12345" });
      expect(attempt.status).toBe(401);
    }

    const blocked = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: targetEmail, password: "WrongPassword12345" });

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
  });
});
