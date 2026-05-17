import { Queue, Worker, ConnectionOptions } from 'bullmq';
import { config } from '../config';
import { Execution } from '../engine/types';

const connection: ConnectionOptions = { url: config.redis.url };

export const automationQueue = new Queue('automation', { connection });

export async function enqueue(execution: Execution) {
  await automationQueue.add('execute', execution, {
    attempts: execution.max_attempts || 1,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
  });
}

export function createWorker(processor: (job: { data: Execution }) => Promise<void>) {
  const worker = new Worker('automation', async (job) => {
    await processor(job as { data: Execution });
  }, { connection });

  worker.on('completed', (job) => {
    console.log(`Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    console.error(`Job ${job?.id} failed:`, err.message);
  });

  return worker;
}
