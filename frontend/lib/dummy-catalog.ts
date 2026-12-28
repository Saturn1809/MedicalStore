import { PublicMedicine } from "./types";

const BRAND_PREFIXES = [
  "Dolo", "Pantocid", "Augmentin", "Azithral", "Crocin", "Calpol", "Cetzine",
  "Montair", "Shelcal", "Becosules", "Electral", "Allegra", "Ecosprin", "Glycomet",
  "Telma", "Amlokind", "Pan", "Rantac", "Digene", "Gelusil", "Voveran", "Combiflam",
  "Sinarest", "Zyrtec", "Omez", "Rablet", "Neurobion", "Limcee", "Supradyn", "Revital",
  "Betadine", "Soframycin", "Ciplox", "Moxikind", "Taxim", "Clavam", "Atorva",
  "Rosuvas", "Thyronorm", "Eltroxin", "Lantus", "Humalog", "Januvia", "Vildapride",
  "Dapaglyn", "Empaglyn", "Metpure", "Concor", "Aten", "Nicip",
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

let cachedCatalog: PublicMedicine[] | null = null;

/**
 * Deterministically generates 2,000 realistic pharmacy medicines for pagination,
 * search, and skeleton-loading testing without bloating the JS bundle.
 */
export function getDummyMedicines(count = 2000): PublicMedicine[] {
  if (cachedCatalog && cachedCatalog.length === count) {
    return cachedCatalog;
  }

  const list: PublicMedicine[] = Array.from({ length: count }, (_, idx) => {
    const i = idx + 1;
    const prefix = BRAND_PREFIXES[idx % BRAND_PREFIXES.length]!;
    const strength = STRENGTHS[(idx * 3) % STRENGTHS.length]!;
    const generic = GENERICS[(idx * 7) % GENERICS.length]!;
    const manufacturer = MANUFACTURERS[(idx * 5) % MANUFACTURERS.length]!;
    const form = FORMS[(idx * 2) % FORMS.length]!;
    const packSize = PACK_SIZES[(idx * 4) % PACK_SIZES.length]!;
    const ptcPaise = 2500 + ((idx * 379) % 48000);
    const ptrPaise = Math.floor(ptcPaise * 0.78);

    return {
      id: `dummy-${i}`,
      sku: `KMS-${String(i).padStart(5, "0")}`,
      brandName: `${prefix} ${strength}`,
      genericName: `${generic} ${strength}`,
      manufacturer,
      strength,
      form,
      packSize,
      inStock: idx % 9 !== 0,
      quantity: idx % 9 === 0 ? 0 : 5 + ((idx * 13) % 140),
      ptrPaise,
      ptcPaise,
      image: null,
    };
  });

  cachedCatalog = list;
  return list;
}
