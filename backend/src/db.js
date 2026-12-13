// Neon (PostgreSQL) se connection.
// Saari queries isi file ke `query` aur `tx` se jaati hain.

import fs from 'node:fs/promises';
import pg from 'pg';
import { config } from './config.js';
import { seedCategories, seedProducts } from './data/products.js';

const { Pool, types } = pg;

// COUNT(*) bigint deta hai — use normal number banao
types.setTypeParser(20, v => Number(v));

if (!config.databaseUrl) {
  console.error('✗ DATABASE_URL is not set. Add the Neon connection string to backend/.env (or Render → Environment).');
  process.exit(1);
}

export const pool = new Pool({
  connectionString: config.databaseUrl,
  max: Number(process.env.PG_POOL_MAX) || 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 15_000, // Neon so raha ho to jaagne mein kuch second lagte hain
});

pool.on('error', err => console.error('✗ Database connection error:', err.message));

export const query = (text, params) => pool.query(text, params);

// Transaction: ya to sab kuch save hoga, ya kuch bhi nahi
export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function insertSeed(client) {
  for (const [i, c] of seedCategories.entries()) {
    await client.query(
      'INSERT INTO categories (id, name, image, sort_order) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
      [c.id, c.name, c.image, i + 1]
    );
  }

}

// Initialize tables and starter categories without demo products.
// (import script `seed: false` deti hai taaki asli data ki jagah sample na aaye)
export async function initDb({ seed = true } = {}) {
  const schema = await fs.readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await query(schema);
  // Hide untouched demonstration listings; preserve edited products and order history.
  // Matching the original identity and content keeps seller-created listings intact.
  for (const p of seedProducts) {
    await query(
      `UPDATE products SET status = 'draft', updated_at = now()
       WHERE id = $1 AND slug = $2 AND name = $3 AND price = $4
         AND description = $5 AND images = $6::jsonb AND status = 'active'
         AND material = $7 AND purity = $8 AND mrp IS NOT DISTINCT FROM $9`,
      [p.id, p.slug, p.name, p.price, p.description, JSON.stringify([p.image]), p.material, p.purity, p.mrp]
    );
  }
  if (!seed) return;
  const { rows } = await query('SELECT (SELECT count(*) FROM categories) AS cats, (SELECT count(*) FROM products) AS prods');
  if (rows[0].cats === 0 && rows[0].prods === 0) {
    await tx(insertSeed);
    console.log('✓ Empty database — starter categories added');
  }
  console.log('✓ Connected to the Neon database');
}
