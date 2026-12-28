import MongoStore from "connect-mongo";
import { RequestHandler } from "express";
import session from "express-session";
import mongoose from "mongoose";
import { EnvConfig } from "./env";

const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
export const ABSOLUTE_TIMEOUT_MS = 12 * 60 * 60 * 1000; // 12 hours
const SESSION_COLLECTION = "sessions";

type MongoStoreClient = NonNullable<
  Parameters<typeof MongoStore.create>[0]["client"]
>;

/**
 * Configures express-session backed by connect-mongo with strict cookie security.
 */
export function createSessionMiddleware(config: EnvConfig): RequestHandler {
  let store: session.Store | undefined;

  if (mongoose.connection.readyState === 1) {
    store = MongoStore.create({
      client: mongoose.connection.getClient() as unknown as MongoStoreClient,
      collectionName: SESSION_COLLECTION,
      stringify: false,
      ttl: Math.floor(ABSOLUTE_TIMEOUT_MS / 1000),
    });
  } else if (config.NODE_ENV !== "test") {
    store = MongoStore.create({
      mongoUrl: config.MONGODB_URI,
      collectionName: SESSION_COLLECTION,
      stringify: false,
      ttl: Math.floor(ABSOLUTE_TIMEOUT_MS / 1000),
    });
  }

  return session({
    name: "ms.sid",
    secret: config.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    store,
    cookie: {
      httpOnly: true,
      secure: config.NODE_ENV === "production",
      sameSite: config.NODE_ENV === "production" ? "none" : "lax",
      maxAge: IDLE_TIMEOUT_MS,
    },
  });
}

/**
 * Revokes all active sessions belonging to the given userId.
 */
export async function destroyUserSessions(userId: string): Promise<void> {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return;
  }

  await mongoose.connection.db
    .collection(SESSION_COLLECTION)
    .deleteMany({ "session.userId": userId });
}
