// Store identity and default sharing metadata.
export const SITE = {
  url: (import.meta.env.VITE_SITE_URL || 'https://www.zayrlaurent.in').replace(/\/+$/, ''),
  name: 'Zayr Laurent',
  legalName: 'Zayr Laurent Fashion Jewellery',
  defaultTitle: 'Zayr Laurent | Fashion Jewellery & Accessories Online',
  description: 'Discover fashion jewellery at Zayr Laurent. Browse photos, prices and available designs, order directly online and track your prepaid order.',
  // Share preview (WhatsApp/Facebook) ki default photo — 1200×630
  defaultImage: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=1200&h=630&fit=crop&q=80',
  logo: '/logo.svg',
  locale: 'en_IN',


};

export const absUrl = path => (/^https?:\/\//.test(path) ? path : `${SITE.url}${path.startsWith('/') ? '' : '/'}${path}`);
