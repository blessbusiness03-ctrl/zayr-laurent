import { useEffect } from 'react';
import { SITE, absUrl } from './site.js';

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
  setMeta('property','og:image:alt',t);
  setMeta('name','twitter:image:alt',t);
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

export {productSchema} from "./public.js";
