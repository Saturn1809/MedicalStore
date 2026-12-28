import mongoose, { Document, Schema, Types } from "mongoose";

export interface IMedicineImage {
  publicId: string;
  version: number;
}

export interface IMedicine extends Document {
  storeId: Types.ObjectId;
  sku: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  strength: string;
  form: string;
  packSize: string;
  searchName: string;
  searchGeneric: string;
  quantity: number;
  ptrPaise?: number | null;
  ptcPaise?: number | null;
  image?: IMedicineImage | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const medicineImageSchema = new Schema<IMedicineImage>(
  {
    publicId: { type: String, required: true, trim: true },
    version: { type: Number, required: true },
  },
  { _id: false }
);

const medicineSchema = new Schema<IMedicine>(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    sku: { type: String, required: true, trim: true },
    brandName: { type: String, required: true, trim: true },
    genericName: { type: String, required: true, trim: true },
    manufacturer: { type: String, required: true, trim: true },
    strength: { type: String, default: "", trim: true },
    form: { type: String, default: "", trim: true },
    packSize: { type: String, default: "", trim: true },
    searchName: { type: String, required: true, lowercase: true, trim: true },
    searchGeneric: { type: String, required: true, lowercase: true, trim: true },
    quantity: { type: Number, required: true, default: 0, min: 0 },
    ptrPaise: { type: Number, min: 0, default: null },
    ptcPaise: { type: Number, min: 0, default: null },
    image: { type: medicineImageSchema, default: null },
    active: { type: Boolean, default: true, required: true },
  },
  { timestamps: true }
);

medicineSchema.index({ storeId: 1, sku: 1 }, { unique: true });
medicineSchema.index({ storeId: 1, active: 1, searchName: 1, _id: 1 });
medicineSchema.index({ storeId: 1, active: 1, searchGeneric: 1, _id: 1 });

export const MedicineModel = mongoose.model<IMedicine>(
  "Medicine",
  medicineSchema
);
