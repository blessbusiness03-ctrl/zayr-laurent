// Vercel Routing Middleware — sirf /product/... pages par, sirf bots ke liye.
//
// Kyun: WhatsApp, Facebook, Telegram jaise apps link ka preview banate waqt JavaScript nahi chalate,
// isliye React wale title/photo unhe nahi dikhte. Ye middleware unhe product ka naam, photo, price
// aur Google structured data seedha HTML mein de deta hai.
// Aam customers ke liye kuch nahi badalta. Kuch bhi gadbad ho to normal page chala jaata hai.

export const config = { matcher: '/product/:path*' };

const SITE_URL = 'https://www.zayrlaurent.in';
const SITE_NAME = 'Zayr Laurent';
const DEFAULT_API = 'https://api.zayrlaurent.in/api';

const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|facebookcatalog|whatsapp|telegram|twitter|linkedin|pinterest|discord|slack|skype|embedly|quora|vkshare|preview|lighthouse|inspectiontool/i;

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Markdown chinh (###, **, - ) hata kar saaf text — preview aur Google ke liye
const plain = s => String(s || '')
  .replace(/^\s{0,3}#{1,6}\s+/gm, '')
  .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, '')
  .replace(/(\*\*|__)(.+?)\1/g, '$2')
  .replace(/\s+/g, ' ')
  .trim();

const rupee = n => '₹' + Number(n || 0).toLocaleString('en-IN');

const cld = (src, t) =>
  src && src.includes('res.cloudinary.com') && src.includes('/image/upload/')
    ? src.replace('/image/upload/', `/image/upload/${t}/`)
    : src;

export function productHead(p) {
  const url = `${SITE_URL}/product/${encodeURIComponent(p.slug)}`;
  // Custom SEO title/description from the admin win; otherwise generate them
  const title = `${p.seoTitle || `${p.name}${p.material ? ` – ${p.material}` : ''}`} | ${SITE_NAME}`;
  const base = plain(p.description).slice(0, 5000) || `${p.name} by ${SITE_NAME}`;
  const desc = p.seoDescription || `${base.slice(0, 130).trimEnd()}${base.length > 130 ? '…' : ''} Price ${rupee(p.price)}.`;
  const images = (p.images?.length ? p.images : [p.image]).filter(Boolean);
  const share = cld(images[0], 'f_jpg,q_auto,c_fill,g_auto,w_1200,h_630') || `${SITE_URL}/logo.svg`;
  const inStock = p.stock > 0;

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      '@id': `${url}#product`,
      name: p.name,
      description: base,
      image: images.map(src => cld(src, 'f_auto,q_auto,c_limit,w_1200')),
      sku: p.sku || p.id,
      brand: { '@type': 'Brand', name: SITE_NAME },
      category: p.category,
      ...(p.material ? { material: p.material } : {}),
      offers: {
        '@type': 'Offer',
        url,
        priceCurrency: 'INR',
        price: p.price,
        availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
        seller: { '@type': 'Organization', name: SITE_NAME },
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_URL}/shop?category=${encodeURIComponent(p.category)}` },
        { '@type': 'ListItem', position: 3, name: p.name, item: url },
      ],
    },
  ];

  // JSON ke andar "</script>" na toote
  const ld = JSON.stringify(schema).replace(/</g, '\\u003c');

  return `<title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${esc(url)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${esc(share)}" />
    <meta property="og:type" content="product" />
    <meta property="product:price:amount" content="${esc(p.price)}" />
    <meta property="product:price:currency" content="INR" />
    <meta property="product:availability" content="${inStock ? 'in stock' : 'out of stock'}" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(desc)}" />
    <meta name="twitter:image" content="${esc(share)}" />
    <script type="application/ld+json" data-seo="page">${ld}</script>`;
}

export default async function middleware(request) {
  const ua = request.headers.get('user-agent') || '';
  if (!BOT_RE.test(ua)) return; // aam customer → normal React page

  try {
    const url = new URL(request.url);
    const slug = decodeURIComponent(url.pathname.split('/')[2] || '');
    if (!slug) return;

    const api = (globalThis.process?.env?.VITE_API_URL || DEFAULT_API).replace(/\/+$/, '');
    const signal = AbortSignal.timeout(4000); // Render so raha ho to zyada intezaar nahi

    const [productRes, shellRes] = await Promise.all([
      fetch(`${api}/products/${encodeURIComponent(slug)}`, { signal }),
      fetch(new URL('/index.html', url), { signal }),
    ]);
    if (!productRes.ok || !shellRes.ok) return;

    const product = await productRes.json();
    const shell = await shellRes.text();
    if (!shell.includes('<!--seo-->')) return;

    const html = shell.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, productHead(product));
    return new Response(html, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400',
      },
    });
  } catch {
    return; // koi bhi dikkat → normal page
  }
}
