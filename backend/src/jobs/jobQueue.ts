import crypto from "node:crypto";
import { logger } from "../utils/logger";

export type JobStatus = "queued" | "running" | "done" | "failed";

export interface JobRecord {
  id: string;
  name: string;
  storeId?: string;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  error?: string;
  result?: unknown;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
}

interface InternalJob {
  record: JobRecord;
  handler: () => Promise<unknown>;
}

/**
 * In-process bounded async job queue with concurrency control and retry backoff.
 * Ready to be swapped for BullMQ/Redis when moving to multi-instance workers.
 */
export class InProcessJobQueue {
  private readonly queue: InternalJob[] = [];
  private readonly jobs = new Map<string, JobRecord>();
  private readonly concurrency: number;
  private readonly maxHistory: number;
  private activeCount = 0;

  constructor(concurrency = 2, maxHistory = 200) {
    this.concurrency = concurrency;
    this.maxHistory = maxHistory;
  }

  enqueue(
    name: string,
    handler: () => Promise<unknown>,
    options: { storeId?: string; maxAttempts?: number } = {}
  ): JobRecord {
    const id = crypto.randomUUID();
    const record: JobRecord = {
      id,
      name,
      storeId: options.storeId,
      status: "queued",
      attempts: 0,
      maxAttempts: options.maxAttempts ?? 2,
      createdAt: new Date().toISOString(),
    };

    this.recordJob(record);
    this.queue.push({ record, handler });
    this.drain();
    return { ...record };
  }

  getJob(id: string, storeId?: string): JobRecord | undefined {
    const record = this.jobs.get(id);
    if (!record) return undefined;
    if (storeId && record.storeId && record.storeId !== storeId) {
      return undefined;
    }
    return { ...record };
  }

  listJobs(storeId?: string): JobRecord[] {
    const all = [...this.jobs.values()];
    return storeId
      ? all.filter((j) => j.storeId === storeId)
      : all;
  }

  getPendingCount(): number {
    return this.queue.length + this.activeCount;
  }

  private recordJob(record: JobRecord): void {
    if (this.jobs.size >= this.maxHistory) {
      const oldestKey = this.jobs.keys().next().value;
      if (oldestKey !== undefined) {
        this.jobs.delete(oldestKey);
      }
    }
    this.jobs.set(record.id, record);
  }

  private drain(): void {
    while (this.activeCount < this.concurrency && this.queue.length > 0) {
      const job = this.queue.shift();
      if (!job) break;
      this.activeCount += 1;
      void this.run(job);
    }
  }

  private async run(job: InternalJob): Promise<void> {
    job.record.status = "running";
    job.record.startedAt = new Date().toISOString();
    job.record.attempts += 1;

    try {
      const result = await job.handler();
      job.record.status = "done";
      job.record.result = result;
      job.record.completedAt = new Date().toISOString();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Job failed";
      logger.error({ jobId: job.record.id, name: job.record.name, err: message }, "Background job failed");

      if (job.record.attempts < job.record.maxAttempts) {
        job.record.status = "queued";
        job.record.error = message;
        const delayMs = 250 * job.record.attempts;
        setTimeout(() => {
          this.queue.push(job);
          this.drain();
        }, delayMs).unref?.();
      } else {
        job.record.status = "failed";
        job.record.error = message;
        job.record.completedAt = new Date().toISOString();
      }
    } finally {
      this.activeCount -= 1;
      this.drain();
    }
  }
}

export const jobQueue = new InProcessJobQueue(2, 200);
