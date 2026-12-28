import { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { AuditLogModel } from "../../src/modules/audit/auditLog.model";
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

describe("Phase 4 medicines, stock ledger & public search", () => {
  let app: Express;
  let storeId: string;
  let storeSlug: string;
  const ownerEmail = "owner@med4.in";
  const staffEmail = "staff@med4.in";
  const pass = "MedFourStrongPass#2026";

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
      AuditLogModel.deleteMany({}),
    ]);

    const store = await StoreModel.create({
      slug: "gomti-pharmacy",
      name: "Gomti Pharmacy",
      type: "retail",
      licences: [],
      licenceHolder: { name: "Vikas" },
      address: {
        line1: "Gomti Nagar",
        city: "Lucknow",
        district: "Lucknow",
        pincode: "226010",
      },
      phone: "9876543210",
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
        name: "Owner",
        role: "owner",
        active: true,
        mustChangePassword: false,
      },
      {
        storeId: store._id,
        email: staffEmail,
        passwordHash,
        name: "Staff",
        role: "staff",
        active: true,
        mustChangePassword: false,
      },
    ]);
  });

  it("handles owner catalog CRUD, staff stock updates, idempotency replay, and /stock/verify", async () => {
    const ownerAgent = request.agent(app);
    await ownerAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: pass });

    const createRes = await ownerAgent
      .post("/api/v1/medicines")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        sku: "DOLO-650",
        brandName: "Dolo 650",
        genericName: "Paracetamol",
        manufacturer: "Micro Labs",
        strength: "650mg",
        form: "Tablet",
        packSize: "15s",
        ptrPaise: 2450,
        ptcPaise: 3091,
      });
    expect(createRes.status).toBe(201);
    const medId = createRes.body.data.medicine.id as string;
    expect(createRes.body.data.medicine.quantity).toBe(0);

    // Staff cannot create or edit medicine details
    const staffAgent = request.agent(app);
    await staffAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: staffEmail, password: pass });

    const staffCreate = await staffAgent
      .post("/api/v1/medicines")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        brandName: "Other",
        genericName: "Other",
        manufacturer: "Other",
      });
    expect(staffCreate.status).toBe(403);

    // Staff updates stock with Idempotency-Key
    const setRes = await staffAgent
      .post(`/api/v1/medicines/${medId}/stock`)
      .set("Origin", FRONTEND_ORIGIN)
      .set("Idempotency-Key", "key-set-10")
      .send({ type: "set", value: 10, reason: "Opening stock" });
    expect(setRes.status).toBe(200);
    expect(setRes.body.data.medicine.quantity).toBe(10);
    expect(setRes.body.data.movement).toMatchObject({
      type: "set",
      before: 0,
      after: 10,
      delta: 10,
    });
    expect(setRes.body.meta.replayed).toBe(false);

    // Staff adjusts stock -3
    const adjRes = await staffAgent
      .post(`/api/v1/medicines/${medId}/stock`)
      .set("Origin", FRONTEND_ORIGIN)
      .set("Idempotency-Key", "key-adj-minus-3")
      .send({ type: "adjust", value: -3, reason: "Sold 3 packs" });
    expect(adjRes.status).toBe(200);
    expect(adjRes.body.data.medicine.quantity).toBe(7);

    // Repeating same Idempotency-Key replays without applying again
    const replayRes = await staffAgent
      .post(`/api/v1/medicines/${medId}/stock`)
      .set("Origin", FRONTEND_ORIGIN)
      .set("Idempotency-Key", "key-adj-minus-3")
      .send({ type: "adjust", value: -3, reason: "Sold 3 packs" });
    expect(replayRes.status).toBe(200);
    expect(replayRes.body.meta.replayed).toBe(true);
    expect(replayRes.body.data.medicine.quantity).toBe(7);

    // Movements list
    const movRes = await staffAgent.get(`/api/v1/medicines/${medId}/movements`);
    expect(movRes.status).toBe(200);
    expect(movRes.body.data.movements).toHaveLength(2);

    // Verify stock timestamp
    const verifyRes = await staffAgent
      .post("/api/v1/stock/verify")
      .set("Origin", FRONTEND_ORIGIN);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.stockVerifiedAt).toBeTruthy();
  });

  it("supports public prefix search, cursor pagination, and retail vs hospital field rules", async () => {
    const ownerAgent = request.agent(app);
    await ownerAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: pass });

    const meds = [
      {
        sku: "SKU-1",
        brandName: "Augmentin 625",
        genericName: "Amoxicillin",
        manufacturer: "GSK",
        ptrPaise: 15000,
        ptcPaise: 20000,
      },
      {
        sku: "SKU-2",
        brandName: "Azithral 500",
        genericName: "Azithromycin",
        manufacturer: "Alembic",
        ptrPaise: 9000,
        ptcPaise: 12000,
      },
      {
        sku: "SKU-3",
        brandName: "Dolo 650",
        genericName: "Paracetamol",
        manufacturer: "Micro Labs",
        ptrPaise: 2450,
        ptcPaise: 3091,
      },
      {
        sku: "SKU-4",
        brandName: "Inactive Med",
        genericName: "Inactive",
        manufacturer: "Test",
        active: false,
      },
    ];

    const createdIds: string[] = [];
    for (const m of meds) {
      const res = await ownerAgent
        .post("/api/v1/medicines")
        .set("Origin", FRONTEND_ORIGIN)
        .send(m);
      createdIds.push(res.body.data.medicine.id as string);
    }

    await ownerAgent
      .post(`/api/v1/medicines/${createdIds[0]}/stock`)
      .set("Origin", FRONTEND_ORIGIN)
      .set("Idempotency-Key", "k1")
      .send({ type: "set", value: 5 });

    // Cursor pagination (limit 2 across 3 active meds)
    const page1 = await request(app).get(
      `/api/v1/public/stores/${storeSlug}/medicines?limit=2`
    );
    expect(page1.status).toBe(200);
    expect(page1.body.data.medicines).toHaveLength(2);
    expect(page1.body.meta.nextCursor).toBeTruthy();
    // Retail hides quantity & PTR/PTC
    expect(page1.body.data.medicines[0].inStock).toBe(true);
    expect(page1.body.data.medicines[0].quantity).toBeUndefined();
    expect(page1.body.data.medicines[0].ptrPaise).toBeUndefined();

    const page2 = await request(app).get(
      `/api/v1/public/stores/${storeSlug}/medicines?limit=2&cursor=${page1.body.meta.nextCursor}`
    );
    expect(page2.status).toBe(200);
    expect(page2.body.data.medicines).toHaveLength(1);
    expect(page2.body.meta.nextCursor).toBeNull();

    // Prefix search on genericName ("para" matches Paracetamol)
    const searchRes = await request(app).get(
      `/api/v1/public/stores/${storeSlug}/medicines?q=para`
    );
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.medicines).toHaveLength(1);
    expect(searchRes.body.data.medicines[0].brandName).toBe("Dolo 650");

    // Switch store to hospital + showQuantity: true
    await StoreModel.updateOne(
      { _id: storeId },
      { $set: { type: "hospital", "settings.showQuantity": true } }
    );

    const hospRes = await request(app).get(
      `/api/v1/public/stores/${storeSlug}/medicines?q=aug`
    );
    expect(hospRes.status).toBe(200);
    expect(hospRes.body.data.medicines[0].quantity).toBe(5);
    expect(hospRes.body.data.medicines[0].ptrPaise).toBe(15000);
    expect(hospRes.body.data.medicines[0].ptcPaise).toBe(20000);
  });
});
