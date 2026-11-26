import { Router } from 'express';
import { getDb, persist } from '../db.js';
import { calcTotals } from '../utils/pricing.js';
import { validateOrderInput, normalizePhone } from '../utils/validate.js';
import { newOrderId } from '../utils/ids.js';

const router = Router();

// Customer ko dikhane layak order data
export function publicOrder(o) {
  return {
    id: o.id,
    status: o.status,
    statusHistory: o.statusHistory,
    items: o.items,
    totals: o.totals,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    customer: { name: o.customer.name, city: o.customer.city, phone: o.customer.phone },
    createdAt: o.createdAt,
  };
}

// POST /api/orders  — naya order banayein
router.post('/', async (req, res, next) => {
  try {
    const { errors, value } = validateOrderInput(req.body);
    if (errors.length) return res.status(400).json({ error: errors[0], errors });

    const db = getDb();
    const lines = [];

    // Pehle saare items check karo, phir stock ghatao (taaki aadha order na bane)
    for (const { productId, qty } of value.items) {
      const p = db.products.find(x => x.id === productId);
      if (!p || p.status !== 'active') return res.status(400).json({ error: 'Cart mein ek product ab uplabdh nahi hai. Cart refresh karein.' });
      if (p.stock < qty) {
        return res.status(409).json({
          error: p.stock === 0 ? `${p.name} abhi stock mein nahi hai` : `${p.name} ki sirf ${p.stock} quantity bachi hai`,
        });
      }
      lines.push({
        productId: p.id, slug: p.slug, name: p.name, image: p.image, material: p.material,
        price: p.price, qty, lineTotal: p.price * qty,
      });
    }

    for (const line of lines) {
      db.products.find(p => p.id === line.productId).stock -= line.qty;
    }

    const now = new Date().toISOString();
    const order = {
      id: newOrderId(new Set(db.orders.map(o => o.id))),
      status: 'pending',
      statusHistory: [{ status: 'pending', at: now, note: 'Order mil gaya' }],
      customer: value.customer,
      items: lines,
      totals: calcTotals(lines),
      paymentMethod: value.paymentMethod,
      paymentStatus: 'unpaid',
      notes: value.notes,
      createdAt: now,
      updatedAt: now,
    };

    db.orders.push(order);
    await persist();

    console.log(`✓ Naya order ${order.id} — ₹${order.totals.total} — ${order.customer.name}`);
    res.status(201).json(publicOrder(order));
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/:id?phone=98xxxxxxxx  — order track karein (phone match hona zaroori)
router.get('/:id', (req, res) => {
  const id = String(req.params.id).trim().toUpperCase();
  const phone = normalizePhone(req.query.phone);
  const order = getDb().orders.find(o => o.id === id);

  if (!order || !phone || order.customer.phone !== phone) {
    return res.status(404).json({ error: 'Is Order ID aur phone number se koi order nahi mila' });
  }
  res.json(publicOrder(order));
});

export default router;
