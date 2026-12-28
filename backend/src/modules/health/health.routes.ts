import { Router } from "express";
import { handleHealthz, handleReadyz } from "./health.controller";

export const healthRouter = Router();

healthRouter.get("/healthz", handleHealthz);
healthRouter.get("/readyz", handleReadyz);
