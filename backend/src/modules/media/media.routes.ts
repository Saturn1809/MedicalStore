import { Router } from "express";
import { EnvConfig } from "../../config/env";
import { noCache, requireAuth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { createMediaSignatureHandler } from "./media.controller";
import { mediaSignatureSchema } from "./media.schemas";

/**
 * Builds the `/media` router for Cloudinary signed direct uploads.
 */
export function createMediaRouter(config: EnvConfig): Router {
  const router = Router();

  router.use(noCache, requireAuth(), requireRole("owner"));

  router.post(
    "/signature",
    validate({ body: mediaSignatureSchema }),
    createMediaSignatureHandler(config)
  );

  return router;
}
