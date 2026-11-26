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
  console.error('✗ DATABASE_URL set nahi hai. backend/.env (ya Render ke Environment) mein Neon ka connection string daalein.');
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
  for (const p of seedProducts) {
    await client.query(
      `INSERT INTO products (id, slug, sku, name, category, material, purity, weight, tag, description,
                             price, mrp, stock, images, featured, status, created_at, updated_at)
       VALUES ($1,$2,'',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'active',$15,$15)
       ON CONFLICT DO NOTHING`,
      [p.id, p.slug, p.name, p.category, p.material, p.purity, p.weight, p.tag, p.description,
       p.price, p.mrp, p.stock, JSON.stringify([p.image]), Boolean(p.tag), p.createdAt]
    );
  }
}

// Tables banao; database bilkul khaali ho to sample products daalo
// (import script `seed: false` deti hai taaki asli data ki jagah sample na aaye)
export async function initDb({ seed = true } = {}) {
  const schema = await fs.readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await query(schema);
  if (!seed) return;
  const { rows } = await query('SELECT (SELECT count(*) FROM categories) AS cats, (SELECT count(*) FROM products) AS prods');
  if (rows[0].cats === 0 && rows[0].prods === 0) {
    await tx(insertSeed);
    console.log('✓ Database khaali thi — sample categories aur products daal diye');
  }
  console.log('✓ Neon database se connect ho gaya');
}
