import { Request, Response, Router } from "express";
import { jobQueue } from "../../jobs/jobQueue";
import { noCache, requireAuth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { AppError } from "../../utils/AppError";
import { appCache } from "../../utils/cache";
import { sendSuccess } from "../../utils/response";

export const jobsRouter = Router();

jobsRouter.use(noCache, requireAuth(), requireRole("owner"));

jobsRouter.get("/", (req: Request, res: Response) => {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }
  const jobs = jobQueue.listJobs(req.authUser.storeId);
  sendSuccess(res, { jobs }, {
    pending: jobQueue.getPendingCount(),
    cache: appCache.getStats(),
  });
});

jobsRouter.get("/:id", (req: Request, res: Response) => {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }
  const { id } = req.params as { id: string };
  const job = jobQueue.getJob(id, req.authUser.storeId);
  if (!job) {
    throw new AppError(404, "JOB_NOT_FOUND", "Job not found");
  }
  sendSuccess(res, { job });
});
