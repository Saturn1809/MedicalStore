import mongoose, { Document, Schema, Types } from "mongoose";

export type UserRole = "owner" | "staff";

export interface IUser extends Document {
  storeId: Types.ObjectId;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ["owner", "staff"], required: true },
    active: { type: Boolean, default: true, required: true },
    mustChangePassword: { type: Boolean, default: false, required: true },
  },
  { timestamps: true }
);

userSchema.index({ storeId: 1, _id: 1 });

export const UserModel = mongoose.model<IUser>("User", userSchema);
