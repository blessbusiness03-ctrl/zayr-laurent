import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 0/O, 1/I hataye taaki padhne mein galti na ho

function randomCode(len) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

// Example: ZL261125-K7QM
export function newOrderId(existing) {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  let id;
  do { id = `ZL${ymd}-${randomCode(4)}`; } while (existing.has(id));
  return id;
}

export const newId = () => crypto.randomUUID();
