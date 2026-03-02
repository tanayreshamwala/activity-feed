import "dotenv/config";
import { Queue } from "bullmq";
import Redis from "ioredis";

export const ACTIVITY_QUEUE_NAME = "activity-ingestion";
export const isQueueEnabled = process.env.QUEUE_ENABLED !== "false";

let redisConnection = null;
let activityQueue = null;

if (isQueueEnabled) {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    throw new Error("Missing REDIS_URL while QUEUE_ENABLED is true");
  }

  redisConnection = new Redis(redisUrl, {
    maxRetriesPerRequest: null
  });

  activityQueue = new Queue(ACTIVITY_QUEUE_NAME, {
    connection: redisConnection,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000
      },
      removeOnComplete: 1000,
      removeOnFail: 5000
    },
  });
}

export { redisConnection, activityQueue };
