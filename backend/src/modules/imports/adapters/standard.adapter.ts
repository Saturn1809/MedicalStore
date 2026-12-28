import { rupeesToPaise } from "../../../utils/money";
import { safeText } from "../../../utils/validation";
import { IImportRowData } from "../importRow.model";

export interface MappedRowResult {
  data: IImportRowData | null;
  errors: string[];
}

const COLUMN_ALIASES: Record<keyof IImportRowData, string[]> = {
  sku: ["sku", "itemcode", "item_code", "code", "productcode"],
  brandName: ["brandname", "brand_name", "brand", "name", "itemname"],
  genericName: ["genericname", "generic_name", "generic", "salt", "composition"],
  manufacturer: ["manufacturer", "mfg", "company", "maker"],
  strength: ["strength", "dose", "potency"],
  form: ["form", "dosageform", "dosage_form", "type"],
  packSize: ["packsize", "pack_size", "pack", "packing"],
  quantity: ["quantity", "qty", "stock", "packs"],
  ptrPaise: ["ptr", "ptr_rs", "ptrrupees", "ptrpaise"],
  ptcPaise: ["ptc", "ptc_rs", "ptcrupees", "mrp", "ptcpaise"],
};

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function getString(
  raw: Record<string, string>,
  aliases: string[]
): string | undefined {
  for (const alias of aliases) {
    const val = raw[alias];
    if (val !== undefined) {
      return val.trim();
    }
  }
  return undefined;
}

const skuSchema = safeText(64);
const requiredTextSchema = safeText(120);
const optionalTextSchema = safeText(60, 0);

/**
 * Neutralizes spreadsheet formula injection characters when exporting CSV/XLSX cells.
 */
export function sanitizeSpreadsheetCell(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

/**
 * Normalizes raw header keys into a canonical lookup map.
 */
export function normalizeRawRow(
  record: Record<string, unknown>
): Record<string, string> {
  const normalized: Record<string, string> = {};
  for (const [key, value] of Object.entries(record)) {
    const cleanKey = normalizeHeader(key);
    normalized[cleanKey] =
      value === null || value === undefined ? "" : String(value).trim();
  }
  return normalized;
}

/**
 * Standard fresh column-mapping adapter for UP FSDA pharmacy stock imports.
 * To support a new billing software export format, add another adapter file here.
 */
export function mapStandardImportRow(
  rawRecord: Record<string, unknown>
): MappedRowResult {
  const row = normalizeRawRow(rawRecord);
  const errors: string[] = [];

  const skuRaw = getString(row, COLUMN_ALIASES.sku) ?? "";
  const brandRaw = getString(row, COLUMN_ALIASES.brandName) ?? "";
  const genericRaw = getString(row, COLUMN_ALIASES.genericName) ?? "";
  const manufacturerRaw = getString(row, COLUMN_ALIASES.manufacturer) ?? "";
  const strengthRaw = getString(row, COLUMN_ALIASES.strength) ?? "";
  const formRaw = getString(row, COLUMN_ALIASES.form) ?? "";
  const packSizeRaw = getString(row, COLUMN_ALIASES.packSize) ?? "";
  const qtyRaw = getString(row, COLUMN_ALIASES.quantity) ?? "";
  const ptrRaw = getString(row, COLUMN_ALIASES.ptrPaise) ?? "";
  const ptcRaw = getString(row, COLUMN_ALIASES.ptcPaise) ?? "";

  const skuRes = skuSchema.safeParse(skuRaw);
  if (!skuRes.success) errors.push("sku is required (max 64 chars, no HTML)");

  const brandRes = requiredTextSchema.safeParse(brandRaw);
  if (!brandRes.success) {
    errors.push("brandName is required (max 120 chars, no HTML)");
  }

  const genericRes = requiredTextSchema.safeParse(genericRaw);
  if (!genericRes.success) {
    errors.push("genericName is required (max 120 chars, no HTML)");
  }

  const mfgRes = requiredTextSchema.safeParse(manufacturerRaw);
  if (!mfgRes.success) {
    errors.push("manufacturer is required (max 120 chars, no HTML)");
  }

  const strengthRes = optionalTextSchema.safeParse(strengthRaw);
  if (!strengthRes.success) errors.push("strength is invalid (max 60 chars, no HTML)");

  const formRes = optionalTextSchema.safeParse(formRaw);
  if (!formRes.success) errors.push("form is invalid (max 60 chars, no HTML)");

  const packRes = optionalTextSchema.safeParse(packSizeRaw);
  if (!packRes.success) errors.push("packSize is invalid (max 60 chars, no HTML)");

  let quantity = 0;
  if (!/^\d+$/.test(qtyRaw)) {
    errors.push("quantity must be a non-negative integer");
  } else {
    quantity = Number.parseInt(qtyRaw, 10);
    if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 1_000_000) {
      errors.push("quantity must be between 0 and 1000000");
    }
  }

  let ptrPaise: number | null = null;
  if (ptrRaw !== "") {
    try {
      ptrPaise = rupeesToPaise(ptrRaw);
    } catch {
      errors.push("ptr must be a non-negative amount with at most 2 decimals");
    }
  }

  let ptcPaise: number | null = null;
  if (ptcRaw !== "") {
    try {
      ptcPaise = rupeesToPaise(ptcRaw);
    } catch {
      errors.push("ptc must be a non-negative amount with at most 2 decimals");
    }
  }

  if (errors.length > 0) {
    return { data: null, errors };
  }

  return {
    data: {
      sku: skuRes.data!,
      brandName: brandRes.data!,
      genericName: genericRes.data!,
      manufacturer: mfgRes.data!,
      strength: strengthRes.data ?? "",
      form: formRes.data ?? "",
      packSize: packRes.data ?? "",
      quantity,
      ptrPaise,
      ptcPaise,
    },
    errors: [],
  };
}
