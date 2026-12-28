import { Router } from "express";
import { noCache, requireAuth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import {
  createStaffSchema,
  updateStaffSchema,
  userIdParamSchema,
} from "./auth.schemas";
import {
  handleCreateStaff,
  handleListUsers,
  handleOwnerResetPassword,
  handleUpdateUser,
} from "./users.controller";

export const usersRouter = Router();

usersRouter.use(noCache, requireAuth(), requireRole("owner"));

usersRouter.get("/", handleListUsers);

usersRouter.post("/", validate({ body: createStaffSchema }), handleCreateStaff);

usersRouter.patch(
  "/:id",
  validate({ params: userIdParamSchema, body: updateStaffSchema }),
  handleUpdateUser
);

usersRouter.post(
  "/:id/reset-password",
  validate({ params: userIdParamSchema }),
  handleOwnerResetPassword
);
