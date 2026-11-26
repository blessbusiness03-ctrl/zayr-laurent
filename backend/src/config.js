import 'dotenv/config';

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && value !== '' && value !== undefined ? n : fallback;
};

export const config = {
  port: num(process.env.PORT, 5000),
  isProd: process.env.NODE_ENV === 'production',
  // Comma se alag kai frontend address (local + Vercel + apna domain)
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map(s => s.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  adminKey: process.env.ADMIN_KEY || '',
  // Asli website ka address (sitemap ke links isi se bante hain)
  siteUrl: (process.env.SITE_URL || 'https://www.zayrlaurent.in').replace(/\/+$/, ''),
  databaseUrl: process.env.DATABASE_URL || '',
  cloudinaryUrl: process.env.CLOUDINARY_URL || '',
  cloudinaryFolder: process.env.CLOUDINARY_FOLDER || 'zayr-laurent',
  maxUploadMb: 5,
  pricing: {
    freeShippingMin: num(process.env.FREE_SHIPPING_MIN, 25000),
    shippingFee: num(process.env.SHIPPING_FEE, 500),
    gstRate: num(process.env.GST_RATE, 0.03),
  },
};

export const adminConfigured = () =>
  Boolean(config.adminKey) && config.adminKey !== 'change-this-to-a-long-secret';

if (!adminConfigured()) {
  console.warn('⚠  ADMIN_KEY set nahi hai (ya default hai). Admin panel band rahega jab tak ADMIN_KEY na daalein.');
}
if (!config.cloudinaryUrl) {
  console.warn('⚠  CLOUDINARY_URL set nahi hai. Photo upload band rahega.');
}
