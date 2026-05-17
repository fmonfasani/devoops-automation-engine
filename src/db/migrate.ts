import { migrate } from '.';

async function main() {
  console.log('Running migrations...');
  await migrate();
  console.log('Migrations complete.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
