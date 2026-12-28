import { EventEmitter } from "node:events";

export interface StockChangedEvent {
  type: "stock.changed";
  storeId: string;
  medicineId: string;
  inStock: boolean;
  quantity: number;
  occurredAt: string;
}

export interface StockRefreshEvent {
  type: "stock.refresh";
  storeId: string;
  occurredAt: string;
}

export type RealtimeEvent = StockChangedEvent | StockRefreshEvent;

export type RealtimeEventListener = (event: RealtimeEvent) => void;

export interface EventBus {
  publish(event: RealtimeEvent): void;
  subscribe(storeId: string, listener: RealtimeEventListener): () => void;
}

/**
 * In-memory EventBus implementation for single-instance deployment.
 * Replace with MongoDB Change Streams or Redis pub/sub when scaling horizontally.
 */
export function createInMemoryEventBus(): EventBus {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(0);

  return {
    publish(event: RealtimeEvent): void {
      emitter.emit(`store:${event.storeId}`, event);
    },
    subscribe(storeId: string, listener: RealtimeEventListener): () => void {
      const channel = `store:${storeId}`;
      emitter.on(channel, listener);
      return () => {
        emitter.off(channel, listener);
      };
    },
  };
}

export const eventBus: EventBus = createInMemoryEventBus();
