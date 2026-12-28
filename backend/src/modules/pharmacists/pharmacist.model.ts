import mongoose, { Document, Schema, Types } from "mongoose";

export interface IPharmacistPhoto {
  publicId: string;
  version: number;
}

export interface IPharmacist extends Document {
  storeId: Types.ObjectId;
  name: string;
  registrationNumber: string;
  photo?: IPharmacistPhoto | null;
  photoConsentAt?: Date | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const pharmacistPhotoSchema = new Schema<IPharmacistPhoto>(
  {
    publicId: { type: String, required: true, trim: true },
    version: { type: Number, required: true },
  },
  { _id: false }
);

const pharmacistSchema = new Schema<IPharmacist>(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    name: { type: String, required: true, trim: true },
    registrationNumber: { type: String, required: true, trim: true },
    photo: { type: pharmacistPhotoSchema, default: null },
    photoConsentAt: { type: Date, default: null },
    active: { type: Boolean, default: true, required: true },
  },
  { timestamps: true }
);

pharmacistSchema.index({ storeId: 1, active: 1 });

export const PharmacistModel = mongoose.model<IPharmacist>(
  "Pharmacist",
  pharmacistSchema
);
