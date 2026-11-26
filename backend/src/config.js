import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

export const config = {
  port: num(process.env.PORT, 5000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  adminKey: process.env.ADMIN_KEY || '',
  dataFile: path.resolve(__dirname, '..', 'data', 'db.json'),
  uploadDir: path.resolve(__dirname, '..', 'uploads'),
  maxUploadMb: 5,
  pricing: {
    freeShippingMin: num(process.env.FREE_SHIPPING_MIN, 25000),
    shippingFee: num(process.env.SHIPPING_FEE, 500),
    gstRate: num(process.env.GST_RATE, 0.03),
  },
};

if (!config.adminKey || config.adminKey === 'change-this-to-a-long-secret') {
  console.warn('⚠  ADMIN_KEY set nahi hai (ya default hai). Admin panel band rahega jab tak .env mein ADMIN_KEY na daalein.');
}
