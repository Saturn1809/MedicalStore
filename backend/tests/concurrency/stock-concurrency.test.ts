import { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { UserModel } from "../../src/modules/auth/user.model";
import { MedicineModel } from "../../src/modules/medicines/medicine.model";
import { StockMovementModel } from "../../src/modules/stock/stockMovement.model";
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

describe("Phase 4 stock concurrency & idempotency", () => {
  let app: Express;
  let medicineId: string;
  const ownerEmail = "owner@conc4.in";
  const pass = "ConcurrencyPass#2026";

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
      StockMovementModel.deleteMany({}),
    ]);

    const store = await StoreModel.create({
      slug: "conc-pharmacy",
      name: "Conc Pharmacy",
      type: "retail",
      licences: [],
      licenceHolder: { name: "Owner" },
      address: {
        line1: "1 St",
        city: "Lucknow",
        district: "Lucknow",
        pincode: "226001",
      },
      phone: "9876543210",
      settings: { showQuantity: false },
    });

    await UserModel.create({
      storeId: store._id,
      email: ownerEmail,
      passwordHash: await hashPassword(pass),
      name: "Owner",
      role: "owner",
      active: true,
      mustChangePassword: false,
    });

    const med = await MedicineModel.create({
      storeId: store._id,
      sku: "CONC-1",
      brandName: "Pantocid 40",
      genericName: "Pantoprazole",
      manufacturer: "Sun Pharma",
      searchName: "pantocid 40",
      searchGeneric: "pantoprazole",
      quantity: 5,
      active: true,
    });
    medicineId = med._id.toString();
  });

  it("prevents stock from going below 0 under parallel decrements", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: pass });

    // Fire 8 concurrent decrements of -2 against starting quantity 5
    const requests = Array.from({ length: 8 }, (_, idx) =>
      agent
        .post(`/api/v1/medicines/${medicineId}/stock`)
        .set("Origin", FRONTEND_ORIGIN)
        .set("Idempotency-Key", `parallel-dec-${idx}`)
        .send({ type: "adjust", value: -2 })
    );

    const responses = await Promise.all(requests);
    const successes = responses.filter((r) => r.status === 200);
    const conflicts = responses.filter(
      (r) => r.status === 409 && r.body.error.code === "INSUFFICIENT_STOCK"
    );

    expect(successes).toHaveLength(2);
    expect(conflicts).toHaveLength(6);

    const med = await MedicineModel.findById(medicineId).lean();
    expect(med?.quantity).toBe(1);

    const movements = await StockMovementModel.find({ medicineId }).lean();
    expect(movements).toHaveLength(2);
  });

  it("applies stock change at most once when identical Idempotency-Key is sent concurrently", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: pass });

    const requests = Array.from({ length: 5 }, () =>
      agent
        .post(`/api/v1/medicines/${medicineId}/stock`)
        .set("Origin", FRONTEND_ORIGIN)
        .set("Idempotency-Key", "same-key-concurrent")
        .send({ type: "adjust", value: -2 })
    );

    const responses = await Promise.all(requests);
    for (const r of responses) {
      expect(r.status).toBe(200);
    }

    const med = await MedicineModel.findById(medicineId).lean();
    expect(med?.quantity).toBe(3);

    const movements = await StockMovementModel.find({ medicineId }).lean();
    expect(movements).toHaveLength(1);
  });
});
