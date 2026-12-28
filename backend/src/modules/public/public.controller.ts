import { Request, Response } from "express";
import { attachStoreSseStream } from "../../realtime/sse";
import { AppError } from "../../utils/AppError";
import { sendSuccess } from "../../utils/response";
import { StoreModel } from "../stores/store.model";
import { PublicMedicinesQuery } from "./public.schemas";
import {
  getPublicStoreDisclosure,
  searchPublicStoreMedicines,
} from "./public.service";

/**
 * Creates the `GET /public/stores/:slug` handler with short public cache headers.
 */
export function createGetPublicStoreHandler(cloudName?: string) {
  return async (req: Request, res: Response): Promise<void> => {
    const { slug } = req.params as { slug: string };
    const disclosure = await getPublicStoreDisclosure(slug, cloudName);

    res.setHeader(
      "Cache-Control",
      "public, max-age=60, stale-while-revalidate=30"
    );
    sendSuccess(res, { store: disclosure });
  };
}

/**
 * Creates the `GET /public/stores/:slug/medicines` handler.
 */
export function createGetPublicMedicinesHandler(cloudName?: string) {
  return async (req: Request, res: Response): Promise<void> => {
    const { slug } = req.params as { slug: string };
    const query = res.locals.validated?.query as PublicMedicinesQuery;

    const result = await searchPublicStoreMedicines(slug, query, cloudName);

    res.setHeader(
      "Cache-Control",
      "public, max-age=15, stale-while-revalidate=15"
    );
    sendSuccess(
      res,
      { medicines: result.medicines },
      { nextCursor: result.nextCursor, limit: query.limit }
    );
  };
}

/**
 * Handles `GET /public/stores/:slug/stream` (SSE live updates).
 */
export async function handlePublicStoreStream(
  req: Request,
  res: Response
): Promise<void> {
  const { slug } = req.params as { slug: string };
  const store = await StoreModel.findOne({ slug: slug.toLowerCase() })
    .select("_id settings")
    .lean();

  if (!store) {
    throw new AppError(404, "STORE_NOT_FOUND", "Store not found");
  }

  attachStoreSseStream(
    req,
    res,
    store._id.toString(),
    store.settings.showQuantity
  );
}
