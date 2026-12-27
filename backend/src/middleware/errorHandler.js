export function notFound(req, res) {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
}

// Database ke unique constraints ko samajhne layak message mein
const UNIQUE_MESSAGES = {
  products_sku_unique: 'This SKU is already used by another product.',
  products_slug_unique: 'This URL is already used by another product.',
  categories_name_unique: 'A category with this name already exists.',
};

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message, errors: err.errors });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request could not be read.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The request is too large.' });
  }
  if (req.path.startsWith('/api/products')) {
    console.error(JSON.stringify({ event: 'catalogue_failure', code: err.code || 'unknown' }));
  }
  // PostgreSQL error codes
  if (err.code === '23505') {
    return res.status(409).json({ error: UNIQUE_MESSAGES[err.constraint] || 'This information already exists.' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ error: 'A linked item (such as the category) no longer exists.' });
  }
  if (err.code === '23514' || err.code === '22P02') {
    return res.status(400).json({ error: 'Some values are invalid.' });
  }
  console.error('✗ Server error:', err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again shortly.' });
}
