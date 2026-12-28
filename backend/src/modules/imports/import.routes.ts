import { Router } from "express";
import multer from "multer";
import { noCache, requireAuth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import {
  handleCommitImport,
  handleCreateImport,
  handleGetImport,
} from "./import.controller";
import { MAX_IMPORT_BYTES } from "./import.parser";
import {
  commitImportBodySchema,
  createImportBodySchema,
  importIdParamSchema,
} from "./import.schemas";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMPORT_BYTES,
    files: 1,
    fields: 5,
  },
});

export const importsRouter = Router();

importsRouter.use(noCache, requireAuth(), requireRole("owner"));

importsRouter.post(
  "/",
  upload.single("file"),
  validate({ body: createImportBodySchema }),
  handleCreateImport
);

importsRouter.get(
  "/:id",
  validate({ params: importIdParamSchema }),
  handleGetImport
);

importsRouter.post(
  "/:id/commit",
  validate({ params: importIdParamSchema, body: commitImportBodySchema }),
  handleCommitImport
);
