import { Router } from 'express';
import { getDb, persist } from '../db.js';
import { validateCategory } from '../utils/validate.js';
import { slugify, uniqueSlug } from '../utils/slug.js';
import { sortCategories } from './products.js';

const router = Router();

const withCounts = c => {
  const products = getDb().products.filter(p => p.category === c.id);
  return { ...c, productCount: products.length, liveCount: products.filter(p => p.status === 'active').length };
};

// GET /api/admin/categories
router.get('/', (req, res) => {
  res.json(sortCategories(getDb().categories).map(withCounts));
});

// POST /api/admin/categories
router.post('/', async (req, res, next) => {
  try {
    const { errors, value } = validateCategory(req.body);
    if (errors.length) return res.status(400).json({ error: errors[0], errors });

    const db = getDb();
    if (db.categories.some(c => c.name.toLowerCase() === value.name.toLowerCase())) {
      return res.status(409).json({ error: `"${value.name}" naam ki category pehle se hai` });
    }
    // id = URL mein dikhne wala naam (jaise /shop?category=nose-pin). Ek baar banne ke baad nahi badalta.
    const id = uniqueSlug(slugify(value.name), new Set(db.categories.map(c => c.id)));
    const category = { id, ...value };
    db.categories.push(category);
    await persist();
    res.status(201).json(withCounts(category));
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/categories/:id
router.put('/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const cat = db.categories.find(c => c.id === req.params.id);
    if (!cat) return res.status(404).json({ error: 'Category nahi mili' });

    const { errors, value } = validateCategory(req.body);
    if (errors.length) return res.status(400).json({ error: errors[0], errors });
    if (db.categories.some(c => c.id !== cat.id && c.name.toLowerCase() === value.name.toLowerCase())) {
      return res.status(409).json({ error: `"${value.name}" naam ki category pehle se hai` });
    }

    Object.assign(cat, value);
    await persist();
    res.json(withCounts(cat));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/categories/:id — sirf tab jab koi product us category mein na ho
router.delete('/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const idx = db.categories.findIndex(c => c.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Category nahi mili' });

    const used = db.products.filter(p => p.category === req.params.id).length;
    if (used > 0) {
      return res.status(409).json({ error: `Is category mein ${used} product hain. Pehle unhe doosri category mein daalein ya delete karein.` });
    }
    db.categories.splice(idx, 1);
    await persist();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
