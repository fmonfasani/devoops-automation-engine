import { Pool } from 'pg';
import { config } from '../config';
import fs from 'fs';
import path from 'path';

const pool = new Pool({ connectionString: config.database.url });

export async function query(text: string, params?: unknown[]) {
  const client = await pool.connect();
  try {
    const result = await client.query(text, params);
    return result;
  } finally {
    client.release();
  }
}

export async function migrate() {
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir).sort();

  for (const file of files) {
    if (file.endsWith('.sql')) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
      console.log(`Running migration: ${file}`);
      await query(sql);
      console.log(`Migration complete: ${file}`);
    }
  }
}

export default pool;
