import "dotenv/config";
import { Worker } from "bullmq";
import mongoose from "mongoose";
import { connectMongo } from "../shared/mongo.js";
import { ACTIVITY_QUEUE_NAME, isQueueEnabled, redisConnection } from "../shared/activity-queue.js";
import { Activity } from "../models/activity.js";

if (!isQueueEnabled) {
  console.log("activity_worker_skipped QUEUE_ENABLED=false");
  process.exit(0);
}

await connectMongo();

const worker = new Worker(
  ACTIVITY_QUEUE_NAME,
  async (job) => {
    const payload = job.data;
    const document = {
      _id: new mongoose.Types.ObjectId(payload._id),
      tenantId: payload.tenantId,
      actorId: payload.actorId,
      actorName: payload.actorName,
      type: payload.type,
      entityId: payload.entityId,
      metadata: payload.metadata,
      createdAt: new Date(payload.createdAt)
    };

    await Activity.updateOne(
      { _id: document._id, tenantId: document.tenantId },
      { $setOnInsert: document },
      { upsert: true }
    );
  },
  {
    connection: redisConnection,
    concurrency: Number(process.env.WORKER_CONCURRENCY ?? 50)
  }
);

worker.on("ready", () => {
  console.log("activity_worker_ready");
});

worker.on("completed", (job) => {
  console.log(`activity_job_completed id=${job.id}`);
});

worker.on("failed", (job, error) => {
  console.error(`activity_job_failed id=${job?.id ?? "unknown"}`, error);
});

const shutdown = async () => {
  console.log("activity_worker_shutdown");
  await worker.close();
  await redisConnection.quit();
  await mongoose.disconnect();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
