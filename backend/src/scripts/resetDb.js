// `npm run db:reset -- --yes`
// ⚠ SAARE orders, enquiries, products aur categories mita kar sample data daalta hai.
// Live (production) database par galti se na chale, isliye --yes zaroori hai.
import { config } from '../config.js';

if (!process.argv.includes('--yes')) {
  console.log('⚠  Ye command database ka SAARA data mita degi (orders bhi).');
  console.log('   Pakka karna ho to chalayein:  npm run db:reset -- --yes');
  process.exit(1);
}

const { pool, tx, initDb, insertSeed } = await import('../db.js');

await initDb(); // tables pakka bani hon
await tx(async client => {
  await client.query('TRUNCATE orders, enquiries, products, categories');
  await insertSeed(client);
});
console.log('✓ Database reset ho gayi:', new URL(config.databaseUrl).host);
await pool.end();
