import { Router } from "express";
import { noCache, requireAuth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { handleGetStore, handleUpdateStore } from "./store.controller";
import { updateStoreSchema } from "./store.schemas";

export const storeRouter = Router();

storeRouter.use(noCache, requireAuth());

storeRouter.get("/", handleGetStore);

storeRouter.patch(
  "/",
  requireRole("owner"),
  validate({ body: updateStoreSchema }),
  handleUpdateStore
);
