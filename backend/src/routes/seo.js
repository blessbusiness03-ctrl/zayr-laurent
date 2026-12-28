import { Router } from 'express';
import { query } from '../db.js';
import { config } from '../config.js';
import { ah } from '../utils/http.js';

const router = Router();

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// GET /sitemap.xml — Google ko saare live pages ki list.
// Vercel par www.zayrlaurent.in/sitemap.xml isi ko dikhata hai (frontend/vercel.json rewrite).
router.get(['/sitemap.xml','/sitemap-:page.xml'], ah(async (req, res) => {
  const base = config.siteUrl;
  const [products, categories] = await Promise.all([
    query("SELECT slug, name, images, updated_at FROM products WHERE status = 'active' ORDER BY updated_at DESC"),
    query(`SELECT c.id FROM categories c
           WHERE EXISTS (SELECT 1 FROM products p WHERE p.category = c.id AND p.status = 'active')
           ORDER BY c.sort_order, c.name`),
  ]);
  const guides=await query('SELECT slug,updated_at FROM guide_versions WHERE published');
  const newest = products.rows[0]?.updated_at?.toISOString();

  const urls = [
    { loc: `${base}/`, changefreq: 'daily', priority: '1.0', lastmod: newest },
    { loc: `${base}/shop`, changefreq: 'daily', priority: '0.9', lastmod: newest },
    ...guides.rows.map(g=>({loc:base+'/guides/'+g.slug,lastmod:g.updated_at.toISOString(),changefreq:'monthly',priority:'0.5'})),
    ...['guides','faq','size-guide','jewellery-care','shipping-policy','return-policy','refund-policy','cancellation-policy','terms-and-conditions','privacy-policy','about','contact','policies','custom-jewellery'].map(page=>({loc:base+'/'+page,changefreq:'monthly',priority:'0.6'})),
    ...categories.rows.map(c => ({ loc: `${base}/shop?category=${encodeURIComponent(c.id)}`, changefreq: 'weekly', priority: '0.8' })),
    ...products.rows.map(p => ({
      loc: `${base}/product/${encodeURIComponent(p.slug)}`,
      lastmod: p.updated_at.toISOString(),
      changefreq: 'weekly',
      priority: '0.7',
      // Image sitemap: every product photo, so Google Images can find them
      images: (Array.isArray(p.images) ? p.images : []).map(u=>u.startsWith('/api/media/')?base+u:u).filter(u => /^https:\/\//.test(u)).slice(0, 10)
        .map((u, i) => ({ loc: u, title: i === 0 ? p.name : `${p.name} — view ${i + 1}` })),
    })),
  ];

  const imageXml = u => (u.images || []).map(img => `
    <image:image>
      <image:loc>${esc(img.loc)}</image:loc>
      <image:title>${esc(img.title)}</image:title>
    </image:image>`).join('');

  const pageSize=5000;
  const total=Math.ceil(urls.length/pageSize);
  const page=Number(req.params.page||1);
  if(!Number.isInteger(page)||page<1||page>total)return res.sendStatus(404);
  if(total>1&&!req.params.page){
    const parts=Array.from({length:total},(_,i)=>'<sitemap><loc>'+esc(base+'/sitemap-'+(i+1)+'.xml')+'</loc></sitemap>');
    return res.type('application/xml').set('Cache-Control','no-store').send('<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+parts.join('')+'</sitemapindex>');
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.slice((page-1)*pageSize,page*pageSize).map(u => `  <url>
    <loc>${esc(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>${imageXml(u)}
  </url>`).join('\n')}
</urlset>
`;
  res.type('application/xml').set('Cache-Control', 'no-store').send(xml);
}));

// api.zayrlaurent.in/robots.txt — API ko Google page render karte waqt padh sake (isliye block nahi),
// bas admin wale hisse ko chhod de. JSON responses par "noindex" header alag se lagta hai.
router.get('/robots.txt', (req, res) => {
  res.type('text/plain').send('User-agent: *\nDisallow: /api/admin\n');
});

export default router;
