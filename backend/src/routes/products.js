import { Router } from 'express';
import { getDb } from '../db.js';

const router = Router();

// Customer ko sirf "active" (live) products dikhte hain
const liveProducts = () => getDb().products.filter(p => p.status === 'active');

const sortCategories = list => [...list].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));

// GET /api/products?category=ring&q=diamond&sort=price-asc&featured=1
router.get('/', (req, res) => {
  const { category, q, sort, featured } = req.query;
  let list = liveProducts();

  if (category && category !== 'all') list = list.filter(p => p.category === category);
  if (featured === '1' || featured === 'true') list = list.filter(p => p.featured);

  if (q) {
    const term = String(q).toLowerCase();
    list = list.filter(p =>
      [p.name, p.material, p.description, p.category, p.tag].some(f => f?.toLowerCase().includes(term))
    );
  }

  const sorters = {
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  };
  // Default: naye products pehle (admin se jodte hi sabse upar dikhein)
  list.sort(sorters[sort] || sorters.newest);

  res.json(list);
});

// GET /api/products/categories  — har category ke saath live products ki ginti
router.get('/categories', (req, res) => {
  const live = liveProducts();
  res.json(
    sortCategories(getDb().categories).map(c => ({
      ...c,
      productCount: live.filter(p => p.category === c.id).length,
    }))
  );
});

// GET /api/products/:slugOrId
router.get('/:slug', (req, res) => {
  const { slug } = req.params;
  const product = liveProducts().find(p => p.slug === slug || p.id === slug);
  if (!product) return res.status(404).json({ error: 'Product nahi mila' });
  res.json(product);
});

export { sortCategories };
export default router;
