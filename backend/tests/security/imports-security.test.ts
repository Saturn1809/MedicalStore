import { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { UserModel } from "../../src/modules/auth/user.model";
import { ImportModel } from "../../src/modules/imports/import.model";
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

describe("Phase 5 imports security controls", () => {
  let app: Express;
  let storeBImportId: string;
  const ownerAEmail = "ownera@impsec.in";
  const staffAEmail = "staffa@impsec.in";
  const pass = "ImpSecStrongPass#2026";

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
      ImportModel.deleteMany({}),
    ]);

    const [storeA, storeB] = await StoreModel.create([
      {
        slug: "imp-sec-a",
        name: "Store A",
        type: "retail",
        licences: [],
        licenceHolder: { name: "A" },
        address: {
          line1: "1",
          city: "Lucknow",
          district: "Lucknow",
          pincode: "226001",
        },
        phone: "9999999999",
        settings: { showQuantity: false },
      },
      {
        slug: "imp-sec-b",
        name: "Store B",
        type: "retail",
        licences: [],
        licenceHolder: { name: "B" },
        address: {
          line1: "2",
          city: "Kanpur",
          district: "Kanpur",
          pincode: "208001",
        },
        phone: "8888888888",
        settings: { showQuantity: false },
      },
    ]);

    const passwordHash = await hashPassword(pass);
    const [, userB] = await UserModel.create([
      {
        storeId: storeA!._id,
        email: ownerAEmail,
        passwordHash,
        name: "Owner A",
        role: "owner",
        active: true,
        mustChangePassword: false,
      },
      {
        storeId: storeB!._id,
        email: "ownerb@impsec.in",
        passwordHash,
        name: "Owner B",
        role: "owner",
        active: true,
        mustChangePassword: false,
      },
      {
        storeId: storeA!._id,
        email: staffAEmail,
        passwordHash,
        name: "Staff A",
        role: "staff",
        active: true,
        mustChangePassword: false,
      },
    ]);

    const impB = await ImportModel.create({
      storeId: storeB!._id,
      userId: userB!._id,
      fileName: "secret.csv",
      fileHash: "abc123",
      mode: "partial",
      status: "preview",
      counts: { total: 0, create: 0, update: 0, unchanged: 0, invalid: 0, zeroed: 0 },
    });
    storeBImportId = impB._id.toString();
  });

  it("blocks staff from importing and isolates imports by storeId", async () => {
    const staffAgent = request.agent(app);
    await staffAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: staffAEmail, password: pass });

    const staffUpload = await staffAgent
      .post("/api/v1/imports")
      .set("Origin", FRONTEND_ORIGIN)
      .attach("file", Buffer.from("sku,brandName\n1,A"), "s.csv");
    expect(staffUpload.status).toBe(403);

    const ownerAgent = request.agent(app);
    await ownerAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerAEmail, password: pass });

    const otherGet = await ownerAgent.get(`/api/v1/imports/${storeBImportId}`);
    expect(otherGet.status).toBe(404);

    const otherCommit = await ownerAgent
      .post(`/api/v1/imports/${storeBImportId}/commit`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({});
    expect(otherCommit.status).toBe(404);
  });

  it("rejects malicious or spoofed file uploads", async () => {
    const ownerAgent = request.agent(app);
    await ownerAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerAEmail, password: pass });

    const exeRes = await ownerAgent
      .post("/api/v1/imports")
      .set("Origin", FRONTEND_ORIGIN)
      .attach("file", Buffer.from("MZfake"), "payload.exe");
    expect(exeRes.status).toBe(400);
    expect(exeRes.body.error.code).toBe("UNSUPPORTED_FILE_TYPE");

    const spoofXlsx = await ownerAgent
      .post("/api/v1/imports")
      .set("Origin", FRONTEND_ORIGIN)
      .attach("file", Buffer.from("not a real zip"), "fake.xlsx");
    expect(spoofXlsx.status).toBe(400);
    expect(spoofXlsx.body.error.code).toBe("INVALID_FILE_CONTENT");
  });
});
