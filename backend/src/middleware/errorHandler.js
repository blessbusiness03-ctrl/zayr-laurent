export function notFound(req, res) {
  res.status(404).json({ error: `Route nahi mila: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request ka JSON sahi nahi hai' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request bahut badi hai' });
  }
  console.error('✗ Server error:', err);
  res.status(500).json({ error: 'Server mein kuch gadbad hui, thodi der baad koshish karein' });
}
