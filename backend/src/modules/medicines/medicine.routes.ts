import { Router } from "express";
import { noCache, requireAuth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { MediaVerifier } from "../media/media.service";
import {
  handleListMedicineMovements,
  handleUpdateMedicineStock,
} from "../stock/stock.controller";
import {
  listMovementsQuerySchema,
  stockUpdateBodySchema,
} from "../stock/stock.schemas";
import {
  createCreateMedicineHandler,
  createUpdateMedicineHandler,
  handleListMedicines,
} from "./medicine.controller";
import {
  createMedicineSchema,
  listMedicinesQuerySchema,
  medicineIdParamSchema,
  updateMedicineSchema,
} from "./medicine.schemas";

/**
 * Builds the `/medicines` router (staff can view & update stock; owner manages catalog).
 */
export function createMedicinesRouter(mediaVerifier: MediaVerifier): Router {
  const router = Router();

  router.use(noCache, requireAuth());

  router.get(
    "/",
    validate({ query: listMedicinesQuerySchema }),
    handleListMedicines
  );

  router.post(
    "/",
    requireRole("owner"),
    validate({ body: createMedicineSchema }),
    createCreateMedicineHandler(mediaVerifier)
  );

  router.patch(
    "/:id",
    requireRole("owner"),
    validate({ params: medicineIdParamSchema, body: updateMedicineSchema }),
    createUpdateMedicineHandler(mediaVerifier)
  );

  router.post(
    "/:id/stock",
    validate({ params: medicineIdParamSchema, body: stockUpdateBodySchema }),
    handleUpdateMedicineStock
  );

  router.get(
    "/:id/movements",
    validate({ params: medicineIdParamSchema, query: listMovementsQuerySchema }),
    handleListMedicineMovements
  );

  return router;
}
