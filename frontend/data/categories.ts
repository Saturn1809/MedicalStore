export interface PharmacyCategory {
  id: string;
  name: string;
  itemCount: number;
  bg: string;
  titleColor: string;
  searchQuery: string;
  image: string;
}

/**
 * Pharmacy categories sharing the same minimal pastel showcase card system:
 * top-left title, full-bleed seamless pastel studio photo, and direct
 * auto-search link to `/medicines?q=<searchQuery>`.
 */
export const PHARMACY_CATEGORIES: PharmacyCategory[] = [
  {
    id: "personal-care",
    name: "Personal Skin Care",
    itemCount: 148,
    bg: "#B4E8D9",
    titleColor: "#144D3D",
    searchQuery: "Pantocid",
    image: "/images/card-personal.jpg",
  },
  {
    id: "diabetic-care",
    name: "Diabetic Care",
    itemCount: 92,
    bg: "#CAD4FA",
    titleColor: "#25346B",
    searchQuery: "Glycomet",
    image: "/images/card-diabetic.jpg",
  },
  {
    id: "supplements",
    name: "Daily Multivitamins",
    itemCount: 164,
    bg: "#FBC2BE",
    titleColor: "#6D2520",
    searchQuery: "Supradyn",
    image: "/images/card-supplement.jpg",
  },
  {
    id: "devices",
    name: "Medical Devices",
    itemCount: 74,
    bg: "#E4E89E",
    titleColor: "#3E4314",
    searchQuery: "Azithral",
    image: "/images/card-devices.jpg",
  },
  {
    id: "baby-care",
    name: "Baby & Infant Care",
    itemCount: 112,
    bg: "#E7C3DC",
    titleColor: "#5A2449",
    searchQuery: "Calpol",
    image: "/images/card-baby.jpg",
  },
  {
    id: "hair-care",
    name: "Hair & Scalp Care",
    itemCount: 86,
    bg: "#F4DFDC",
    titleColor: "#5C2F2B",
    searchQuery: "Becosules",
    image: "/images/card-hair.jpg",
  },
  {
    id: "cardiac-care",
    name: "Cardiac & BP Care",
    itemCount: 128,
    bg: "#CAD4FA",
    titleColor: "#25346B",
    searchQuery: "Telma",
    image: "/images/card-diabetic.jpg",
  },
  {
    id: "pain-relief",
    name: "Fever & Pain Relief",
    itemCount: 136,
    bg: "#FBC2BE",
    titleColor: "#6D2520",
    searchQuery: "Dolo",
    image: "/images/card-supplement.jpg",
  },
  {
    id: "respiratory",
    name: "Cold, Cough & Allergy",
    itemCount: 119,
    bg: "#B4E8D9",
    titleColor: "#144D3D",
    searchQuery: "Cetzine",
    image: "/images/card-personal.jpg",
  },
  {
    id: "digestive",
    name: "Digestive & Acidity",
    itemCount: 105,
    bg: "#E4E89E",
    titleColor: "#3E4314",
    searchQuery: "Digene",
    image: "/images/card-devices.jpg",
  },
  {
    id: "ortho-bone",
    name: "Bone & Joint Care",
    itemCount: 83,
    bg: "#E7C3DC",
    titleColor: "#5A2449",
    searchQuery: "Shelcal",
    image: "/images/card-baby.jpg",
  },
  {
    id: "eye-ear-care",
    name: "Eye & Ear Care",
    itemCount: 64,
    bg: "#F4DFDC",
    titleColor: "#5C2F2B",
    searchQuery: "Ciplox",
    image: "/images/card-hair.jpg",
  },
  {
    id: "dental-oral",
    name: "Oral & Dental Care",
    itemCount: 71,
    bg: "#B4E8D9",
    titleColor: "#144D3D",
    searchQuery: "Betadine",
    image: "/images/card-personal.jpg",
  },
  {
    id: "neuro-sleep",
    name: "Nerve & Sleep Support",
    itemCount: 58,
    bg: "#CAD4FA",
    titleColor: "#25346B",
    searchQuery: "Neurobion",
    image: "/images/card-diabetic.jpg",
  },
  {
    id: "first-aid",
    name: "First Aid & Wound Care",
    itemCount: 94,
    bg: "#FBC2BE",
    titleColor: "#6D2520",
    searchQuery: "Soframycin",
    image: "/images/card-supplement.jpg",
  },
  {
    id: "immunity",
    name: "Immunity & Recovery",
    itemCount: 89,
    bg: "#E4E89E",
    titleColor: "#3E4314",
    searchQuery: "Limcee",
    image: "/images/card-devices.jpg",
  },
  {
    id: "summer-hydration",
    name: "Summer & Hydration",
    itemCount: 67,
    bg: "#E7C3DC",
    titleColor: "#5A2449",
    searchQuery: "Electral",
    image: "/images/card-baby.jpg",
  },
  {
    id: "herbal-ayurveda",
    name: "Ayurvedic & Herbal",
    itemCount: 98,
    bg: "#F4DFDC",
    titleColor: "#5C2F2B",
    searchQuery: "Revital",
    image: "/images/card-hair.jpg",
  },
];
