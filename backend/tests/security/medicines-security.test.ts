import { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { UserModel } from "../../src/modules/auth/user.model";
import { MedicineModel } from "../../src/modules/medicines/medicine.model";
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

describe("Phase 4 medicines & stock security controls", () => {
  let app: Express;
  let storeBMedId: string;
  const storeAOwnerEmail = "ownera@sec4.in";
  const pass = "SecFourStrongPass#2026";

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
      MedicineModel.deleteMany({}),
    ]);

    const [storeA, storeB] = await StoreModel.create([
      {
        slug: "store-sec-a",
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
        slug: "store-sec-b",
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

    await UserModel.create({
      storeId: storeA!._id,
      email: storeAOwnerEmail,
      passwordHash: await hashPassword(pass),
      name: "Owner A",
      role: "owner",
      active: true,
      mustChangePassword: false,
    });

    const medB = await MedicineModel.create({
      storeId: storeB!._id,
      sku: "B-ONLY",
      brandName: "Secret Med",
      genericName: "Secret",
      manufacturer: "Lab",
      searchName: "secret med",
      searchGeneric: "secret",
      quantity: 20,
      active: true,
    });
    storeBMedId = medB._id.toString();
  });

  it("blocks mass assignment of quantity and storeId on medicine create/update", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: storeAOwnerEmail, password: pass });

    const createWithQty = await agent
      .post("/api/v1/medicines")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        brandName: "Crocin",
        genericName: "Paracetamol",
        manufacturer: "GSK",
        quantity: 999,
      });
    expect(createWithQty.status).toBe(400);
    expect(createWithQty.body.error.code).toBe("VALIDATION_ERROR");

    const validCreate = await agent
      .post("/api/v1/medicines")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        brandName: "Crocin",
        genericName: "Paracetamol",
        manufacturer: "GSK",
      });
    const medAId = validCreate.body.data.medicine.id as string;

    const patchWithQty = await agent
      .patch(`/api/v1/medicines/${medAId}`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ quantity: 500 });
    expect(patchWithQty.status).toBe(400);
    expect(patchWithQty.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("isolates medicines and stock mutations by session storeId", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: storeAOwnerEmail, password: pass });

    const patchOther = await agent
      .patch(`/api/v1/medicines/${storeBMedId}`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ brandName: "Hacked" });
    expect(patchOther.status).toBe(404);

    const stockOther = await agent
      .post(`/api/v1/medicines/${storeBMedId}/stock`)
      .set("Origin", FRONTEND_ORIGIN)
      .set("Idempotency-Key", "cross-store-attempt")
      .send({ type: "set", value: 0 });
    expect(stockOther.status).toBe(404);

    const movOther = await agent.get(
      `/api/v1/medicines/${storeBMedId}/movements`
    );
    expect(movOther.status).toBe(404);
  });

  it("requires Idempotency-Key and guards public search against regex abuse", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: storeAOwnerEmail, password: pass });

    const noKey = await agent
      .post(`/api/v1/medicines/${storeBMedId}/stock`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ type: "set", value: 5 });
    expect(noKey.status).toBe(400);
    expect(noKey.body.error.code).toBe("MISSING_IDEMPOTENCY_KEY");

    const longSearch = await request(app).get(
      `/api/v1/public/stores/store-sec-a/medicines?q=${"a".repeat(61)}`
    );
    expect(longSearch.status).toBe(400);
    expect(longSearch.body.error.code).toBe("VALIDATION_ERROR");

    const regexChars = await request(app).get(
      `/api/v1/public/stores/store-sec-a/medicines?q=${encodeURIComponent(".*+?^$")}`
    );
    expect(regexChars.status).toBe(200);
    expect(regexChars.body.data.medicines).toEqual([]);
  });
});
