const instagram = (import.meta.env.VITE_INSTAGRAM_HANDLE || 'crystal.bloom012').trim().replace(/^@/, '');
const whatsapp = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/[\s()+-]/g, '');

function facebookPage(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && ['facebook.com', 'www.facebook.com', 'm.facebook.com'].includes(url.hostname) && url.pathname !== '/') return url.href;
  } catch { /* No configured page. */ }
  return '';
}

const contacts = [
  { name: 'Instagram', label: '@' + instagram, href: /^[\w.]{1,30}$/.test(instagram) && 'https://www.instagram.com/' + instagram + '/' },
  { name: 'WhatsApp', label: 'Chat with us', href: /^[1-9]\d{7,14}$/.test(whatsapp) && 'https://wa.me/' + whatsapp },
  { name: 'Facebook', label: 'Visit our page', href: facebookPage(import.meta.env.VITE_FACEBOOK_PAGE) },
].filter(contact => contact.href);

export default function SocialContacts() {
  if (!contacts.length) return null;
  return <nav className="social-contacts" aria-label="Store social accounts">
    {contacts.map(({ name, label, href }) =>
      <a key={name} href={href} target="_blank" rel="noopener noreferrer">
        <strong>{name}</strong> <span>{label}</span>
      </a>
    )}
  </nav>;
}
