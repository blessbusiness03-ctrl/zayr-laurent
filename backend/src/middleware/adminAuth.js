import crypto from 'node:crypto';
import { config } from '../config.js';

// Admin routes ke liye: request header "x-admin-key" mein sahi key honi chahiye.
export function adminAuth(req, res, next) {
  const expected = config.adminKey;
  if (!expected || expected === 'change-this-to-a-long-secret') {
    return res.status(503).json({ error: 'Admin panel band hai: backend/.env mein ADMIN_KEY set karein' });
  }
  const given = String(req.get('x-admin-key') || '');
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Admin key galat hai' });
  }
  next();
}
