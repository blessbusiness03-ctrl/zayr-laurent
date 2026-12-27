// `npm run db:reset -- --yes`
// ⚠ SAARE orders, enquiries, products aur categories mita kar sample data daalta hai.
// Live (production) database par galti se na chale, isliye --yes zaroori hai.
import { config } from '../config.js';

if (!process.argv.includes('--yes')) {
  console.log('⚠  This command erases ALL data in the database (including orders).');
  console.log('   To confirm, run:  npm run db:reset -- --yes');
  process.exit(1);
}

const { pool, tx, initDb, insertSeed } = await import('../db.js');

await initDb(); // tables pakka bani hon
await tx(async client => {
  await client.query('TRUNCATE product_reviews, orders, enquiries, products, categories');
  await insertSeed(client);
});
console.log('✓ Database reset:', new URL(config.databaseUrl).host);
await pool.end();
