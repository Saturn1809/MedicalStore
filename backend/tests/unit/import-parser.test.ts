import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import {
  mapStandardImportRow,
  sanitizeSpreadsheetCell,
} from "../../src/modules/imports/adapters/standard.adapter";
import { parseAndConsolidateImportFile } from "../../src/modules/imports/import.parser";

describe("import adapter & parser unit tests", () => {
  it("maps standard column aliases and converts rupees to integer paise", () => {
    const res = mapStandardImportRow({
      "Item Code": "DOLO-650",
      "Brand Name": "Dolo 650",
      "Generic Name": "Paracetamol",
      Company: "Micro Labs",
      Strength: "650mg",
      Form: "Tablet",
      "Pack Size": "15s",
      Qty: "25",
      PTR: "24.50",
      MRP: "30.91",
    });

    expect(res.errors).toEqual([]);
    expect(res.data).toEqual({
      sku: "DOLO-650",
      brandName: "Dolo 650",
      genericName: "Paracetamol",
      manufacturer: "Micro Labs",
      strength: "650mg",
      form: "Tablet",
      packSize: "15s",
      quantity: 25,
      ptrPaise: 2450,
      ptcPaise: 3091,
    });
  });

  it("neutralizes spreadsheet formula injection prefixes", () => {
    expect(sanitizeSpreadsheetCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(sanitizeSpreadsheetCell("+1+1")).toBe("'+1+1");
    expect(sanitizeSpreadsheetCell("-5")).toBe("'-5");
    expect(sanitizeSpreadsheetCell("@cmd")).toBe("'@cmd");
    expect(sanitizeSpreadsheetCell("Dolo 650")).toBe("Dolo 650");
  });

  it("sums duplicate SKUs within the same CSV batch and captures invalid rows", async () => {
    const csv = [
      "sku,brandName,genericName,manufacturer,quantity,ptr,ptc",
      "DOLO-650,Dolo 650,Paracetamol,Micro Labs,10,24.50,30.91",
      "DOLO-650,Dolo 650,Paracetamol,Micro Labs,15,24.50,30.91",
      "BAD-ROW,<b>XSS</b>,Salt,Maker,-5,10,20",
    ].join("\n");

    const rows = await parseAndConsolidateImportFile(
      "stock.csv",
      Buffer.from(csv, "utf8")
    );

    expect(rows).toHaveLength(2);
    expect(rows[0]?.data?.sku).toBe("DOLO-650");
    expect(rows[0]?.data?.quantity).toBe(25);
    expect(rows[1]?.errors.length).toBeGreaterThan(0);
  });

  it("parses valid XLSX workbooks from memory buffer", async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Stock");
    ws.addRow(["sku", "brandName", "genericName", "manufacturer", "quantity"]);
    ws.addRow(["PAN-40", "Pantocid 40", "Pantoprazole", "Sun Pharma", 40]);
    const buf = Buffer.from(await wb.xlsx.writeBuffer());

    const rows = await parseAndConsolidateImportFile("stock.xlsx", buf);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.data).toMatchObject({
      sku: "PAN-40",
      brandName: "Pantocid 40",
      quantity: 40,
    });
  });

  it("rejects unsupported extensions, macro workbooks, and binary CSV payloads", async () => {
    await expect(
      parseAndConsolidateImportFile("stock.xlsm", Buffer.from("abc"))
    ).rejects.toThrow("Only .csv and .xlsx files are supported");

    const fakeMacroZip = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      Buffer.from("xl/vbaProject.bin"),
    ]);
    await expect(
      parseAndConsolidateImportFile("stock.xlsx", fakeMacroZip)
    ).rejects.toThrow("Macro-enabled spreadsheets are not allowed");

    await expect(
      parseAndConsolidateImportFile("bad.csv", Buffer.from([0x41, 0x00, 0x42]))
    ).rejects.toThrow("binary content");
  });
});
