import { connectDb, disconnectDb } from "../config/db";
import { env } from "../config/env";
import { destroyUserSessions } from "../config/session";
import { recordAudit } from "../modules/audit/audit.service";
import { UserModel } from "../modules/auth/user.model";
import { generateTemporaryPassword, hashPassword } from "../utils/password";

/**
 * CLI fallback to reset an owner's (or user's) password and revoke active sessions.
 * Usage: npm run reset-password -- <email>
 */
async function runResetPasswordCli(): Promise<void> {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    throw new Error("Usage: npm run reset-password -- <email>");
  }

  await connectDb(env.MONGODB_URI);

  try {
    const user = await UserModel.findOne({ email });
    if (!user) {
      throw new Error(`No user found with email: ${email}`);
    }

    const temporaryPassword = generateTemporaryPassword();
    user.passwordHash = await hashPassword(temporaryPassword);
    user.mustChangePassword = true;
    await user.save();

    await destroyUserSessions(user._id.toString());

    await recordAudit({
      storeId: user.storeId,
      userId: user._id,
      action: "auth.cli_password_reset",
      entity: "user",
      entityId: user._id.toString(),
    });

    console.log(`Password reset for ${user.email} (${user.role})`);
    console.log(`One-time temporary password: ${temporaryPassword}`);
  } finally {
    await disconnectDb();
  }
}

void runResetPasswordCli().catch((err) => {
  console.error(
    "CLI password reset failed:",
    err instanceof Error ? err.message : err
  );
  process.exit(1);
});
