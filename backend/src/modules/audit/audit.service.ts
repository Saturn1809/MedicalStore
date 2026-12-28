import { Types } from "mongoose";
import { AuditLogModel } from "./auditLog.model";

export interface AuditInput {
  storeId?: string | Types.ObjectId | null;
  userId?: string | Types.ObjectId | null;
  action: string;
  entity: string;
  entityId?: string;
  changes?: Record<string, unknown>;
  ip?: string;
}

/**
 * Appends an immutable audit entry for security-sensitive operations.
 */
export async function recordAudit(input: AuditInput): Promise<void> {
  await AuditLogModel.create({
    storeId: input.storeId ?? null,
    userId: input.userId ?? null,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId,
    changes: input.changes,
    ip: input.ip,
  });
}
