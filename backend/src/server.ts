import http from "node:http";
import { createApp } from "./app";
import { connectDb, disconnectDb } from "./config/db";
import { env } from "./config/env";
import { closeAllSseConnections } from "./realtime/sse";
import { logger } from "./utils/logger";

let server: http.Server | undefined;

async function start(): Promise<void> {
  await connectDb(env.MONGODB_URI);
  logger.info("Connected to MongoDB");

  const app = createApp(env);
  server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "API server listening");
  });
}

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, "Shutting down gracefully");
  closeAllSseConnections();

  if (server) {
    await new Promise<void>((resolve, reject) => {
      server?.close((err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });
  }

  await disconnectDb();
  logger.info("Shutdown complete");
  process.exit(0);
}

process.on("SIGTERM", () => {
  void shutdown("SIGTERM").catch((err) => {
    logger.error({ err }, "Error during SIGTERM shutdown");
    process.exit(1);
  });
});

process.on("SIGINT", () => {
  void shutdown("SIGINT").catch((err) => {
    logger.error({ err }, "Error during SIGINT shutdown");
    process.exit(1);
  });
});

void start().catch((err) => {
  logger.error({ err }, "Failed to start server");
  process.exit(1);
});
