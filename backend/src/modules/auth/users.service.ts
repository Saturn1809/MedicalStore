import { destroyUserSessions } from "../../config/session";
import { AppError } from "../../utils/AppError";
import { generateTemporaryPassword, hashPassword } from "../../utils/password";
import { recordAudit } from "../audit/audit.service";
import { UserModel, UserRole } from "./user.model";

export interface PublicUserDto {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
}

function toPublicUserDto(doc: {
  _id: { toString(): string };
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
}): PublicUserDto {
  return {
    id: doc._id.toString(),
    email: doc.email,
    name: doc.name,
    role: doc.role,
    active: doc.active,
    mustChangePassword: doc.mustChangePassword,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/**
 * Lists all users scoped to the authenticated owner's store.
 */
export async function listStoreUsers(storeId: string): Promise<PublicUserDto[]> {
  const users = await UserModel.find({ storeId })
    .select("_id email name role active mustChangePassword createdAt updatedAt")
    .sort({ createdAt: 1 })
    .lean();

  return users.map(toPublicUserDto);
}

/**
 * Creates a staff account with a one-time temporary password (owner only).
 */
export async function createStaffUser(
  storeId: string,
  actorUserId: string,
  input: { name: string; email: string },
  ip?: string
): Promise<{ user: PublicUserDto; temporaryPassword: string }> {
  const existing = await UserModel.findOne({ email: input.email }).select("_id").lean();
  if (existing) {
    throw new AppError(409, "EMAIL_IN_USE", "A user with this email already exists");
  }

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  const created = await UserModel.create({
    storeId,
    email: input.email,
    passwordHash,
    name: input.name,
    role: "staff",
    active: true,
    mustChangePassword: true,
  });

  await recordAudit({
    storeId,
    userId: actorUserId,
    action: "user.created",
    entity: "user",
    entityId: created._id.toString(),
    changes: { email: created.email, name: created.name, role: "staff" },
    ip,
  });

  return {
    user: toPublicUserDto(created),
    temporaryPassword,
  };
}

/**
 * Updates a store user's name or active status, revoking sessions on deactivation.
 */
export async function updateStoreUser(
  storeId: string,
  actorUserId: string,
  targetUserId: string,
  updates: { name?: string; active?: boolean },
  ip?: string
): Promise<PublicUserDto> {
  if (targetUserId === actorUserId && updates.active === false) {
    throw new AppError(
      400,
      "CANNOT_DEACTIVATE_SELF",
      "You cannot deactivate your own account"
    );
  }

  const setFields: { name?: string; active?: boolean } = {};
  if (updates.name !== undefined) {
    setFields.name = updates.name;
  }
  if (updates.active !== undefined) {
    setFields.active = updates.active;
  }

  const updated = await UserModel.findOneAndUpdate(
    { _id: targetUserId, storeId },
    { $set: setFields },
    { new: true }
  )
    .select("_id email name role active mustChangePassword createdAt updatedAt")
    .lean();

  if (!updated) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found");
  }

  if (updates.active === false) {
    await destroyUserSessions(targetUserId);
  }

  await recordAudit({
    storeId,
    userId: actorUserId,
    action: updates.active === false ? "user.deactivated" : "user.updated",
    entity: "user",
    entityId: targetUserId,
    changes: setFields,
    ip,
  });

  return toPublicUserDto(updated);
}

/**
 * Resets a store user's password to a fresh one-time temporary password (owner only).
 */
export async function resetStaffPasswordByOwner(
  storeId: string,
  actorUserId: string,
  targetUserId: string,
  ip?: string
): Promise<{ temporaryPassword: string }> {
  const user = await UserModel.findOne({ _id: targetUserId, storeId });
  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found");
  }

  const temporaryPassword = generateTemporaryPassword();
  user.passwordHash = await hashPassword(temporaryPassword);
  user.mustChangePassword = true;
  await user.save();

  await destroyUserSessions(targetUserId);

  await recordAudit({
    storeId,
    userId: actorUserId,
    action: "user.password_reset_by_owner",
    entity: "user",
    entityId: targetUserId,
    ip,
  });

  return { temporaryPassword };
}
