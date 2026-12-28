import http from "node:http";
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
import {
  closeAllSseConnections,
  getActiveSseClientCount,
} from "../../src/realtime/sse";
import { hashPassword } from "../../src/utils/password";
import { startTestDb, stopTestDb } from "../helpers/db";

const FRONTEND_ORIGIN = "http://localhost:3000";
const testEnv = parseEnv({
  NODE_ENV: "test",
  FRONTEND_URL: FRONTEND_ORIGIN,
  SITE_URL: "https://app.example.in",
  SESSION_SECRET: "test-session-secret-must-be-at-least-32-chars",
});

function openSseStream(
  port: number,
  slug: string
): Promise<{
  req: http.ClientRequest;
  waitForText: (needle: string) => Promise<string>;
  close: () => void;
}> {
  return new Promise((resolve, reject) => {
    let buffer = "";
    const waiters: Array<{
      needle: string;
      done: (text: string) => void;
    }> = [];

    const checkWaiters = (): void => {
      for (let i = waiters.length - 1; i >= 0; i -= 1) {
        const w = waiters[i]!;
        if (buffer.includes(w.needle)) {
          waiters.splice(i, 1);
          w.done(buffer);
        }
      }
    };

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
          checkWaiters();
        });
        resolve({
          req,
          waitForText(needle: string) {
            if (buffer.includes(needle)) {
              return Promise.resolve(buffer);
            }
            return new Promise((resWait) => {
              waiters.push({ needle, done: resWait });
            });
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

describe("Phase 6 SSE live updates integration", () => {
  let app: Express;
  let server: http.Server;
  let port: number;
  let storeId: string;
  let storeSlug: string;
  let medicineId: string;
  const ownerEmail = "owner@sse6.in";
  const pass = "SseSixStrongPass#2026";

  beforeAll(async () => {
    await startTestDb();
    app = createApp(testEnv, { loginIpMax: 100, loginAccountMax: 100 });
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", () => resolve()));
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Expected ephemeral TCP port");
    }
    port = address.port;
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
    ]);

    const store = await StoreModel.create({
      slug: "sse-pharmacy",
      name: "SSE Pharmacy",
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
    storeSlug = store.slug;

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
      sku: "SSE-1",
      brandName: "Dolo 650",
      genericName: "Paracetamol",
      manufacturer: "Micro Labs",
      searchName: "dolo 650",
      searchGeneric: "paracetamol",
      quantity: 0,
      active: true,
    });
    medicineId = med._id.toString();
  });

  it("streams stock.changed after admin stock update (hiding quantity for retail)", async () => {
    const stream = await openSseStream(port, storeSlug);
    await stream.waitForText(": connected");
    expect(getActiveSseClientCount()).toBe(1);

    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: pass });

    const updateRes = await agent
      .post(`/api/v1/medicines/${medicineId}/stock`)
      .set("Origin", FRONTEND_ORIGIN)
      .set("Idempotency-Key", "sse-update-1")
      .send({ type: "set", value: 15 });
    expect(updateRes.status).toBe(200);

    const payload = await stream.waitForText("event: stock.changed");
    expect(payload).toContain(`"medicineId":"${medicineId}"`);
    expect(payload).toContain(`"inStock":true`);
    expect(payload).not.toContain(`"quantity"`);

    stream.close();
  });

  it("streams a single stock.refresh event after bulk import commit", async () => {
    const stream = await openSseStream(port, storeSlug);
    await stream.waitForText(": connected");

    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: ownerEmail, password: pass });

    const csv = [
      "sku,brandName,genericName,manufacturer,quantity",
      "IMP-1,Med One,Salt,Mfg,10",
      "IMP-2,Med Two,Salt,Mfg,20",
    ].join("\n");

    const prevRes = await agent
      .post("/api/v1/imports")
      .set("Origin", FRONTEND_ORIGIN)
      .field("mode", "partial")
      .attach("file", Buffer.from(csv, "utf8"), "bulk.csv");
    const importId = prevRes.body.data.import.id as string;

    const commitRes = await agent
      .post(`/api/v1/imports/${importId}/commit`)
      .set("Origin", FRONTEND_ORIGIN)
      .send({});
    expect(commitRes.status).toBe(200);

    const payload = await stream.waitForText("event: stock.refresh");
    expect(payload).toContain("event: stock.refresh");
    expect(payload).not.toContain("event: stock.changed");

    stream.close();
    expect(storeId).toBeTruthy();
  });
});
