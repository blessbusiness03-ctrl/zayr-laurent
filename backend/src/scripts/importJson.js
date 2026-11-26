// `npm run db:import`
// Purani local database (data/db.json) ko Neon mein daalta hai,
// aur local photos (uploads/...) ko Cloudinary par chadha kar link badal deta hai.
// Dobara chalana safe hai: jo cheez pehle se Neon mein hai use chhod deta hai.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, tx, initDb } from '../db.js';
import { cloudinaryReady, uploadImage } from '../cloudinary.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dbFile = path.join(root, 'data', 'db.json');

let data;
try {
  data = JSON.parse(await fs.readFile(dbFile, 'utf8'));
} catch {
  console.log('Purani data/db.json nahi mili — import karne ko kuch nahi.');
  process.exit(0);
}

await initDb({ seed: false }); // sirf tables — sample products nahi

// Local photo → Cloudinary link (ek photo ek hi baar upload ho)
const uploaded = new Map();
async function fixImage(url) {
  if (!url || !url.startsWith('/uploads/')) return url;
  if (uploaded.has(url)) return uploaded.get(url);
  const file = path.join(root, url);
  try {
    await fs.access(file);
  } catch {
    console.warn(`  ⚠ Photo file nahi mili, chhod di: ${url}`);
    uploaded.set(url, '');
    return '';
  }
  if (!cloudinaryReady()) {
    console.warn(`  ⚠ CLOUDINARY_URL nahi hai, photo chhod di: ${url}`);
    uploaded.set(url, '');
    return '';
  }
  const link = await uploadImage(file);
  console.log(`  ↑ ${url} → Cloudinary`);
  uploaded.set(url, link);
  return link;
}

const categories = data.categories || [];
const products = data.products || [];
const orders = data.orders || [];
const enquiries = data.enquiries || [];

// Pehle saari photos upload (transaction ke bahar, kyunki isme time lagta hai)
for (const c of categories) c.image = await fixImage(c.image);
for (const p of products) {
  const imgs = Array.isArray(p.images) && p.images.length ? p.images : p.image ? [p.image] : [];
  p.images = (await Promise.all(imgs.map(fixImage))).filter(Boolean);
  if (!p.images.length && p.status === 'active') p.status = 'draft'; // bina photo live nahi
}
for (const o of orders) for (const i of o.items || []) i.image = await fixImage(i.image);

const counts = { categories: 0, products: 0, orders: 0, enquiries: 0 };

await tx(async client => {
  for (const [i, c] of categories.entries()) {
    const r = await client.query(
      'INSERT INTO categories (id, name, image, sort_order) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
      [c.id, c.name, c.image || '', Number.isInteger(c.sortOrder) ? c.sortOrder : i + 1]
    );
    counts.categories += r.rowCount;
  }
  for (const p of products) {
    const r = await client.query(
      `INSERT INTO products (id, slug, sku, name, category, material, purity, weight, tag, description,
                             price, mrp, stock, images, featured, status, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       ON CONFLICT DO NOTHING`,
      [p.id, p.slug, p.sku || '', p.name, p.category, p.material || '', p.purity || '', p.weight || '',
       p.tag || '', p.description || '', p.price, p.mrp || null, Math.max(0, p.stock || 0),
       JSON.stringify(p.images), Boolean(p.featured ?? p.tag), p.status === 'draft' ? 'draft' : 'active',
       p.createdAt || new Date().toISOString(), p.updatedAt || p.createdAt || new Date().toISOString()]
    );
    counts.products += r.rowCount;
  }
  for (const o of orders) {
    const r = await client.query(
      `INSERT INTO orders (id, status, status_history, customer, items, totals, payment_method, payment_status, notes, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT DO NOTHING`,
      [o.id, o.status, JSON.stringify(o.statusHistory || []), JSON.stringify(o.customer), JSON.stringify(o.items),
       JSON.stringify(o.totals), o.paymentMethod || 'COD', o.paymentStatus || 'unpaid', o.notes || '',
       o.createdAt, o.updatedAt || o.createdAt]
    );
    counts.orders += r.rowCount;
  }
  for (const e of enquiries) {
    const r = await client.query(
      `INSERT INTO enquiries (id, name, phone, interest, message, created_at) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`,
      [e.id, e.name, e.phone, e.interest || '', e.message || '', e.createdAt]
    );
    counts.enquiries += r.rowCount;
  }
});

console.log('✓ Import pura hua. Naye jode gaye:', counts);
console.log(`  (Pehle se maujood cheezein chhod di gayin. Photos upload: ${[...uploaded.values()].filter(Boolean).length})`);
await pool.end();
