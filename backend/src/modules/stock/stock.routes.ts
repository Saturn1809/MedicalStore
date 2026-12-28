import { Router } from "express";
import { noCache, requireAuth } from "../../middleware/auth";
import { handleVerifyStock } from "./stock.controller";

export const stockRouter = Router();

stockRouter.use(noCache, requireAuth());

stockRouter.post("/verify", handleVerifyStock);
