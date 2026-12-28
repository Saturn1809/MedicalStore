import http from "node:http";
import { Express } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { parseEnv } from "../../src/config/env";
import { AuditLogModel } from "../../src/modules/audit/auditLog.model";
import { UserModel } from "../../src/modules/auth/user.model";
import { ImportModel } from "../../src/modules/imports/import.model";
import { ImportRowModel } from "../../src/modules/imports/importRow.model";
import { MedicineModel } from "../../src/modules/medicines/medicine.model";
import { StockMovementModel } from "../../src/modules/stock/stockMovement.model";
import { StoreModel } from "../../src/modules/stores/store.model";
import { closeAllSseConnections } from "../../src/realtime/sse";
import { hashPassword } from "../../src/utils/password";
import { startTestDb, stopTestDb } from "../helpers/db";

const FRONTEND_ORIGIN = "http://localhost:3000";
const testEnv = parseEnv({
  NODE_ENV: "test",
  FRONTEND_URL: FRONTEND_ORIGIN,
  SITE_URL: "https://app.example.in",
  SESSION_SECRET: "test-session-secret-must-be-at-least-32-chars",
});

function connectSse(port: number, slug: string): Promise<{
  waitFor: (needle: string) => Promise<string>;
  close: () => void;
}> {
  return new Promise((resolve, reject) => {
    let buffer = "";
    const waiters: Array<{ needle: string; done: (text: string) => void }> = [];

    const req = http.get(
      {
        hostname: "127.0.0.1",
        port,
        path: `/api/v1/public/stores/${slug}/stream`,
        headers: { Accept: "text/event-stream" },
      },
      (res) => {
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => {
          buffer += chunk;
          for (let i = waiters.length - 1; i >= 0; i -= 1) {
            const w = waiters[i]!;
            if (buffer.includes(w.needle)) {
              waiters.splice(i, 1);
              w.done(buffer);
            }
          }
        });
        resolve({
          waitFor(needle: string) {
            if (buffer.includes(needle)) return Promise.resolve(buffer);
            return new Promise((r) => waiters.push({ needle, done: r }));
          },
          close() {
            req.destroy();
          },
        });
      }
    );

    req.on("error", reject);
  });
}

