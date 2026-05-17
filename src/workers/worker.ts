import { createWorker, enqueue } from '../queue';
import { executeWorkflow } from '../engine/executor';
import { Execution } from '../engine/types';

const worker = createWorker(async (job) => {
  const execution = job.data as Execution;
  console.log(`Processing execution ${execution.id} for workflow ${execution.workflow_id}`);
  await executeWorkflow(execution);
});

console.log('Worker started. Waiting for jobs...');

process.on('SIGTERM', () => {
  console.log('Shutting down worker...');
  worker.close();
});
