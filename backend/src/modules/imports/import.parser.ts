import path from "node:path";
import { parse as parseCsv } from "csv-parse/sync";
import ExcelJS from "exceljs";
import { AppError } from "../../utils/AppError";
import { IImportRowData } from "./importRow.model";
import { mapStandardImportRow } from "./adapters/standard.adapter";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMPORT_ROWS = 20_000;
export const MAX_IMPORT_COLUMNS = 30;
const ALLOWED_EXTENSIONS = new Set([".csv", ".xlsx"]);
const ZIP_MAGIC_HEADER = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

export interface ParsedImportRow {
  rowNumber: number;
  data: IImportRowData | null;
  errors: string[];
}

function validateFileBasics(fileName: string, buffer: Buffer): ".csv" | ".xlsx" {
  const ext = path.extname(fileName).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new AppError(
      400,
      "UNSUPPORTED_FILE_TYPE",
      "Only .csv and .xlsx files are supported"
    );
  }

  if (buffer.length === 0) {
    throw new AppError(400, "EMPTY_FILE", "Uploaded file is empty");
  }

  if (buffer.length > MAX_IMPORT_BYTES) {
    throw new AppError(413, "FILE_TOO_LARGE", "Import file must be at most 5 MB");
  }

  if (ext === ".xlsx") {
    if (buffer.length < 4 || !buffer.subarray(0, 4).equals(ZIP_MAGIC_HEADER)) {
      throw new AppError(
        400,
        "INVALID_FILE_CONTENT",
        "Uploaded .xlsx file has an invalid file header"
      );
    }

    // Reject macro-enabled workbooks containing VBA project artifacts
    if (buffer.includes(Buffer.from("vbaProject.bin"))) {
      throw new AppError(
        400,
        "MACROS_NOT_ALLOWED",
        "Macro-enabled spreadsheets are not allowed"
      );
    }
  } else {
    // Reject obvious binary payloads masquerading as CSV
    if (buffer.includes(0x00)) {
      throw new AppError(
        400,
        "INVALID_FILE_CONTENT",
        "Uploaded .csv file contains binary content"
      );
    }
  }

  return ext as ".csv" | ".xlsx";
}

function extractRawCsvRows(buffer: Buffer): Array<Record<string, unknown>> {
  let rows: Array<Record<string, unknown>>;
  try {
    rows = parseCsv(buffer.toString("utf8"), {
      columns: (headers: string[]) => {
        if (headers.length > MAX_IMPORT_COLUMNS) {
          throw new AppError(
            400,
            "TOO_MANY_COLUMNS",
            `Import file cannot exceed ${MAX_IMPORT_COLUMNS} columns`
          );
        }
        return headers;
      },
      skip_empty_lines: true,
      trim: true,
      bom: true,
      to_line: MAX_IMPORT_ROWS + 2,
    }) as Array<Record<string, unknown>>;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(400, "INVALID_CSV", "Could not parse CSV file");
  }

  if (rows.length > MAX_IMPORT_ROWS) {
    throw new AppError(
      400,
      "TOO_MANY_ROWS",
      `Import file cannot exceed ${MAX_IMPORT_ROWS} rows`
    );
  }

  return rows;
}

function extractCellValue(value: ExcelJS.CellValue): unknown {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") return value.text;
    if ("result" in value) return value.result ?? "";
    if (value instanceof Date) return value.toISOString();
    return "";
  }
  return value;
}

async function extractRawXlsxRows(
  buffer: Buffer
): Promise<Array<Record<string, unknown>>> {
  const workbook = new ExcelJS.Workbook();
  try {
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer;
    await workbook.xlsx.load(arrayBuffer);
  } catch {
    throw new AppError(400, "INVALID_XLSX", "Could not parse XLSX file");
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new AppError(400, "EMPTY_FILE", "Workbook has no sheets");
  }

  if (sheet.columnCount > MAX_IMPORT_COLUMNS) {
    throw new AppError(
      400,
      "TOO_MANY_COLUMNS",
      `Import file cannot exceed ${MAX_IMPORT_COLUMNS} columns`
    );
  }

  const headerRow = sheet.getRow(1);
  const headers: string[] = [];
  for (let col = 1; col <= sheet.columnCount; col += 1) {
    headers.push(String(extractCellValue(headerRow.getCell(col).value)).trim());
  }

  const rows: Array<Record<string, unknown>> = [];
  for (let rowIdx = 2; rowIdx <= sheet.rowCount; rowIdx += 1) {
    const row = sheet.getRow(rowIdx);
    const record: Record<string, unknown> = {};
    let hasValue = false;

    for (let col = 1; col <= headers.length; col += 1) {
      const key = headers[col - 1] ?? "";
      if (!key) continue;
      const cellVal = extractCellValue(row.getCell(col).value);
      if (String(cellVal).trim() !== "") {
        hasValue = true;
      }
      record[key] = cellVal;
    }

    if (hasValue) {
      rows.push(record);
      if (rows.length > MAX_IMPORT_ROWS) {
        throw new AppError(
          400,
          "TOO_MANY_ROWS",
          `Import file cannot exceed ${MAX_IMPORT_ROWS} rows`
        );
      }
    }
  }

  return rows;
}

/**
 * Parses, validates, and merges duplicate SKUs (summing batch quantities) from a CSV or XLSX buffer.
 */
export async function parseAndConsolidateImportFile(
  fileName: string,
  buffer: Buffer
): Promise<ParsedImportRow[]> {
  const ext = validateFileBasics(fileName, buffer);
  const rawRows =
    ext === ".csv"
      ? extractRawCsvRows(buffer)
      : await extractRawXlsxRows(buffer);

  if (rawRows.length === 0) {
    throw new AppError(400, "EMPTY_FILE", "Import file contains no data rows");
  }

  const mergedBySku = new Map<string, ParsedImportRow>();
  const invalidRows: ParsedImportRow[] = [];

  for (let idx = 0; idx < rawRows.length; idx += 1) {
    const rowNumber = idx + 2; // 1-based header row + 1
    const mapped = mapStandardImportRow(rawRows[idx]!);

    if (!mapped.data || mapped.errors.length > 0) {
      invalidRows.push({
        rowNumber,
        data: null,
        errors: mapped.errors,
      });
      continue;
    }

    const skuKey = mapped.data.sku;
    const existing = mergedBySku.get(skuKey);
    if (existing && existing.data) {
      const summedQty = existing.data.quantity + mapped.data.quantity;
      if (summedQty > 1_000_000) {
        invalidRows.push({
          rowNumber,
          data: null,
          errors: ["Combined SKU quantity exceeds maximum allowed (1000000)"],
        });
      } else {
        existing.data.quantity = summedQty;
      }
    } else {
      mergedBySku.set(skuKey, {
        rowNumber,
        data: { ...mapped.data },
        errors: [],
      });
    }
  }

  return [...mergedBySku.values(), ...invalidRows].sort(
    (a, b) => a.rowNumber - b.rowNumber
  );
}
