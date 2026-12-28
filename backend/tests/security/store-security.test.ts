import { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { UserModel } from "../../src/modules/auth/user.model";
import { StoreModel } from "../../src/modules/stores/store.model";
import { hashPassword } from "../../src/utils/password";
import { startTestDb, stopTestDb } from "../helpers/db";

const FRONTEND_ORIGIN = "http://localhost:3000";
const testEnv = parseEnv({
  NODE_ENV: "test",
  FRONTEND_URL: FRONTEND_ORIGIN,
  SITE_URL: "https://app.example.in",
  SESSION_SECRET: "test-session-secret-must-be-at-least-32-chars",
});

describe("Phase 3 store & media security controls", () => {
  let app: Express;
  let storeId: string;
  const ownerEmail = "owner@sec3.in";
  const pass = "StoreSecThreePass#2026";

  beforeAll(async () => {
    await startTestDb();
    app = createApp(testEnv, { loginIpMax: 100, loginAccountMax: 100 });
  });

  afterAll(async () => {
    await stopTestDb();
  });

  beforeEach(async () => {
    await Promise.all([StoreModel.deleteMany({}), UserModel.deleteMany({})]);

    const store = await StoreModel.create({
      slug: "sec-pharmacy",
      name: "Sec Pharmacy",
      type: "retail",
      licences: [],
      licenceHolder: { name: "Owner Sec" },
      address: {
        line1: "1 Lane",
        city: "Lucknow",
        district: "Lucknow",
        pincode: "226001",
      },
      phone: "9876543210",
      settings: { showQuantity: false },
    });
    storeId = store._id.toString();

    await UserModel.create({
      storeId: store._id,
      email: ownerEmail,
      passwordHash: await hashPassword(pass),
      name: "Owner Sec",
      role: "owner",
      active: true,
      mustChangePassword: false,
    });
  });

  it("blocks mass assignment, stored XSS, and cross-store photo spoofing", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: pass });

    const massAssign = await agent
      .patch("/api/v1/store")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ slug: "hijacked-slug", stockVerifiedAt: new Date().toISOString() });
    expect(massAssign.status).toBe(400);
    expect(massAssign.body.error.code).toBe("VALIDATION_ERROR");

    const xssAttempt = await agent
      .patch("/api/v1/store")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ name: "<script>alert(1)</script>" });
    expect(xssAttempt.status).toBe(400);
    expect(xssAttempt.body.error.code).toBe("VALIDATION_ERROR");

    const spoofPhoto = await agent
      .put("/api/v1/pharmacist")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        name: "Dr. Legit",
        registrationNumber: "UPPC-111",
        photo: {
          publicId: "medicalstore/000000000000000000000099/pharmacist/stolen",
          version: 1,
        },
        photoConsentGiven: true,
      });
    expect(spoofPhoto.status).toBe(400);
    expect(spoofPhoto.body.error.code).toBe("INVALID_MEDIA_ASSET");

    const wrongPurposePhoto = await agent
      .put("/api/v1/pharmacist")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        name: "Dr. Legit",
        registrationNumber: "UPPC-111",
        photo: {
          publicId: `medicalstore/${storeId}/medicine/med1`,
          version: 1,
        },
        photoConsentGiven: true,
      });
    expect(wrongPurposePhoto.status).toBe(400);
    expect(wrongPurposePhoto.body.error.code).toBe("INVALID_MEDIA_ASSET");
  });

  it("rejects invalid store slug format on public endpoint", async () => {
    const res = await request(app).get("/api/v1/public/stores/$ne");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});
