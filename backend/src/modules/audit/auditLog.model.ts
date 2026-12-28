import mongoose, { Document, Schema, Types } from "mongoose";

export interface IAuditLog extends Document {
  storeId: Types.ObjectId | null;
  userId: Types.ObjectId | null;
  action: string;
  entity: string;
  entityId?: string;
  changes?: Record<string, unknown>;
  ip?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", default: null },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    action: { type: String, required: true, trim: true },
    entity: { type: String, required: true, trim: true },
    entityId: { type: String, trim: true },
    changes: { type: Schema.Types.Mixed },
    ip: { type: String, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ storeId: 1, createdAt: -1 });

export const AuditLogModel = mongoose.model<IAuditLog>("AuditLog", auditLogSchema);
