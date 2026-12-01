import { Worker } from "bullmq";
import IORedis from "ioredis";
import { config } from "dotenv";

import { activateUser } from "../lib/engine/activation";
import { PAYOUT_QUEUE_NAME } from "../lib/queue/queues";

config({ path: [".env.local", ".env"], quiet: true });

const connection = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

const worker = new Worker<{ userId: string }>(
  PAYOUT_QUEUE_NAME,
  async (job) => {
    if (job.name !== "activate") return;
    const result = await activateUser(job.data.userId);
    console.log(`[payout-worker] ${job.data.userId} activated=${result.activated}`);
  },
  { connection, concurrency: 4 },
);

worker.on("completed", (job) => console.log(`[payout-worker] completed ${job.id}`));
worker.on("failed", (job, error) => console.error(`[payout-worker] failed ${job?.id}:`, error));

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => {
    await worker.close();
    connection.disconnect();
    process.exit(0);
  });
}

console.log(`[payout-worker] listening on ${PAYOUT_QUEUE_NAME}`);
