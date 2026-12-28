import {homeTitle,intro} from './public.js';
// Store identity and default sharing metadata.
export const SITE = {
  url: (import.meta.env.VITE_SITE_URL || 'https://www.zayrlaurent.in').replace(/\/+$/, ''),
  name: 'Zayr Laurent',
  legalName: import.meta.env.VITE_BUSINESS_NAME || undefined,
  defaultTitle: homeTitle+' | Zayr Laurent',
  description: intro,
  // Share preview (WhatsApp/Facebook) ki default photo — 1200×630
  defaultImage: 'https://www.zayrlaurent.in/logo.svg',
  logo: '/logo.svg',
  locale: 'en_IN',


};

export const absUrl = path => (/^https?:\/\//.test(path) ? path : `${SITE.url}${path.startsWith('/') ? '' : '/'}${path}`);