describe("Phase 7 end-to-end API workflow", () => {
  let app: Express;
  let server: http.Server;
  let port: number;
  const storeSlug = "e2e-retail-store";
  const ownerEmail = "owner@e2e.in";
  const ownerPass = "E2eOwnerStrongPass#2026";

  beforeAll(async () => {
    await startTestDb();
    app = createApp(testEnv, { loginIpMax: 100, loginAccountMax: 100 });
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", () => resolve()));
    const addr = server.address();
    if (!addr || typeof addr === "string") {
      throw new Error("Expected TCP port");
    }
    port = addr.port;
  });

  afterAll(async () => {
    closeAllSseConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await stopTestDb();
  });

  beforeEach(async () => {
    closeAllSseConnections();
    await Promise.all([
      StoreModel.deleteMany({}),
      UserModel.deleteMany({}),
      MedicineModel.deleteMany({}),
      StockMovementModel.deleteMany({}),
      ImportModel.deleteMany({}),
      ImportRowModel.deleteMany({}),
      AuditLogModel.deleteMany({}),
    ]);

    const store = await StoreModel.create({
      slug: storeSlug,
      name: "E2E Retail Pharmacy",
      type: "retail",
      licences: [
        {
          number: "UP-LKO-20-2026-E2E",
          form: "Form 20",
          validUntil: new Date("2030-01-01T00:00:00.000Z"),
        },
      ],
      licenceHolder: { name: "E2E Owner" },
      address: {
        line1: "100 Main Road",
        city: "Lucknow",
        district: "Lucknow",
        pincode: "226001",
      },
      phone: "+91-9876543210",
      settings: { showQuantity: false },
    });

    await UserModel.create({
      storeId: store._id,
      email: ownerEmail,
      passwordHash: await hashPassword(ownerPass),
      name: "E2E Owner",
      role: "owner",
      active: true,
      mustChangePassword: false,
    });
  });

  it("runs login -> add staff -> forced password change -> update stock -> SSE -> bulk import", async () => {
    // 1. Owner logs in and adds a medicine + staff member
    const ownerAgent = request.agent(app);
    const ownerLogin = await ownerAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: ownerPass });
    expect(ownerLogin.status).toBe(200);

    const medRes = await ownerAgent
      .post("/api/v1/medicines")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        sku: "DOLO-E2E",
        brandName: "Dolo 650",
        genericName: "Paracetamol",
        manufacturer: "Micro Labs",
      });
    expect(medRes.status).toBe(201);
    const medId = medRes.body.data.medicine.id as string;

    const addStaffRes = await ownerAgent
      .post("/api/v1/users")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ name: "E2E Staff", email: "staff@e2e.in" });
    expect(addStaffRes.status).toBe(201);
    const tempPassword = addStaffRes.body.data.temporaryPassword as string;

    // 2. Staff logs in with temporary password and is forced to change it
    const staffAgent = request.agent(app);
    const staffLogin = await staffAgent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: "staff@e2e.in", password: tempPassword });
    expect(staffLogin.status).toBe(200);
    expect(staffLogin.body.data.user.mustChangePassword).toBe(true);

    const blockedStock = await staffAgent
      .post(`/api/v1/medicines/${medId}/stock`)
      .set("Origin", FRONTEND_ORIGIN)
      .set("Idempotency-Key", "e2e-blocked")
      .send({ type: "set", value: 10 });
    expect(blockedStock.status).toBe(403);
    expect(blockedStock.body.error.code).toBe("PASSWORD_CHANGE_REQUIRED");

    const changePw = await staffAgent
      .post("/api/v1/auth/change-password")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        currentPassword: tempPassword,
        newPassword: "E2eStaffNewPass#2026",
      });
    expect(changePw.status).toBe(200);

    // 3. Public client connects to SSE stream
    const stream = await connectSse(port, storeSlug);
    await stream.waitFor(": connected");

    // 4. Staff updates stock -> public SSE receives stock.changed without quantity
    const stockRes = await staffAgent
      .post(`/api/v1/medicines/${medId}/stock`)
      .set("Origin", FRONTEND_ORIGIN)
      .set("Idempotency-Key", "e2e-set-25")
      .send({ type: "set", value: 25, reason: "Verified shelf count" });
    expect(stockRes.status).toBe(200);

    const sseChanged = await stream.waitFor("event: stock.changed");
    expect(sseChanged).toContain(`"medicineId":"${medId}"`);
    expect(sseChanged).toContain(`"inStock":true`);
    expect(sseChanged).not.toContain(`"quantity"`);

    // 5. Public medicine search reflects updated stock
    const publicMeds = await request(app).get(
      `/api/v1/public/stores/${storeSlug}/medicines?q=dolo`
    );
    expect(publicMeds.status).toBe(200);
    expect(publicMeds.body.data.medicines[0].inStock).toBe(true);
    expect(publicMeds.body.data.medicines[0].quantity).toBeUndefined();

    // 6. Owner runs bulk CSV import preview + commit -> SSE receives stock.refresh
    const csv = [
      "sku,brandName,genericName,manufacturer,quantity,ptr,ptc",
      "PAN-E2E,Pantocid 40,Pantoprazole,Sun Pharma,30,110.00,155.00",
    ].join("\n");

    const prevRes = await ownerAgent
      .post("/api/v1/imports")
      .set("Origin", FRONTEND_ORIGIN)
      .field("mode", "partial")
      .attach("file", Buffer.from(csv, "utf8"), "weekly.csv");
    expect(prevRes.status).toBe(201);
    const importId = prevRes.body.data.import.id as string;

    const commitRes = await ownerAgent
      .post(`/api/v1/imports/${importId}/commit`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({});
    expect(commitRes.status).toBe(200);

    const sseRefresh = await stream.waitFor("event: stock.refresh");
    expect(sseRefresh).toContain("event: stock.refresh");

    stream.close();
  });
});
