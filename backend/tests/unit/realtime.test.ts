import { describe, expect, it } from "vitest";
import { createInMemoryEventBus } from "../../src/realtime/eventBus";
import { formatSseEventPayload } from "../../src/realtime/sse";

describe("realtime eventBus & SSE formatting", () => {
  it("delivers events only to subscribed store listeners and supports unsubscribe", () => {
    const bus = createInMemoryEventBus();
    const receivedA: string[] = [];
    const receivedB: string[] = [];

    const unsubA = bus.subscribe("storeA", (ev) => receivedA.push(ev.type));
    const unsubB = bus.subscribe("storeB", (ev) => receivedB.push(ev.type));

    bus.publish({
      type: "stock.changed",
      storeId: "storeA",
      medicineId: "m1",
      inStock: true,
      quantity: 5,
      occurredAt: new Date().toISOString(),
    });

    unsubA();

    bus.publish({
      type: "stock.refresh",
      storeId: "storeA",
      occurredAt: new Date().toISOString(),
    });

    expect(receivedA).toEqual(["stock.changed"]);
    expect(receivedB).toEqual([]);
    unsubB();
  });

  it("hides quantity on stock.changed when showQuantity is false", () => {
    const ev = {
      type: "stock.changed" as const,
      storeId: "storeA",
      medicineId: "m1",
      inStock: true,
      quantity: 12,
      occurredAt: "2026-12-24T00:00:00.000Z",
    };

    const hidden = formatSseEventPayload(ev, false);
    expect(hidden).toEqual({
      eventName: "stock.changed",
      data: { medicineId: "m1", inStock: true },
    });

    const shown = formatSseEventPayload(ev, true);
    expect(shown).toEqual({
      eventName: "stock.changed",
      data: { medicineId: "m1", inStock: true, quantity: 12 },
    });
  });

  it("formats stock.refresh payload", () => {
    const ev = {
      type: "stock.refresh" as const,
      storeId: "storeA",
      occurredAt: "2026-12-24T00:00:00.000Z",
    };

    expect(formatSseEventPayload(ev, false)).toEqual({
      eventName: "stock.refresh",
      data: { occurredAt: "2026-12-24T00:00:00.000Z" },
    });
  });
});
