export function notFound(req, res) {
  res.status(404).json({ error: `Route nahi mila: ${req.method} ${req.originalUrl}` });
}

// Database ke unique constraints ko samajhne layak message mein
const UNIQUE_MESSAGES = {
  products_sku_unique: 'Ye SKU pehle se kisi aur product par hai',
  products_slug_unique: 'Ye URL pehle se kisi aur product ka hai',
  categories_name_unique: 'Is naam ki category pehle se hai',
};

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message, errors: err.errors });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request ka JSON sahi nahi hai' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request bahut badi hai' });
  }
  // PostgreSQL error codes
  if (err.code === '23505') {
    return res.status(409).json({ error: UNIQUE_MESSAGES[err.constraint] || 'Ye jaankari pehle se maujood hai' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ error: 'Judi hui cheez (jaise category) maujood nahi hai' });
  }
  if (err.code === '23514' || err.code === '22P02') {
    return res.status(400).json({ error: 'Kuch value sahi nahi hai' });
  }
  console.error('✗ Server error:', err);
  res.status(500).json({ error: 'Server mein kuch gadbad hui, thodi der baad koshish karein' });
}
