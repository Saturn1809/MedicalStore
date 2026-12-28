import { MongoMemoryReplSet } from "mongodb-memory-server";
import { connectDb, disconnectDb } from "../../src/config/db";

let replSet: MongoMemoryReplSet | undefined;

/**
 * Starts an in-memory MongoDB replica set (required for multi-document transactions).
 */
export async function startTestDb(): Promise<string> {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  const uri = replSet.getUri();
  await connectDb(uri);
  return uri;
}

/**
 * Disconnects Mongoose and stops the in-memory replica set.
 */
export async function stopTestDb(): Promise<void> {
  await disconnectDb();
  if (replSet) {
    await replSet.stop();
    replSet = undefined;
  }
}
