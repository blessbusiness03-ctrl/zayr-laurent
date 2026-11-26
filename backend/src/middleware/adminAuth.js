import crypto from 'node:crypto';
import { config, adminConfigured } from '../config.js';

// Galat key se baar-baar koshish rokna: ek IP se 15 minute mein 10 galat koshish ke baad rok
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 10;
const fails = new Map(); // ip -> { count, first }

function isBlocked(ip) {
  const f = fails.get(ip);
  if (!f) return false;
  if (Date.now() - f.first > WINDOW_MS) { fails.delete(ip); return false; }
  return f.count >= MAX_FAILS;
}

function recordFail(ip) {
  const f = fails.get(ip);
  if (!f || Date.now() - f.first > WINDOW_MS) fails.set(ip, { count: 1, first: Date.now() });
  else f.count += 1;
}

// Purani entries saaf karte raho
setInterval(() => {
  const now = Date.now();
  for (const [ip, f] of fails) if (now - f.first > WINDOW_MS) fails.delete(ip);
}, WINDOW_MS).unref();

// Admin routes: header "x-admin-key" mein sahi key honi chahiye
export function adminAuth(req, res, next) {
  if (!adminConfigured()) {
    return res.status(503).json({ error: 'The admin panel is disabled. Set ADMIN_KEY on the server.' });
  }
  const ip = req.ip;
  if (isBlocked(ip)) {
    return res.status(429).json({ error: 'Too many incorrect attempts. Please try again in 15 minutes.' });
  }

  const given = Buffer.from(String(req.get('x-admin-key') || ''));
  const expected = Buffer.from(config.adminKey);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    recordFail(ip);
    return res.status(401).json({ error: 'Incorrect admin key.' });
  }
  fails.delete(ip);
  next();
}
