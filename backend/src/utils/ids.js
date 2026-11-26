import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 0/O, 1/I hataye taaki padhne mein galti na ho

function randomCode(len) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

// Example: ZL261125-K7QM (tareekh India ke time se)
export function newOrderId() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', year: '2-digit', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const get = t => parts.find(p => p.type === t).value;
  return `ZL${get('year')}${get('month')}${get('day')}-${randomCode(4)}`;
}

export const newId = () => crypto.randomUUID();
export const newProductId = () => `p-${crypto.randomBytes(5).toString('hex')}`;
