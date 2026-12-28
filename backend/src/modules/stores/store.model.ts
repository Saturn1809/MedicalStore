import mongoose, { Document, Schema } from "mongoose";

export interface ILicence {
  number: string;
  form: string;
  validUntil: Date;
}

export interface IStore extends Document {
  slug: string;
  name: string;
  type: "retail" | "hospital";
  licences: ILicence[];
  licenceHolder: { name: string };
  address: {
    line1: string;
    line2?: string;
    city: string;
    district: string;
    pincode: string;
  };
  phone: string;
  websiteUrl?: string;
  settings: {
    showQuantity: boolean;
  };
  stockVerifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const licenceSchema = new Schema<ILicence>(
  {
    number: { type: String, required: true, trim: true },
    form: { type: String, required: true, trim: true },
    validUntil: { type: Date, required: true },
  },
  { _id: false }
);

const storeSchema = new Schema<IStore>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["retail", "hospital"], default: "retail", required: true },
    licences: { type: [licenceSchema], default: [] },
    licenceHolder: {
      name: { type: String, required: true, trim: true },
    },
    address: {
      line1: { type: String, required: true, trim: true },
      line2: { type: String, trim: true },
      city: { type: String, required: true, trim: true },
      district: { type: String, required: true, trim: true },
      pincode: { type: String, required: true, trim: true },
    },
    phone: { type: String, required: true, trim: true },
    websiteUrl: { type: String, trim: true },
    settings: {
      showQuantity: { type: Boolean, default: false, required: true },
    },
    stockVerifiedAt: { type: Date },
  },
  { timestamps: true }
);

export const StoreModel = mongoose.model<IStore>("Store", storeSchema);
