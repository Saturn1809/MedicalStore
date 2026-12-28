import mongoose, { Schema, Types } from "mongoose";

export interface IImportRowData {
  sku: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  strength: string;
  form: string;
  packSize: string;
  quantity: number;
  ptrPaise: number | null;
  ptcPaise: number | null;
}

export interface IImportRow {
  _id: Types.ObjectId;
  importId: Types.ObjectId;
  storeId: Types.ObjectId;
  rowNumber: number;
  data: IImportRowData | null;
  errors: string[];
  applied: boolean;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const importRowDataSchema = new Schema<IImportRowData>(
  {
    sku: { type: String, required: true, trim: true },
    brandName: { type: String, required: true, trim: true },
    genericName: { type: String, required: true, trim: true },
    manufacturer: { type: String, required: true, trim: true },
    strength: { type: String, default: "", trim: true },
    form: { type: String, default: "", trim: true },
    packSize: { type: String, default: "", trim: true },
    quantity: { type: Number, required: true, min: 0 },
    ptrPaise: { type: Number, min: 0, default: null },
    ptcPaise: { type: Number, min: 0, default: null },
  },
  { _id: false }
);

const importRowSchema = new Schema<IImportRow>(
  {
    importId: { type: Schema.Types.ObjectId, ref: "Import", required: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    rowNumber: { type: Number, required: true, min: 1 },
    data: { type: importRowDataSchema, default: null },
    errors: { type: [String], default: [] },
    applied: { type: Boolean, default: false, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true, suppressReservedKeysWarning: true }
);

importRowSchema.index({ importId: 1, rowNumber: 1 }, { unique: true });
importRowSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const ImportRowModel = mongoose.model<IImportRow>(
  "ImportRow",
  importRowSchema
);
