import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  database: {
    url: process.env.DATABASE_URL || 'postgresql://localhost:5432/devoops_automation',
  },
  api: {
    token: process.env.API_TOKEN || 'dev-token',
  },
  core: {
    url: process.env.CORE_API_URL || 'http://localhost:8000',
    token: process.env.CORE_API_TOKEN || '',
  },
};
