import { useState } from 'react';
import { useSettings } from '../context/SettingsContext.jsx';
import { estimateTotals, rupee } from '../utils/format.js';

let areas = {};
try {
  const configured = JSON.parse(import.meta.env.VITE_DELIVERY_AREAS || '{}');
  if (configured && typeof configured === 'object' && !Array.isArray(configured)) areas = configured;
} catch { console.error('Invalid delivery configuration'); }
export function delivery(pin) {
  if (!/^[1-9]\d{5}$/.test(pin)) return { invalid: true };
  if (!Object.keys(areas).length) return {};
  return areas[pin] || { unsupported: true };
}
export default function Delivery({ price }) {
  const [pin, setPin] = useState('');
  const [checked, setChecked] = useState('');
  const settings = useSettings();
  const area = delivery(checked);
  const totals = estimateTotals(price, settings);
  return <div className="delivery">
    {settings.payments && <div className="cost-preview"><strong>Estimated total {rupee(totals.total)}</strong><br/>Items {rupee(price)} &middot; GST {rupee(totals.gst)} &middot; Shipping {rupee(totals.shipping)}<br/><small>For this selection. Checkout uses your full bag.</small></div>}
    <label>Delivery PIN code<input className="input" inputMode="numeric" maxLength={6} value={pin}
      onChange={e => { setPin(e.target.value); setChecked(''); }} /></label>
    <button className="btn btn-outline" onClick={() => setChecked(pin || ' ')}>Check</button>
    <p role="status">{checked && (area.invalid ? 'Enter a valid six-digit PIN.' : area.unsupported ? 'Delivery is unavailable here.' :
      (area.estimate || 'Contact us to confirm delivery coverage and timing.') + (settings.payments ? ' Estimated shipping ' + rupee(totals.shipping) + ', GST ' + rupee(totals.gst) + '.' : '') + ' Prepaid only.')}</p>
  </div>;
}
