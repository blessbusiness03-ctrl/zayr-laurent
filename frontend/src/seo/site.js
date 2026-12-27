// Store identity and default sharing metadata.
export const SITE = {
  url: (import.meta.env.VITE_SITE_URL || 'https://www.zayrlaurent.in').replace(/\/+$/, ''),
  name: 'Zayr Laurent',
  legalName: import.meta.env.VITE_BUSINESS_NAME || undefined,
  defaultTitle: 'Zayr Laurent | Custom Jewellery & Personalised Designs',
  description: 'Request a custom jewellery quote from Zayr Laurent. Share your own idea or personalise a design from our collection.',
  // Share preview (WhatsApp/Facebook) ki default photo — 1200×630
  defaultImage: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=1200&h=630&fit=crop&q=80',
  logo: '/logo.svg',
  locale: 'en_IN',


};

export const absUrl = path => (/^https?:\/\//.test(path) ? path : `${SITE.url}${path.startsWith('/') ? '' : '/'}${path}`);
