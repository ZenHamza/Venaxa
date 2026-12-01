import { Queue } from "bullmq";
import IORedis from "ioredis";

import { activateUser } from "../engine/activation";

export const PAYOUT_QUEUE_NAME = "payout-queue";

let connection: IORedis | null = null;
let queue: Queue | null = null;

function getConnection() {
  if (!connection) {
    connection = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
      maxRetriesPerRequest: null,
      enableOfflineQueue: false,
      retryStrategy: () => null,
    });
    connection.on("error", () => undefined);
  }
  return connection;
}

export function getPayoutQueue() {
  if (!queue) {
    queue = new Queue(PAYOUT_QUEUE_NAME, { connection: getConnection() });
  }
  return queue;
}

/**
 * Queue the activation when Redis is available; otherwise run it inline so the
 * approval flow never depends on a worker being up.
 */
export async function enqueueActivation(userId: string): Promise<void> {
  if (process.env.PAYOUT_QUEUE_ENABLED !== "true") {
    await activateUser(userId);
    return;
  }

  try {
    await getPayoutQueue().add(
      "activate",
      { userId },
      { jobId: `activate-${userId}`, removeOnComplete: true, removeOnFail: 100 },
    );
  } catch {
    await activateUser(userId);
  }
}
