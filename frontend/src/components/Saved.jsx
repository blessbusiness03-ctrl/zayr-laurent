import {measure} from '../analytics.js';
import { useSyncExternalStore } from 'react';

function subscribe(fn) {
  window.addEventListener('storage', fn);
  window.addEventListener('designs', fn);
  return () => {
    window.removeEventListener('storage', fn);
    window.removeEventListener('designs', fn);
  };
}
function read(key) {
  try { return localStorage.getItem(key) || '[]'; } catch { return '[]'; }
}
function ids(raw) {
  try { const data = JSON.parse(raw); return Array.isArray(data) ? data : []; } catch { return []; }
}
function write(key, values) {
  try { localStorage.setItem(key, JSON.stringify(values)); }
  catch { return false; }
  window.dispatchEvent(new Event('designs'));
  return true;
}
export function remember(id) {
  write('zl-viewed', [id, ...ids(read('zl-viewed')).filter(i => i !== id)].slice(0, 8));
}
export function useSaved(key = 'zl-wishlist') {
  return ids(useSyncExternalStore(subscribe, () => read(key), () => '[]'));
}
export function Heart({ product }) {
  const saved = useSaved();
  const active = saved.includes(product.id);
  return <button type="button" className="save-design" aria-label={'Save ' + product.name} aria-pressed={active}
    onClick={() => {
      if (!write('zl-wishlist', active ? saved.filter(i => i !== product.id) : [...saved, product.id]))
        window.alert('Enable browser storage to save designs.');else if(!active)measure('add_to_wishlist',[product]);
    }}>{active ? <>&#9829;</> : <>&#9825;</>}</button>;
}
