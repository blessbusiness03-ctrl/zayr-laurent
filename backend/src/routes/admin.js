import { Router } from 'express';
import { getDb, persist } from '../db.js';

const router = Router();

export const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

// Kaunsa status kis status mein badal sakta hai
const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

// GET /api/admin/stats
router.get('/stats', (req, res) => {
  const { orders, products } = getDb();
  const active = orders.filter(o => o.status !== 'cancelled');
  const byStatus = Object.fromEntries(ORDER_STATUSES.map(s => [s, 0]));
  orders.forEach(o => { byStatus[o.status] += 1; });

  const today = new Date().toISOString().slice(0, 10);

  res.json({
    totalOrders: orders.length,
    todayOrders: orders.filter(o => o.createdAt.startsWith(today)).length,
    revenue: active.reduce((s, o) => s + o.totals.total, 0),
    byStatus,
    products: {
      total: products.length,
      live: products.filter(p => p.status === 'active').length,
      draft: products.filter(p => p.status === 'draft').length,
      outOfStock: products.filter(p => p.status === 'active' && p.stock === 0).length,
    },
    lowStock: products
      .filter(p => p.status === 'active' && p.stock <= 2)
      .map(p => ({ id: p.id, name: p.name, stock: p.stock, image: p.image })),
    recentOrders: [...orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map(o => ({ id: o.id, name: o.customer.name, total: o.totals.total, status: o.status, createdAt: o.createdAt })),
    newEnquiries: getDb().enquiries.length,
  });
});

// GET /api/admin/orders?status=pending&q=priya
router.get('/orders', (req, res) => {
  const { status, q } = req.query;
  let list = [...getDb().orders];
  if (status && status !== 'all') list = list.filter(o => o.status === status);
  if (q) {
    const term = String(q).toLowerCase();
    list = list.filter(o =>
      o.id.toLowerCase().includes(term) ||
      o.customer.name.toLowerCase().includes(term) ||
      o.customer.phone.includes(term)
    );
  }
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(list);
});

// PATCH /api/admin/orders/:id/status  { status, note }
router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const db = getDb();
    const order = db.orders.find(o => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order nahi mila' });

    const newStatus = String(req.body?.status || '');
    const note = String(req.body?.note || '').trim().slice(0, 200);
    if (!TRANSITIONS[order.status]?.includes(newStatus)) {
      return res.status(400).json({ error: `"${order.status}" se "${newStatus}" mein nahi badal sakte` });
    }

    // Cancel hone par stock wapas
    if (newStatus === 'cancelled') {
      for (const line of order.items) {
        const p = db.products.find(x => x.id === line.productId);
        if (p) p.stock += line.qty;
      }
    }
    // COD order deliver hua matlab paisa mil gaya
    if (newStatus === 'delivered' && order.paymentMethod === 'COD') order.paymentStatus = 'paid';

    const now = new Date().toISOString();
    order.status = newStatus;
    order.updatedAt = now;
    order.statusHistory.push({ status: newStatus, at: now, note });

    await persist();
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/enquiries
router.get('/enquiries', (req, res) => {
  res.json([...getDb().enquiries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});

export default router;
