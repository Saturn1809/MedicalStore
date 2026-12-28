import { connectDb, disconnectDb } from "../config/db";
import { env } from "../config/env";
import { UserModel } from "../modules/auth/user.model";
import { StoreModel } from "../modules/stores/store.model";
import { generateTemporaryPassword, hashPassword } from "../utils/password";

/**
 * Seeds the initial retail store and owner account if none exist yet.
 */
async function runSeed(): Promise<void> {
  const storeSlug = process.env.SEED_STORE_SLUG?.trim().toLowerCase() || "medicare-lucknow";
  const storeName = process.env.SEED_STORE_NAME?.trim() || "MediCare Pharmacy";
  const ownerEmail = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase();
  const ownerName = process.env.SEED_OWNER_NAME?.trim() || "Store Owner";

  if (!ownerEmail) {
    throw new Error("SEED_OWNER_EMAIL environment variable is required");
  }

  await connectDb(env.MONGODB_URI);

  try {
    let store = await StoreModel.findOne({ slug: storeSlug });
    if (!store) {
      store = await StoreModel.create({
        slug: storeSlug,
        name: storeName,
        type: "retail",
        licences: [],
        licenceHolder: { name: ownerName },
        address: {
          line1: "123 Main Market",
          city: "Lucknow",
          district: "Lucknow",
          pincode: "226001",
        },
        phone: "+91-0000000000",
        settings: { showQuantity: false },
      });
      console.log(`Created store: ${store.slug} (${store._id.toString()})`);
    } else {
      console.log(`Using existing store: ${store.slug} (${store._id.toString()})`);
    }

    const existingOwner = await UserModel.findOne({ email: ownerEmail });
    if (existingOwner) {
      console.log(`Owner already exists: ${existingOwner.email}`);
      return;
    }

    const initialPassword =
      process.env.SEED_OWNER_PASSWORD || generateTemporaryPassword();
    const passwordHash = await hashPassword(initialPassword);

    await UserModel.create({
      storeId: store._id,
      email: ownerEmail,
      passwordHash,
      name: ownerName,
      role: "owner",
      active: true,
      mustChangePassword: !process.env.SEED_OWNER_PASSWORD,
    });

    console.log(`Created owner user: ${ownerEmail}`);
    if (!process.env.SEED_OWNER_PASSWORD) {
      console.log(`One-time temporary password: ${initialPassword}`);
    }
  } finally {
    await disconnectDb();
  }
}

void runSeed().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
