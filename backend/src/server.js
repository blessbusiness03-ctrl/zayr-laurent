import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { initDb, pool } from './db.js';
import { adminAuth } from './middleware/adminAuth.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import productsRouter from './routes/products.js';
import ordersRouter from './routes/orders.js';
import enquiriesRouter from './routes/enquiries.js';
import adminRouter from './routes/admin.js';
import adminProductsRouter from './routes/adminProducts.js';
import adminCategoriesRouter from './routes/adminCategories.js';
import uploadsRouter from './routes/uploads.js';
import seoRouter from './routes/seo.js';
import { paymentOptions, recordCaptured } from './payments.js';
import { validSignature } from './utils/paymentSecurity.js';
import { ah, HttpError } from './utils/http.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1); // Render ke proxy ke peeche asli IP (rate limit ke liye)

// Sirf apne frontend (local, Vercel, apna domain) se requests
app.use(cors({
  origin(origin, cb) {
    if (!origin || config.clientOrigins.includes(origin)) return cb(null, true);
    cb(null, false);
  },
}));
// Signature must be checked against the original bytes, before express.json.
app.post('/api/payments/razorpay/webhook', express.raw({ type: 'application/json', limit: '200kb' }), ah(async (req, res) => {
  if (!Buffer.isBuffer(req.body) || !validSignature(req.body, req.get('x-razorpay-signature'), config.payments.webhookSecret)) {
    throw new HttpError(400, 'Invalid webhook signature.');
  }
  const event = JSON.parse(req.body.toString('utf8'));
  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    const payment = event.payload?.payment?.entity;
    if (payment?.order_id) await recordCaptured(payment);
  }
  res.json({ ok: true });
}));
app.use(express.json({ limit: '200kb' }));

app.get('/', (req, res) => res.json({ name: 'Zayr Laurent API', health: '/api/health' }));
app.use(seoRouter); // /sitemap.xml, /robots.txt

// API ke JSON Google search mein na aayein (par Google page banate waqt inhe padh sakta hai)
app.use('/api', (req, res, next) => { res.set('X-Robots-Tag', 'noindex'); next(); });

// Health check — Render isse dekhta hai ki server zinda hai
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'ok', time: new Date().toISOString() });
  } catch {
    res.status(503).json({ ok: false, db: 'down' });
  }
});
app.get('/api/settings', (req, res) => res.json({ ...config.pricing, payments: paymentOptions() }));

app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/enquiries', enquiriesRouter);

// Admin (sab par x-admin-key zaroori)
app.use('/api/admin/products', adminAuth, adminProductsRouter);
app.use('/api/admin/categories', adminAuth, adminCategoriesRouter);
app.use('/api/admin/uploads', adminAuth, uploadsRouter);
app.use('/api/admin', adminAuth, adminRouter);

app.use(notFound);
app.use(errorHandler);

try {
  await initDb();
} catch (err) {
  console.error('✗ Could not connect to the database:', err.message);
  console.error('  Check DATABASE_URL and that the Neon project is running.');
  process.exit(1);
}

const server = app.listen(config.port, () => {
  console.log(`✓ Zayr Laurent API running at http://localhost:${config.port}/api`);
  console.log(`  Allowed frontend: ${config.clientOrigins.join(', ')}`);
});

// Render deploy/restart par aaram se band ho
process.on('SIGTERM', () => {
  server.close(() => pool.end().then(() => process.exit(0)));
});
