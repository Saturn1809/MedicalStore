import { Router } from "express";
import { noCache, requireAuth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { MediaVerifier } from "../media/media.service";
import { createPutPharmacistHandler } from "./pharmacist.controller";
import { putPharmacistSchema } from "./pharmacist.schemas";

/**
 * Builds the `/pharmacist` router (owner only).
 */
export function createPharmacistRouter(mediaVerifier: MediaVerifier): Router {
  const router = Router();

  router.use(noCache, requireAuth(), requireRole("owner"));

  router.put(
    "/",
    validate({ body: putPharmacistSchema }),
    createPutPharmacistHandler(mediaVerifier)
  );

  return router;
}
