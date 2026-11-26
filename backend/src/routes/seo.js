import { Router } from 'express';
import { query } from '../db.js';
import { config } from '../config.js';
import { ah } from '../utils/http.js';

const router = Router();

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// GET /sitemap.xml — Google ko saare live pages ki list.
// Vercel par www.zayrlaurent.in/sitemap.xml isi ko dikhata hai (frontend/vercel.json rewrite).
router.get('/sitemap.xml', ah(async (req, res) => {
  const base = config.siteUrl;
  const [products, categories] = await Promise.all([
    query("SELECT slug, updated_at FROM products WHERE status = 'active' ORDER BY updated_at DESC"),
    query(`SELECT c.id FROM categories c
           WHERE EXISTS (SELECT 1 FROM products p WHERE p.category = c.id AND p.status = 'active')
           ORDER BY c.sort_order, c.name`),
  ]);
  const newest = products.rows[0]?.updated_at?.toISOString();

  const urls = [
    { loc: `${base}/`, changefreq: 'daily', priority: '1.0', lastmod: newest },
    { loc: `${base}/shop`, changefreq: 'daily', priority: '0.9', lastmod: newest },
    ...categories.rows.map(c => ({ loc: `${base}/shop?category=${encodeURIComponent(c.id)}`, changefreq: 'weekly', priority: '0.8' })),
    ...products.rows.map(p => ({
      loc: `${base}/product/${encodeURIComponent(p.slug)}`,
      lastmod: p.updated_at.toISOString(),
      changefreq: 'weekly',
      priority: '0.7',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>
    <loc>${esc(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml);
}));

// api.zayrlaurent.in/robots.txt — API ko Google page render karte waqt padh sake (isliye block nahi),
// bas admin wale hisse ko chhod de. JSON responses par "noindex" header alag se lagta hai.
router.get('/robots.txt', (req, res) => {
  res.type('text/plain').send('User-agent: *\nDisallow: /api/admin\n');
});

export default router;
