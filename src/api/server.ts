import express from 'express';
import { config } from '../config';
import { migrate } from '../db';
import { authMiddleware } from './middleware/auth';
import workflowsRouter from './routes/workflows';
import executionsRouter from './routes/executions';

export async function createServer() {
  await migrate();

  const app = express();

  app.use(express.json());
  app.use(authMiddleware);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'devoops-automation-engine' });
  });

  app.use('/api/v1/workflows', workflowsRouter);
  app.use('/api/v1/executions', executionsRouter);

  return app;
}

async function main() {
  const app = await createServer();

  app.listen(config.port, () => {
    console.log(`DEVOOPS Automation Engine running on port ${config.port}`);
    console.log(`API: http://localhost:${config.port}/api/v1`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
