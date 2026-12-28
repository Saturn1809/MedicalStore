export type CategoryId =
  | "all"
  | "personal-care"
  | "diabetic-care"
  | "supplement"
  | "devices"
  | "baby-care"
  | "hair-care";

export interface CatalogCategory {
  id: Exclude<CategoryId, "all">;
  name: string;
  itemCount: number;
  accent: string;
  labelColor: string;
  shape: "bottle" | "jar" | "device" | "lotion" | "oil";
  imageUrl?: string;
}

export interface CatalogProduct {
  id: string;
  sku: string;
  title: string;
  genericName: string;
  manufacturer: string;
  category: Exclude<CategoryId, "all">;
  packLabel: string;
  price: number;
  originalPrice?: number;
  savingsBadge?: string;
  inStock: boolean;
  stockCount: number;
  rxRequired: boolean;
  rating: number;
  reviewCount: number;
  featuredDeal?: boolean;
  recent?: boolean;
  accent: string;
  bottleStyle: "bottle" | "tube" | "syrup" | "jar" | "box" | "dropper";
  labelCode: string;
  labelShort: string;
  imageUrl?: string;
}

export interface TestimonialItem {
  id: string;
  author: string;
  title: string;
  quote: string;
  rating: number;
  reviewCountLabel: string;
  productLabel: string;
  productAccent: string;
  verified: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

/**
 * Generates a crisp, self-contained studio SVG product illustration data URI
 * so every product and category renders with zero broken images on first run.
 */
export function buildStudioProductSvg(
  style: CatalogProduct["bottleStyle"] | CatalogCategory["shape"],
  accent: string,
  label: string,
  sublabel = ""
): string {
  const safeLabel = label.replace(/[<>&"']/g, "").slice(0, 14);
  const safeSub = sublabel.replace(/[<>&"']/g, "").slice(0, 12);

  let body = "";
  if (style === "tube") {
    body = `
      <rect x="78" y="34" width="44" height="10" rx="2" fill="#E5E7EB"/>
      <path d="M68 44 H132 L120 156 H80 Z" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="2"/>
      <rect x="74" y="64" width="52" height="54" rx="4" fill="${accent}"/>
      <text x="100" y="90" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">${safeLabel}</text>
      <text x="100" y="106" text-anchor="middle" font-family="system-ui,sans-serif" font-size="8" fill="#FFFFFF" opacity="0.9">${safeSub}</text>
      <rect x="86" y="156" width="28" height="16" rx="3" fill="#1F2937"/>
    `;
  } else if (style === "device") {
    body = `
      <rect x="64" y="36" width="72" height="128" rx="18" fill="#1F2937"/>
      <rect x="74" y="54" width="52" height="44" rx="8" fill="${accent}"/>
      <text x="100" y="80" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#0B6B52">98.4</text>
      <circle cx="100" cy="126" r="14" fill="#374151"/>
      <circle cx="100" cy="126" r="7" fill="${accent}"/>
      <rect x="84" y="148" width="32" height="4" rx="2" fill="#4B5563"/>
    `;
  } else if (style === "syrup" || style === "dropper" || style === "oil") {
    body = `
      <rect x="84" y="28" width="32" height="22" rx="4" fill="#1E3A8A"/>
      <rect x="80" y="48" width="40" height="12" rx="3" fill="#E5E7EB"/>
      <rect x="60" y="60" width="80" height="110" rx="18" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="2"/>
      <rect x="60" y="82" width="80" height="62" fill="${accent}" opacity="0.92"/>
      <text x="100" y="110" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">${safeLabel}</text>
      <text x="100" y="128" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" fill="#FFFFFF" opacity="0.9">${safeSub}</text>
    `;
  } else if (style === "jar" || style === "box") {
    body = `
      <rect x="62" y="40" width="76" height="18" rx="6" fill="#1F2937"/>
      <rect x="56" y="56" width="88" height="114" rx="16" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="2"/>
      <rect x="56" y="82" width="88" height="64" fill="${accent}"/>
      <text x="100" y="111" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">${safeLabel}</text>
      <text x="100" y="128" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" fill="#FFFFFF" opacity="0.9">${safeSub}</text>
    `;
  } else {
    body = `
      <rect x="78" y="34" width="44" height="20" rx="5" fill="#E5E7EB" stroke="#D1D5DB"/>
      <rect x="62" y="52" width="76" height="118" rx="14" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="2"/>
      <rect x="62" y="78" width="76" height="64" fill="${accent}"/>
      <rect x="72" y="86" width="22" height="4" rx="2" fill="#FFFFFF" opacity="0.65"/>
      <text x="100" y="109" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">${safeLabel}</text>
      <text x="100" y="126" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" fill="#FFFFFF" opacity="0.9">${safeSub}</text>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" fill="none">
    <ellipse cx="100" cy="176" rx="44" ry="8" fill="#111827" opacity="0.06"/>
    ${body}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SERVICE_LOCATIONS = [
  "Kanpur · 208001",
  "Kanpur · 208002",
  "Kanpur · 208012",
  "Kanpur · 208024",
  "Kanpur · 208027",
];

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  {
    id: "personal-care",
    name: "Personal Care",
    itemCount: 48,
    accent: "#0B6B52",
    labelColor: "#0B6B52",
    shape: "bottle",
    imageUrl: "/images/prod-personal.jpg",
  },
  {
    id: "diabetic-care",
    name: "Diabetic Care",
    itemCount: 24,
    accent: "#1F2937",
    labelColor: "#1F2937",
    shape: "jar",
    imageUrl: "/images/prod-tablets.jpg",
  },
  {
    id: "supplement",
    name: "Supplement",
    itemCount: 62,
    accent: "#D97706",
    labelColor: "#D97706",
    shape: "bottle",
    imageUrl: "/images/prod-supplement.jpg",
  },
  {
    id: "devices",
    name: "Devices",
    itemCount: 19,
    accent: "#D7F5E3",
    labelColor: "#0B6B52",
    shape: "device",
    imageUrl: "/images/prod-device.jpg",
  },
  {
    id: "baby-care",
    name: "Baby Care",
    itemCount: 31,
    accent: "#1D4ED8",
    labelColor: "#1D4ED8",
    shape: "bottle",
    imageUrl: "/images/prod-personal.jpg",
  },
  {
    id: "hair-care",
    name: "Hair Care",
    itemCount: 27,
    accent: "#4B3621",
    labelColor: "#4B3621",
    shape: "oil",
    imageUrl: "/images/prod-supplement.jpg",
  },
];

export const CATALOG_PRODUCTS: CatalogProduct[] = [
  // Today's Best Deals
  {
    id: "deal-1",
    sku: "ALV-500",
    title: "Alvedon Forte® Bottle tablets 500 mg",
    genericName: "Paracetamol 500mg",
    manufacturer: "Micro Labs Ltd.",
    category: "supplement",
    packLabel: "25 pieces",
    price: 130,
    originalPrice: 165,
    inStock: true,
    stockCount: 42,
    rxRequired: false,
    rating: 4.9,
    reviewCount: 184,
    featuredDeal: true,
    accent: "#6D28D9",
    bottleStyle: "jar",
    labelCode: "ALVEDON",
    labelShort: "500 mg",
  },
  {
    id: "deal-2",
    sku: "GLC-STR",
    title: "GlucoLeader Enhance Blue Test Strip",
    genericName: "Blood Glucose Test Strips",
    manufacturer: "HMD Healthcare",
    category: "diabetic-care",
    packLabel: "1 box",
    price: 499,
    originalPrice: 649,
    savingsBadge: "Save ₹150",
    inStock: true,
    stockCount: 18,
    rxRequired: false,
    rating: 4.8,
    reviewCount: 92,
    featuredDeal: true,
    accent: "#0B6B52",
    bottleStyle: "bottle",
    labelCode: "GLUCO",
    labelShort: "50 strips",
  },
  {
    id: "deal-3",
    sku: "FRT-SUP",
    title: "Advanced Fertility Support Supplement",
    genericName: "Multivitamin + CoQ10",
    manufacturer: "NHP Wellness",
    category: "supplement",
    packLabel: "1 bottle",
    price: 840,
    inStock: true,
    stockCount: 14,
    rxRequired: false,
    rating: 4.7,
    reviewCount: 64,
    featuredDeal: true,
    accent: "#15803D",
    bottleStyle: "jar",
    labelCode: "NHP",
    labelShort: "60 caps",
  },
  {
    id: "deal-4",
    sku: "PRN-VIT",
    title: "Prenatal Vitamins & Baby Essentials",
    genericName: "Folic Acid + DHA + Iron",
    manufacturer: "Kindora Health",
    category: "baby-care",
    packLabel: "1 bottle",
    price: 620,
    originalPrice: 720,
    savingsBadge: "Save ₹100",
    inStock: true,
    stockCount: 22,
    rxRequired: false,
    rating: 4.9,
    reviewCount: 138,
    featuredDeal: true,
    accent: "#7C3AED",
    bottleStyle: "bottle",
    labelCode: "PRENATAL",
    labelShort: "DHA + Iron",
  },

  // Recent Products (2 rows x 4 columns)
  {
    id: "rec-1",
    sku: "SUN-50",
    title: "Deconstruct Gel Sunscreen SPF 55+",
    genericName: "Broad Spectrum UV Filter",
    manufacturer: "Deconstruct Derm",
    category: "personal-care",
    packLabel: "50 g tube",
    price: 299,
    originalPrice: 349,
    savingsBadge: "Save ₹50",
    inStock: true,
    stockCount: 36,
    rxRequired: false,
    rating: 4.8,
    reviewCount: 210,
    recent: true,
    accent: "#EAB308",
    bottleStyle: "tube",
    labelCode: "SPF 55+",
    labelShort: "Gel Cream",
  },
  {
    id: "rec-2",
    sku: "CRV-MOI",
    title: "CeraVe Moisturizing Cream Daily",
    genericName: "Ceramides + Hyaluronic Acid",
    manufacturer: "CeraVe Derm",
    category: "personal-care",
    packLabel: "100 g tube",
    price: 495,
    inStock: true,
    stockCount: 19,
    rxRequired: false,
    rating: 4.9,
    reviewCount: 312,
    recent: true,
    accent: "#2563EB",
    bottleStyle: "tube",
    labelCode: "CeraVe",
    labelShort: "Dry Skin",
  },
  {
    id: "rec-3",
    sku: "OMG-1000",
    title: "Omega-3 Fish Oil 1000 mg",
    genericName: "EPA 300mg + DHA 200mg",
    manufacturer: "CardioCare Labs",
    category: "supplement",
    packLabel: "60 softgels",
    price: 540,
    inStock: true,
    stockCount: 28,
    rxRequired: false,
    rating: 4.7,
    reviewCount: 145,
    recent: true,
    accent: "#EA580C",
    bottleStyle: "bottle",
    labelCode: "OMEGA 3",
    labelShort: "1000 mg",
  },
  {
    id: "rec-4",
    sku: "CLN-55",
    title: "Gentle Low pH Barrier Cleanser",
    genericName: "Niacinamide + Glycerin",
    manufacturer: "Innsaei Skin",
    category: "personal-care",
    packLabel: "120 ml tube",
    price: 380,
    inStock: true,
    stockCount: 25,
    rxRequired: false,
    rating: 4.6,
    reviewCount: 77,
    recent: true,
    accent: "#0D9488",
    bottleStyle: "tube",
    labelCode: "LOW pH",
    labelShort: "pH 5.5",
  },
  {
    id: "rec-5",
    sku: "ALT-SYP",
    title: "Alatrol Relief Oral Syrup 100 ml",
    genericName: "Cetirizine 5mg/5ml",
    manufacturer: "Square Pharma",
    category: "baby-care",
    packLabel: "100 ml bottle",
    price: 115,
    originalPrice: 145,
    savingsBadge: "Save ₹30",
    inStock: true,
    stockCount: 16,
    rxRequired: true,
    rating: 4.8,
    reviewCount: 68,
    recent: true,
    accent: "#65A30D",
    bottleStyle: "syrup",
    labelCode: "ALATROL",
    labelShort: "Oral Syrup",
  },
  {
    id: "rec-6",
    sku: "ANT-LIQ",
    title: "ElectroPlus Antiseptic Solution",
    genericName: "Chlorhexidine Gluconate",
    manufacturer: "FDC Healthcare",
    category: "devices",
    packLabel: "250 ml bottle",
    price: 185,
    inStock: true,
    stockCount: 31,
    rxRequired: false,
    rating: 4.8,
    reviewCount: 95,
    recent: true,
    accent: "#0284C7",
    bottleStyle: "syrup",
    labelCode: "ANTISEP",
    labelShort: "250 ml",
  },
  {
    id: "rec-7",
    sku: "LOR-10",
    title: "Loratadine Allergy Relief 10 mg",
    genericName: "Loratadine 10mg",
    manufacturer: "Curist Pharma",
    category: "supplement",
    packLabel: "30 tablets",
    price: 210,
    originalPrice: 260,
    savingsBadge: "Save ₹50",
    inStock: true,
    stockCount: 44,
    rxRequired: true,
    rating: 4.7,
    reviewCount: 121,
    recent: true,
    accent: "#0F766E",
    bottleStyle: "bottle",
    labelCode: "ALLERGY",
    labelShort: "10 mg",
  },
  {
    id: "rec-8",
    sku: "HRC-OIL",
    title: "Botanical Castor Hair Therapy Oil",
    genericName: "Cold-Pressed Castor + Rosemary",
    manufacturer: "NatureCare India",
    category: "hair-care",
    packLabel: "200 ml bottle",
    price: 340,
    inStock: true,
    stockCount: 9,
    rxRequired: false,
    rating: 4.9,
    reviewCount: 162,
    recent: true,
    accent: "#5C4033",
    bottleStyle: "dropper",
    labelCode: "CASTOR",
    labelShort: "200 ml",
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: "t1",
    author: "Neha P.",
    title: "Highly Recommend!",
    quote:
      "The consultation was seamless and the support team was super helpful. My prescription was approved quickly and arrived within two days.",
    rating: 4.8,
    reviewCountLabel: "4.8 (4546)",
    productLabel: "Collagen Type 1",
    productAccent: "#EAB308",
    verified: true,
  },
  {
    id: "t2",
    author: "Rahul D.",
    title: "Fantastic Experience!",
    quote:
      "Fast delivery and top-quality genuine medicines. Packaging was neat, and checking stock online saved me a trip.",
    rating: 4.8,
    reviewCountLabel: "4.8 (4506)",
    productLabel: "Diabetic Care",
    productAccent: "#0B6B52",
    verified: true,
  },
  {
    id: "t3",
    author: "Ananya S.",
    title: "Verified Pharmacist Help",
    quote:
      "I uploaded my father's prescription and the registered pharmacist called within ten minutes to confirm the dosage.",
    rating: 4.9,
    reviewCountLabel: "4.9 (1280)",
    productLabel: "Cardio Essentials",
    productAccent: "#0F766E",
    verified: true,
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-1",
    question: "1. Do I need a prescription to order medicine online?",
    answer:
      "Yes, prescription (Rx) medicines require a valid doctor's prescription verified by our registered pharmacist before dispensing. You can upload it right from the header or during checkout.",
  },
  {
    id: "faq-2",
    question: "2. How do I upload my prescription?",
    answer:
      "Click the 'Upload Prescription' button in the top navigation bar, attach a clear photo or PDF of your valid prescription, add optional pharmacist notes, and submit for quick verification.",
  },
  {
    id: "faq-3",
    question: "3. How often is your pharmacy stock and licence info updated?",
    answer:
      "Our UP FSDA drug licence details, appointed pharmacist registration, and medicine availability are updated regularly and synced from our verified store inventory.",
  },
  {
    id: "faq-4",
    question: "4. Can I verify the pharmacist on duty before ordering?",
    answer:
      "Yes. Visit our Licence page to see our complete drug licence numbers, holder name, premises address, and appointed registered pharmacist details.",
  },
];
