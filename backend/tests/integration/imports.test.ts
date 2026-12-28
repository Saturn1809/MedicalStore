import ExcelJS from "exceljs";
import { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { UserModel } from "../../src/modules/auth/user.model";
import { ImportModel } from "../../src/modules/imports/import.model";
import { ImportRowModel } from "../../src/modules/imports/importRow.model";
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

describe("Phase 5 bulk imports integration", () => {
  let app: Express;
  let storeId: string;
  const ownerEmail = "owner@imp5.in";
  const pass = "ImportFivePass#2026";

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
      ImportModel.deleteMany({}),
      ImportRowModel.deleteMany({}),
    ]);

    const store = await StoreModel.create({
      slug: "import-pharmacy",
      name: "Import Pharmacy",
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
    storeId = store._id.toString();

    await UserModel.create({
      storeId: store._id,
      email: ownerEmail,
      passwordHash: await hashPassword(pass),
      name: "Owner",
      role: "owner",
      active: true,
      mustChangePassword: false,
    });
  });

  it("previews CSV without changing stock, commits in partial mode, and makes repeat commit a no-op", async () => {
    await MedicineModel.create({
      storeId,
      sku: "EXISTING-1",
      brandName: "Old Name",
      genericName: "Salt A",
      manufacturer: "Mfg A",
      searchName: "old name",
      searchGeneric: "salt a",
      quantity: 5,
      active: true,
    });

    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: pass });

    const csv = [
      "sku,brandName,genericName,manufacturer,quantity,ptr,ptc",
      "EXISTING-1,Updated Name,Salt A,Mfg A,12,10.00,15.00",
      "NEW-1,Dolo 650,Paracetamol,Micro Labs,20,24.50,30.91",
      "NEW-1,Dolo 650,Paracetamol,Micro Labs,10,24.50,30.91",
    ].join("\n");

    const previewRes = await agent
      .post("/api/v1/imports")
      .set("Origin", FRONTEND_ORIGIN)
      .field("mode", "partial")
      .attach("file", Buffer.from(csv, "utf8"), "weekly.csv");

    expect(previewRes.status).toBe(201);
    const importId = previewRes.body.data.import.id as string;
    expect(previewRes.body.data.import.status).toBe("preview");
    expect(previewRes.body.data.import.counts).toMatchObject({
      total: 2,
      create: 1,
      update: 1,
      unchanged: 0,
      invalid: 0,
      zeroed: 0,
    });

    // Nothing changed yet before commit
    const beforeCommitMed = await MedicineModel.findOne({
      storeId,
      sku: "EXISTING-1",
    }).lean();
    expect(beforeCommitMed?.quantity).toBe(5);

    // Fetch preview by id
    const getRes = await agent.get(`/api/v1/imports/${importId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.errors).toEqual([]);

    // Commit first time
    const commit1 = await agent
      .post(`/api/v1/imports/${importId}/commit`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({});
    expect(commit1.status).toBe(200);
    expect(commit1.body.data.import.status).toBe("done");
    expect(commit1.body.meta.alreadyDone).toBe(false);

    const existingAfter = await MedicineModel.findOne({
      storeId,
      sku: "EXISTING-1",
    }).lean();
    const newAfter = await MedicineModel.findOne({
      storeId,
      sku: "NEW-1",
    }).lean();
    expect(existingAfter?.quantity).toBe(12);
    expect(newAfter?.quantity).toBe(30); // summed 20 + 10

    const movementCountAfterFirst = await StockMovementModel.countDocuments({
      storeId,
    });
    expect(movementCountAfterFirst).toBe(2);

    // Commit second time is a safe no-op
    const commit2 = await agent
      .post(`/api/v1/imports/${importId}/commit`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({});
    expect(commit2.status).toBe(200);
    expect(commit2.body.meta.alreadyDone).toBe(true);
    expect(await StockMovementModel.countDocuments({ storeId })).toBe(2);
  });

  it("enforces snapshot confirmation, refuses invalid snapshot rows, and zeroes missing SKUs", async () => {
    await MedicineModel.create({
      storeId,
      sku: "MISSING-SKU",
      brandName: "Old Med",
      genericName: "Old Salt",
      manufacturer: "Old Mfg",
      searchName: "old med",
      searchGeneric: "old salt",
      quantity: 14,
      active: true,
    });

    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: pass });

    // Invalid row snapshot must refuse commit
    const badCsv = [
      "sku,brandName,genericName,manufacturer,quantity",
      "OK-1,Valid,Salt,Mfg,5",
      "BAD-1,Bad,Salt,Mfg,not-a-number",
    ].join("\n");
    const badPrev = await agent
      .post("/api/v1/imports")
      .set("Origin", FRONTEND_ORIGIN)
      .field("mode", "snapshot")
      .attach("file", Buffer.from(badCsv, "utf8"), "bad.csv");
    const badImportId = badPrev.body.data.import.id as string;

    const refusedInvalid = await agent
      .post(`/api/v1/imports/${badImportId}/commit`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ confirmSnapshot: true });
    expect(refusedInvalid.status).toBe(400);
    expect(refusedInvalid.body.error.code).toBe("SNAPSHOT_HAS_INVALID_ROWS");

    // Valid XLSX snapshot without confirmation must be refused
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Stock");
    ws.addRow(["sku", "brandName", "genericName", "manufacturer", "quantity"]);
    ws.addRow(["KEEP-1", "Keep Med", "Salt", "Mfg", 9]);
    const xlsxBuf = Buffer.from(await wb.xlsx.writeBuffer());

    const goodPrev = await agent
      .post("/api/v1/imports")
      .set("Origin", FRONTEND_ORIGIN)
      .field("mode", "snapshot")
      .attach("file", xlsxBuf, "snapshot.xlsx");
    expect(goodPrev.status).toBe(201);
    expect(goodPrev.body.data.import.counts.zeroed).toBe(1);
    const goodImportId = goodPrev.body.data.import.id as string;

    const noConfirm = await agent
      .post(`/api/v1/imports/${goodImportId}/commit`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({});
    expect(noConfirm.status).toBe(400);
    expect(noConfirm.body.error.code).toBe("SNAPSHOT_CONFIRMATION_REQUIRED");

    const confirmed = await agent
      .post(`/api/v1/imports/${goodImportId}/commit`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({ confirmSnapshot: true });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.import.status).toBe("done");

    const missingAfter = await MedicineModel.findOne({
      storeId,
      sku: "MISSING-SKU",
    }).lean();
    expect(missingAfter?.quantity).toBe(0);
  });
});
