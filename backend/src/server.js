import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { initDb } from './db.js';
import { adminAuth } from './middleware/adminAuth.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import productsRouter from './routes/products.js';
import ordersRouter from './routes/orders.js';
import enquiriesRouter from './routes/enquiries.js';
import adminRouter from './routes/admin.js';
import adminProductsRouter from './routes/adminProducts.js';
import adminCategoriesRouter from './routes/adminCategories.js';
import uploadsRouter from './routes/uploads.js';

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: config.clientOrigin }));
app.use(express.json({ limit: '200kb' }));

// Upload ki gayi photos: /uploads/<file>
app.use(
  '/uploads',
  express.static(config.uploadDir, {
    maxAge: '30d',
    immutable: true,
    setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff'),
  })
);

app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.get('/api/settings', (req, res) => res.json(config.pricing));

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

await initDb();

app.listen(config.port, () => {
  console.log(`✓ Zayr Laurent API chal rahi hai: http://localhost:${config.port}/api`);
});
