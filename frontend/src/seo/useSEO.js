import { useEffect } from 'react';
import { SITE, absUrl } from './site.js';
import { imgUrl } from '../utils/format.js';
import { stripMarkdown } from '../utils/richText.jsx';

// Har page apna title, description, canonical, share-preview tags aur structured data
// is hook se set karta hai. index.html mein inke default tags pehle se hain — yahan wahi update hote hain.

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (content === null || content === undefined || content === '') { el?.remove(); return; }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', String(content));
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!href) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

function setJsonLd(items) {
  document.head.querySelectorAll('script[data-seo="page"]').forEach(s => s.remove());
  for (const item of items) {
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.dataset.seo = 'page';
    s.textContent = JSON.stringify(item);
    document.head.appendChild(s);
  }
}

// Share photo: Cloudinary ho to 1200×630 crop; warna jaisa hai
const shareImage = src => {
  if (!src) return SITE.defaultImage;
  if (src.includes('res.cloudinary.com') && src.includes('/image/upload/')) {
    return src.replace('/image/upload/', '/image/upload/f_jpg,q_auto,c_fill,g_auto,w_1200,h_630/');
  }
  return absUrl(src);
};

export function applySEO({
  title,            // "Kundan Jhumka" → "Kundan Jhumka | Zayr Laurent"
  fullTitle,        // poora title khud dena ho to
  description = SITE.description,
  path,             // canonical path, jaise "/product/kundan-jhumka" (default: abhi ka path)
  image,
  type = 'website',
  noindex = false,
  product,          // { price, currency, availability }
  jsonLd = [],
}) {
  const t = fullTitle || (title ? `${title} | ${SITE.name}` : SITE.defaultTitle);
  const url = absUrl(path ?? window.location.pathname);
  const desc = description.length > 160 ? `${description.slice(0, 157).trimEnd()}…` : description;
  const img = shareImage(image);

  document.title = t;
  setMeta('name', 'description', desc);
  setMeta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large');
  setCanonical(noindex ? null : url);

  setMeta('property', 'og:title', t);
  setMeta('property', 'og:description', desc);
  setMeta('property', 'og:url', url);
  setMeta('property', 'og:image', img);
  setMeta('property', 'og:type', type);
  setMeta('name', 'twitter:title', t);
  setMeta('name', 'twitter:description', desc);
  setMeta('name', 'twitter:image', img);

  setMeta('property', 'product:price:amount', product?.price);
  setMeta('property', 'product:price:currency', product ? 'INR' : null);
  setMeta('property', 'product:availability', product?.availability);

  setJsonLd(jsonLd);
}

export function useSEO(options) {
  const key = JSON.stringify(options);
  useEffect(() => {
    applySEO(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

// ---------- Structured data (schema.org) ----------

export const breadcrumbSchema = items => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: it.name,
    item: absUrl(it.path),
  })),
});

export const storeSchema = () => {
  const c = SITE.contact;
  return {
    '@context': 'https://schema.org',
    '@type': 'JewelryStore',
    '@id': `${SITE.url}/#store`,
    name: SITE.name,
    legalName: SITE.legalName,
    url: `${SITE.url}/`,
    logo: absUrl(SITE.logo),
    image: SITE.defaultImage,
    description: SITE.description,
    telephone: c.phone,
    email: c.email,
    priceRange: '₹₹₹',
    currenciesAccepted: 'INR',
    paymentAccepted: 'Cash, UPI',
    openingHours: c.hoursSchema,
    address: {
      '@type': 'PostalAddress',
      streetAddress: c.street,
      addressLocality: c.city,
      addressRegion: c.region,
      postalCode: c.postalCode,
      addressCountry: c.country,
    },
  };
};

export const productSchema = p => {
  const url = absUrl(`/product/${p.slug}`);
  const images = (p.images?.length ? p.images : [p.image]).filter(Boolean).map(src => imgUrl(src, 1200));
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: p.name,
    description: stripMarkdown(p.description).slice(0, 5000) || `${p.name} — ${p.material}`,
    image: images,
    sku: p.sku || p.id,
    brand: { '@type': 'Brand', name: SITE.name },
    category: p.category,
    material: p.material || undefined,
    color: p.details?.colours?.length ? p.details.colours.join(', ') : undefined,
    ...(p.weight ? { weight: { '@type': 'QuantitativeValue', value: parseFloat(p.weight) || undefined, unitCode: 'GRM' } } : {}),
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'INR',
      price: p.price,
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: SITE.name },
    },
  };
};
