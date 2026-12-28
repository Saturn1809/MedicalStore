import { Express } from "express";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { AuditLogModel } from "../../src/modules/audit/auditLog.model";
import { PasswordResetModel } from "../../src/modules/auth/passwordReset.model";
import { UserModel } from "../../src/modules/auth/user.model";
import { StoreModel } from "../../src/modules/stores/store.model";
import { EmailMessage, EmailSender } from "../../src/services/email.service";
import { hashPassword } from "../../src/utils/password";
import { startTestDb, stopTestDb } from "../helpers/db";

const FRONTEND_ORIGIN = "http://localhost:3000";
const testEnv = parseEnv({
  NODE_ENV: "test",
  FRONTEND_URL: FRONTEND_ORIGIN,
  SITE_URL: "https://app.example.in",
  SESSION_SECRET: "test-session-secret-must-be-at-least-32-chars",
});

describe("Phase 2 auth & staff management integration", () => {
  let app: Express;
  const sentEmails: EmailMessage[] = [];
  const mockEmailSender: EmailSender = {
    async send(message: EmailMessage): Promise<void> {
      sentEmails.push(message);
    },
  };

  let storeId: string;
  let ownerEmail: string;
  const ownerPassword = "OwnerStrongPassword#2026";

  beforeAll(async () => {
    await startTestDb();
    app = createApp(testEnv, {
      emailSender: mockEmailSender,
      loginIpMax: 100,
      loginAccountMax: 100,
      resetMax: 100,
    });
  });

  afterAll(async () => {
    await stopTestDb();
  });

  beforeEach(async () => {
    sentEmails.length = 0;
    await Promise.all([
      StoreModel.deleteMany({}),
      UserModel.deleteMany({}),
      PasswordResetModel.deleteMany({}),
      AuditLogModel.deleteMany({}),
    ]);

    const db = mongoose.connection.db;
    if (db) {
      await db.collection("sessions").deleteMany({});
    }

    const store = await StoreModel.create({
      slug: "lucknow-retail-pharmacy",
      name: "Lucknow Retail Pharmacy",
      type: "retail",
      licences: [],
      licenceHolder: { name: "Rajesh Verma" },
      address: {
        line1: "12 Hazratganj",
        city: "Lucknow",
        district: "Lucknow",
        pincode: "226001",
      },
      phone: "+91-9876543210",
      settings: { showQuantity: false },
    });
    storeId = store._id.toString();

    ownerEmail = "owner@example.in";
    await UserModel.create({
      storeId: store._id,
      email: ownerEmail,
      passwordHash: await hashPassword(ownerPassword),
      name: "Rajesh Verma",
      role: "owner",
      active: true,
      mustChangePassword: false,
    });
  });

  it("logs in owner, sets secure session cookie flags, checks /me, and logs out", async () => {
    const agent = request.agent(app);

    const badRes = await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: "WrongPassword12345" });
    expect(badRes.status).toBe(401);
    expect(badRes.body.error.code).toBe("INVALID_CREDENTIALS");

    const loginRes = await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: ownerPassword });

    expect(loginRes.status).toBe(200);
    expect(loginRes.headers["cache-control"]).toContain("no-store");
    const setCookie = loginRes.headers["set-cookie"]?.[0] ?? "";
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(loginRes.body.data.user.role).toBe("owner");
    expect(loginRes.body.data.user.passwordHash).toBeUndefined();

    const meRes = await agent.get("/api/v1/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe(ownerEmail);

    const logoutRes = await agent
      .post("/api/v1/auth/logout")
      .set("Origin", FRONTEND_ORIGIN);
    expect(logoutRes.status).toBe(200);

    const afterLogoutMe = await agent.get("/api/v1/auth/me");
    expect(afterLogoutMe.status).toBe(401);
  });

  it("allows owner to create staff, enforces mustChangePassword, and blocks staff from owner routes", async () => {
    const ownerAgent = request.agent(app);
    await ownerAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: ownerPassword });

    const createRes = await ownerAgent
      .post("/api/v1/users")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ name: "Amit Staff", email: "staff@example.in" });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.user.role).toBe("staff");
    expect(createRes.body.data.user.mustChangePassword).toBe(true);
    const tempPassword = createRes.body.data.temporaryPassword as string;
    expect(tempPassword.length).toBeGreaterThanOrEqual(12);

    // Staff logs in with temp password
    const staffAgent = request.agent(app);
    const staffLogin = await staffAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: "staff@example.in", password: tempPassword });
    expect(staffLogin.status).toBe(200);
    expect(staffLogin.body.data.user.mustChangePassword).toBe(true);

    // Allowed while mustChangePassword is true: /me
    const staffMe = await staffAgent.get("/api/v1/auth/me");
    expect(staffMe.status).toBe(200);

    // Blocked while mustChangePassword is true (even before role check!)
    const blockedWhilePending = await staffAgent.get("/api/v1/users");
    expect(blockedWhilePending.status).toBe(403);
    expect(blockedWhilePending.body.error.code).toBe("PASSWORD_CHANGE_REQUIRED");

    // Staff changes password
    const newStaffPass = "StaffNewSecurePass#2026";
    const changeRes = await staffAgent
      .post("/api/v1/auth/change-password")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ currentPassword: tempPassword, newPassword: newStaffPass });
    expect(changeRes.status).toBe(200);

    // Now staff still cannot access owner routes (RBAC)
    const staffUsersRes = await staffAgent.get("/api/v1/users");
    expect(staffUsersRes.status).toBe(403);
    expect(staffUsersRes.body.error.code).toBe("FORBIDDEN");
  });

  it("handles forgot-password via SITE_URL, single-use reset token, and revokes active sessions", async () => {
    const staff = await UserModel.create({
      storeId,
      email: "pharmacist@example.in",
      passwordHash: await hashPassword("OldPharmacistPass#2026"),
      name: "Dr. Meera",
      role: "staff",
      active: true,
      mustChangePassword: false,
    });

    const staffAgent = request.agent(app);
    await staffAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: staff.email, password: "OldPharmacistPass#2026" });
    expect((await staffAgent.get("/api/v1/auth/me")).status).toBe(200);

    // Same response for non-existent and existing email
    const unknownForgot = await request(app)
      .post("/api/v1/auth/forgot-password")
      .set("Origin", FRONTEND_ORIGIN)
      .set("Host", "evil-host.attacker.com")
      .send({ email: "nobody@example.in" });
    const knownForgot = await request(app)
      .post("/api/v1/auth/forgot-password")
      .set("Origin", FRONTEND_ORIGIN)
      .set("Host", "evil-host.attacker.com")
      .send({ email: staff.email });

    expect(unknownForgot.status).toBe(200);
    expect(knownForgot.status).toBe(200);
    expect(unknownForgot.body).toEqual(knownForgot.body);
    expect(sentEmails).toHaveLength(1);

    const emailBody = sentEmails[0]?.text ?? "";
    expect(emailBody).toContain("https://app.example.in/reset-password?token=");
    expect(emailBody).not.toContain("evil-host.attacker.com");

    const tokenMatch = emailBody.match(/token=([a-f0-9]+)/);
    expect(tokenMatch?.[1]).toBeTruthy();
    const rawToken = tokenMatch![1]!;

    // Reset password using raw token
    const resetRes = await request(app)
      .post("/api/v1/auth/reset-password")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ token: rawToken, newPassword: "BrandNewResetPass#2026" });
    expect(resetRes.status).toBe(200);

    // Existing session was revoked
    expect((await staffAgent.get("/api/v1/auth/me")).status).toBe(401);

    // Reusing token fails
    const reuseRes = await request(app)
      .post("/api/v1/auth/reset-password")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ token: rawToken, newPassword: "AnotherNewPass#2026" });
    expect(reuseRes.status).toBe(400);
    expect(reuseRes.body.error.code).toBe("INVALID_OR_EXPIRED_TOKEN");
  });

  it("revokes staff sessions immediately when owner deactivates staff", async () => {
    const ownerAgent = request.agent(app);
    await ownerAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: ownerPassword });

    const created = await ownerAgent
      .post("/api/v1/users")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ name: "Ravi", email: "ravi@example.in" });

    const staffId = created.body.data.user.id as string;
    const tempPass = created.body.data.temporaryPassword as string;

    const staffAgent = request.agent(app);
    await staffAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: "ravi@example.in", password: tempPass });
    expect((await staffAgent.get("/api/v1/auth/me")).status).toBe(200);

    const deactivateRes = await ownerAgent
      .patch(`/api/v1/users/${staffId}`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ active: false });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.data.user.active).toBe(false);

    // Staff session is terminated and cannot re-login
    expect((await staffAgent.get("/api/v1/auth/me")).status).toBe(401);
    const relogin = await staffAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: "ravi@example.in", password: tempPass });
    expect(relogin.status).toBe(401);

    const logs = await AuditLogModel.find({ storeId }).lean();
    expect(logs.some((l) => l.action === "user.deactivated")).toBe(true);
  });
});
