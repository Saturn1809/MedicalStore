import { connectDb, disconnectDb } from "../config/db";
import { env } from "../config/env";
import { MedicineModel } from "../modules/medicines/medicine.model";
import { StoreModel } from "../modules/stores/store.model";

const BRAND_PREFIXES = [
  "Dolo", "Pantocid", "Augmentin", "Azithral", "Crocin", "Calpol", "Cetzine",
  "Montair", "Shelcal", "Becosules", "Electral", "Allegra", "Ecosprin", "Glycomet",
  "Telma", "Amlokind", "Pan", "Rantac", "Digene", "Gelusil", "Voveran", "Combiflam",
  "Sinarest", "Zyrtec", "Omez", "Rablet", "Neurobion", "Limcee", "Supradyn", "Revital",
  "Glucon", "Betadine", "Soframycin", "Ciplox", "Moxikind", "Taxim", "Clavam",
  "Atorva", "Rosuvas", "Thyronorm", "Eltroxin", "Lantus", "Humalog", "Januvia",
  "Vildapride", "Dapaglyn", "Empaglyn", "Metpure", "Concor", "Aten",
];

const GENERICS = [
  "Paracetamol", "Pantoprazole", "Amoxycillin + Clavulanic Acid", "Azithromycin",
  "Cetirizine", "Montelukast + Levocetirizine", "Calcium + Vitamin D3",
  "Vitamin B-Complex", "Oral Rehydration Salts", "Fexofenadine", "Aspirin",
  "Metformin", "Telmisartan", "Amlodipine", "Ranitidine", "Diclofenac",
  "Ibuprofen + Paracetamol", "Omeprazole", "Rabeprazole", "Ascorbic Acid",
  "Ciprofloxacin", "Cefixime", "Atorvastatin", "Rosuvastatin", "Levothyroxine",
];

const MANUFACTURERS = [
  "Cipla Ltd.", "Sun Pharma", "Micro Labs Ltd.", "Dr. Reddy's Labs", "GSK Pharma",
  "Alembic Pharma", "Torrent Pharma", "Lupin Ltd.", "Alkem Labs", "Zydus Healthcare",
  "Abbott India", "Mankind Pharma", "Intas Pharma", "Glenmark Pharma", "FDC Ltd.",
];

const STRENGTHS = ["5mg", "10mg", "20mg", "40mg", "100mg", "250mg", "500mg", "625mg", "650mg", "1000mg"];
const FORMS = ["Tablet", "Capsule", "Syrup", "Suspension", "Gel", "Cream", "Drop", "Sachet"];
const PACK_SIZES = ["Strip of 10", "Strip of 15", "Strip of 5", "Bottle of 100ml", "Bottle of 200ml", "Tube of 30g", "Box of 1"];

/**
 * Bulk-inserts 2,000 realistic dummy medicines into MongoDB for performance & pagination testing.
 * Usage: npm run seed:medicines
 */
async function seedMedicines(): Promise<void> {
  const targetSlug = process.env.SEED_STORE_SLUG?.trim().toLowerCase() || "kanpur-medical-store";
  const count = Number.parseInt(process.env.SEED_MEDICINE_COUNT || "2000", 10);

  await connectDb(env.MONGODB_URI);

  try {
    let store = await StoreModel.findOne({ slug: targetSlug });
    if (!store) {
      store = await StoreModel.create({
        slug: targetSlug,
        name: "Kanpur Medical Store",
        type: "retail",
        licences: [
          {
            number: "UP-KNP-20-2026-0412",
            form: "Form 20 (Retail)",
            validUntil: new Date("2030-03-31T00:00:00.000Z"),
          },
        ],
        licenceHolder: { name: "Rajesh Kumar Verma" },
        address: {
          line1: "Shop 14, Mall Road, Naveen Market",
          city: "Kanpur",
          district: "Kanpur Nagar",
          pincode: "208001",
        },
        phone: "+91 98765 43210",
        settings: { showQuantity: false },
        stockVerifiedAt: new Date(),
      });
    }

    const docs = Array.from({ length: count }, (_, idx) => {
      const i = idx + 1;
      const prefix = BRAND_PREFIXES[idx % BRAND_PREFIXES.length]!;
      const strength = STRENGTHS[(idx * 3) % STRENGTHS.length]!;
      const generic = GENERICS[(idx * 7) % GENERICS.length]!;
      const manufacturer = MANUFACTURERS[(idx * 5) % MANUFACTURERS.length]!;
      const form = FORMS[(idx * 2) % FORMS.length]!;
      const packSize = PACK_SIZES[(idx * 4) % PACK_SIZES.length]!;
      const brandName = `${prefix} ${strength} #${String(i).padStart(4, "0")}`;
      const sku = `KMS-${String(i).padStart(5, "0")}`;
      const ptcPaise = 2500 + ((idx * 379) % 48000);
      const ptrPaise = Math.floor(ptcPaise * 0.78);
      const quantity = idx % 9 === 0 ? 0 : 5 + ((idx * 13) % 140);

      return {
        updateOne: {
          filter: { storeId: store!._id, sku },
          update: {
            $setOnInsert: {
              storeId: store!._id,
              sku,
              brandName,
              genericName: `${generic} ${strength}`,
              manufacturer,
              strength,
              form,
              packSize,
              searchName: brandName.toLowerCase(),
              searchGeneric: `${generic} ${strength}`.toLowerCase(),
              quantity,
              ptrPaise,
              ptcPaise,
              image: null,
              active: true,
            },
          },
          upsert: true,
        },
      };
    });

    const result = await MedicineModel.bulkWrite(docs, { ordered: false });
    console.log(
      `Seeded medicines for ${targetSlug}: inserted=${result.upsertedCount}, matched=${result.matchedCount}`
    );
  } finally {
    await disconnectDb();
  }
}

void seedMedicines().catch((err) => {
  console.error("Medicine seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
