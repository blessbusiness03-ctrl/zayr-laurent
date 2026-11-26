// ============================================================
//  Business ki jaankari — SIRF YAHAN badlein.
//  Ye Home page ke "Hamse Milein" section aur Google ke structured data,
//  dono mein ek saath use hoti hai.
//  ⚠ Abhi address/phone/email SAMPLE hain — asli details daal dein.
// ============================================================

export const SITE = {
  url: (import.meta.env.VITE_SITE_URL || 'https://www.zayrlaurent.in').replace(/\/+$/, ''),
  name: 'Zayr Laurent',
  legalName: 'Zayr Laurent Fine Jewellery',
  defaultTitle: 'Zayr Laurent | Gold, Diamond & Bridal Jewellery Online in India',
  description:
    'Handcrafted BIS hallmarked gold, certified diamond and kundan jewellery by Zayr Laurent — necklaces, rings, earrings and bangles. Bridal collection, lifetime exchange and complimentary insured shipping on orders above ₹25,000.',
  // Share preview (WhatsApp/Facebook) ki default photo — 1200×630
  defaultImage: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=1200&h=630&fit=crop&q=80',
  logo: '/logo.svg',
  locale: 'en_IN',

  contact: {
    phone: '+91 98765 43210',
    email: 'hello@zayrlaurent.com',
    street: '12, Zaveri Bazaar',
    city: 'Mumbai',
    region: 'Maharashtra',
    postalCode: '400002',
    country: 'IN',
    hoursText: 'Mon–Sun, 11:00 AM – 9:00 PM',
    hoursSchema: 'Mo-Su 11:00-21:00',
  },
};

export const absUrl = path => (/^https?:\/\//.test(path) ? path : `${SITE.url}${path.startsWith('/') ? '' : '/'}${path}`);
