import mongoose, { Document, Schema, Types } from "mongoose";

export type StockMovementType = "set" | "adjust" | "import";

export interface IStockMovement extends Document {
  storeId: Types.ObjectId;
  medicineId: Types.ObjectId;
  type: StockMovementType;
  before: number;
  after: number;
  delta: number;
  reason?: string;
  userId: Types.ObjectId;
  importId?: Types.ObjectId;
  idempotencyKey?: string;
  createdAt: Date;
}

const stockMovementSchema = new Schema<IStockMovement>(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    medicineId: {
      type: Schema.Types.ObjectId,
      ref: "Medicine",
      required: true,
    },
    type: {
      type: String,
      enum: ["set", "adjust", "import"],
      required: true,
    },
    before: { type: Number, required: true, min: 0 },
    after: { type: Number, required: true, min: 0 },
    delta: { type: Number, required: true },
    reason: { type: String, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    importId: { type: Schema.Types.ObjectId, ref: "Import" },
    idempotencyKey: { type: String, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

stockMovementSchema.index({ storeId: 1, medicineId: 1, createdAt: -1 });
stockMovementSchema.index(
  { storeId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: "string" } },
  }
);

export const StockMovementModel = mongoose.model<IStockMovement>(
  "StockMovement",
  stockMovementSchema
);
