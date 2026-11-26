// Simple JSON-file database.
// Saara data memory mein rehta hai aur har badlaav ke baad data/db.json mein save hota hai.
// Baad mein Neon (PostgreSQL) par jaana ho to sirf ye file aur routes ke queries badalni hongi.

import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
import { seedProducts, seedCategories } from './data/products.js';

let state = null;
let writeChain = Promise.resolve();

// Product ki pehli photo hi "image" (cover) hoti hai
export function withCover(p) {
  return { ...p, image: p.images?.[0] || '' };
}

// Purane data ko naye format mein laata hai (naye fields default values ke saath)
function migrate(s) {
  const out = {
    products: Array.isArray(s.products) ? s.products : [],
    categories: Array.isArray(s.categories) ? s.categories : seedCategories.map(c => ({ ...c })),
    orders: Array.isArray(s.orders) ? s.orders : [],
    enquiries: Array.isArray(s.enquiries) ? s.enquiries : [],
  };
  out.products = out.products.map(p =>
    withCover({
      sku: '',
      tag: '',
      material: '',
      purity: '',
      weight: '',
      description: '',
      mrp: null,
      status: 'active',
      featured: Boolean(p.tag),
      ...p,
      images: Array.isArray(p.images) && p.images.length ? p.images : p.image ? [p.image] : [],
      updatedAt: p.updatedAt || p.createdAt,
    })
  );
  return out;
}

export function freshState() {
  return migrate({ products: seedProducts.map(p => ({ ...p })) });
}

export async function initDb() {
  await fs.mkdir(config.uploadDir, { recursive: true });
  try {
    const raw = await fs.readFile(config.dataFile, 'utf8');
    state = migrate(JSON.parse(raw));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    state = freshState();
    await persist();
    console.log('✓ Nayi database bani:', config.dataFile);
  }
}

export function getDb() {
  if (!state) throw new Error('Database abhi load nahi hui (initDb pehle chalayein)');
  return state;
}

// Writes ek-ek karke hote hain taaki file kabhi aadhi-adhuri na likhe.
export function persist() {
  const snapshot = JSON.stringify(state, null, 2);
  writeChain = writeChain
    .catch(() => {})
    .then(async () => {
      await fs.mkdir(path.dirname(config.dataFile), { recursive: true });
      const tmp = `${config.dataFile}.tmp`;
      await fs.writeFile(tmp, snapshot, 'utf8');
      await fs.rename(tmp, config.dataFile);
    });
  return writeChain;
}
