import { Router } from "express";
import { EnvConfig } from "../../config/env";
import { validate } from "../../middleware/validate";
import {
  createGetPublicMedicinesHandler,
  createGetPublicStoreHandler,
  handlePublicStoreStream,
} from "./public.controller";
import {
  publicMedicinesQuerySchema,
  storeSlugParamSchema,
} from "./public.schemas";

/**
 * Builds the `/public` router (no login required).
 */
export function createPublicRouter(config: EnvConfig): Router {
  const router = Router();

  router.get(
    "/stores/:slug",
    validate({ params: storeSlugParamSchema }),
    createGetPublicStoreHandler(config.CLOUDINARY_CLOUD_NAME)
  );

  router.get(
    "/stores/:slug/medicines",
    validate({ params: storeSlugParamSchema, query: publicMedicinesQuerySchema }),
    createGetPublicMedicinesHandler(config.CLOUDINARY_CLOUD_NAME)
  );

  router.get(
    "/stores/:slug/stream",
    validate({ params: storeSlugParamSchema }),
    handlePublicStoreStream
  );

  return router;
}
