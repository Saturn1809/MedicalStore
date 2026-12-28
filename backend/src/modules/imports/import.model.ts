import mongoose, { Document, Schema, Types } from "mongoose";

export type ImportMode = "partial" | "snapshot";
export type ImportStatus = "preview" | "applying" | "done" | "failed";

export interface IImportCounts {
  total: number;
  create: number;
  update: number;
  unchanged: number;
  invalid: number;
  zeroed: number;
}

export interface IImport extends Document {
  storeId: Types.ObjectId;
  userId: Types.ObjectId;
  fileName: string;
  fileHash: string;
  mode: ImportMode;
  status: ImportStatus;
  counts: IImportCounts;
  createdAt: Date;
  updatedAt: Date;
}

const importCountsSchema = new Schema<IImportCounts>(
  {
    total: { type: Number, required: true, default: 0 },
    create: { type: Number, required: true, default: 0 },
    update: { type: Number, required: true, default: 0 },
    unchanged: { type: Number, required: true, default: 0 },
    invalid: { type: Number, required: true, default: 0 },
    zeroed: { type: Number, required: true, default: 0 },
  },
  { _id: false }
);

const importSchema = new Schema<IImport>(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    fileName: { type: String, required: true, trim: true },
    fileHash: { type: String, required: true, trim: true },
    mode: { type: String, enum: ["partial", "snapshot"], required: true },
    status: {
      type: String,
      enum: ["preview", "applying", "done", "failed"],
      default: "preview",
      required: true,
    },
    counts: { type: importCountsSchema, required: true, default: () => ({}) },
  },
  { timestamps: true }
);

importSchema.index({ storeId: 1, createdAt: -1 });

export const ImportModel = mongoose.model<IImport>("Import", importSchema);
