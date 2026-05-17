import { createServer } from './api/server';

createServer().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
