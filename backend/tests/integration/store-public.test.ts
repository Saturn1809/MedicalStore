import { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { AuditLogModel } from "../../src/modules/audit/auditLog.model";
import { UserModel } from "../../src/modules/auth/user.model";
import { PharmacistModel } from "../../src/modules/pharmacists/pharmacist.model";
import { StoreModel } from "../../src/modules/stores/store.model";
import { hashPassword } from "../../src/utils/password";
import { startTestDb, stopTestDb } from "../helpers/db";

const FRONTEND_ORIGIN = "http://localhost:3000";
const testEnv = parseEnv({
  NODE_ENV: "test",
  FRONTEND_URL: FRONTEND_ORIGIN,
  SITE_URL: "https://app.example.in",
  SESSION_SECRET: "test-session-secret-must-be-at-least-32-chars",
  CLOUDINARY_CLOUD_NAME: "medstore-cloud",
  CLOUDINARY_API_KEY: "cloud-key",
  CLOUDINARY_API_SECRET: "cloud-secret-never-exposed",
});

describe("Phase 3 store, pharmacist, media & public disclosure", () => {
  let app: Express;
  let storeId: string;
  let storeSlug: string;
  const ownerEmail = "owner@store3.in";
  const staffEmail = "staff@store3.in";
  const pass = "StoreThreeStrongPass#2026";

  beforeAll(async () => {
    await startTestDb();
    app = createApp(testEnv, { loginIpMax: 100, loginAccountMax: 100 });
  });

  afterAll(async () => {
    await stopTestDb();
  });

  beforeEach(async () => {
    await Promise.all([
      StoreModel.deleteMany({}),
      UserModel.deleteMany({}),
      PharmacistModel.deleteMany({}),
      AuditLogModel.deleteMany({}),
    ]);

    const store = await StoreModel.create({
      slug: "awadh-medical-hall",
      name: "Awadh Medical Hall",
      type: "retail",
      licences: [
        {
          number: "UP-LKO-20-2026-01",
          form: "Form 20",
          validUntil: new Date("2029-12-31T00:00:00.000Z"),
        },
      ],
      licenceHolder: { name: "Suresh Tiwari" },
      address: {
        line1: "45 Aminabad",
        city: "Lucknow",
        district: "Lucknow",
        pincode: "226018",
      },
      phone: "+91-9876500001",
      settings: { showQuantity: false },
    });
    storeId = store._id.toString();
    storeSlug = store.slug;

    const passwordHash = await hashPassword(pass);
    await UserModel.create([
      {
        storeId: store._id,
        email: ownerEmail,
        passwordHash,
        name: "Suresh Tiwari",
        role: "owner",
        active: true,
        mustChangePassword: false,
      },
      {
        storeId: store._id,
        email: staffEmail,
        passwordHash,
        name: "Ankit Staff",
        role: "staff",
        active: true,
        mustChangePassword: false,
      },
    ]);
  });

  it("returns store with staleStock flag, enforces owner role for mutations, and updates licences", async () => {
    const staffAgent = request.agent(app);
    await staffAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: staffEmail, password: pass });

    const staffGet = await staffAgent.get("/api/v1/store");
    expect(staffGet.status).toBe(200);
    expect(staffGet.body.data.store.staleStock).toBe(true);

    const staffPatch = await staffAgent
      .patch("/api/v1/store")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ name: "Hijacked Name" });
    expect(staffPatch.status).toBe(403);

    const ownerAgent = request.agent(app);
    await ownerAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: pass });

    const patchRes = await ownerAgent
      .patch("/api/v1/store")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        name: "Awadh Medical Hall & Pharmacy",
        websiteUrl: "https://www.awadhmed.in",
        licences: [
          {
            number: "UP-LKO-20B-2026-09",
            form: "Form 20B",
            validUntil: "2030-06-30T00:00:00.000Z",
          },
        ],
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.store.name).toBe("Awadh Medical Hall & Pharmacy");
    expect(patchRes.body.data.store.licences).toHaveLength(1);

    await StoreModel.updateOne(
      { _id: storeId },
      { $set: { stockVerifiedAt: new Date() } }
    );
    const freshGet = await ownerAgent.get("/api/v1/store");
    expect(freshGet.body.data.store.staleStock).toBe(false);
  });

  it("signs media upload, gates pharmacist photo on consent, and returns explicit public disclosure", async () => {
    const ownerAgent = request.agent(app);
    await ownerAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: pass });

    const sigRes = await ownerAgent
      .post("/api/v1/media/signature")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ purpose: "pharmacist" });

    expect(sigRes.status).toBe(200);
    expect(sigRes.body.data.folder).toBe(`medicalstore/${storeId}/pharmacist`);
    expect(sigRes.body.data.allowedFormats).toEqual(["jpg", "png", "webp"]);
    expect(JSON.stringify(sigRes.body)).not.toContain("cloud-secret-never-exposed");

    const publicId = `medicalstore/${storeId}/pharmacist/dr_priya`;

    // Upload without consent: photo must NOT appear publicly
    const putNoConsent = await ownerAgent
      .put("/api/v1/pharmacist")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        name: "Dr. Priya Sharma",
        registrationNumber: "UPPC-99887",
        photo: { publicId, version: 101 },
        photoConsentGiven: false,
      });
    expect(putNoConsent.status).toBe(200);

    const publicNoConsent = await request(app).get(
      `/api/v1/public/stores/${storeSlug}`
    );
    expect(publicNoConsent.status).toBe(200);
    expect(publicNoConsent.headers["cache-control"]).toContain("public, max-age=60");
    expect(publicNoConsent.body.data.store.pharmacist).toEqual({
      name: "Dr. Priya Sharma",
      registrationNumber: "UPPC-99887",
      photo: null,
    });
    expect(publicNoConsent.body.data.store._id).toBeUndefined();

    // Grant photo consent
    const putWithConsent = await ownerAgent
      .put("/api/v1/pharmacist")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        name: "Dr. Priya Sharma",
        registrationNumber: "UPPC-99887",
        photo: { publicId, version: 101 },
        photoConsentGiven: true,
      });
    expect(putWithConsent.status).toBe(200);
    expect(putWithConsent.body.data.pharmacist.photoConsentAt).toBeTruthy();

    const publicWithConsent = await request(app).get(
      `/api/v1/public/stores/${storeSlug}`
    );
    expect(publicWithConsent.status).toBe(200);
    expect(publicWithConsent.body.data.store.pharmacist.photo).toEqual({
      publicId,
      version: 101,
      url: `https://res.cloudinary.com/medstore-cloud/image/upload/v101/${publicId}`,
    });
  });
});
