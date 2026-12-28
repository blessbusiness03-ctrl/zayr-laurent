import {measure} from '../analytics.js';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../api/client.js';

export default function CustomisePiece({ product, design, onRemove, configuration }) {
  const panel = useRef(null);
  const { hash, key, state } = useLocation();
  useEffect(() => {
    if (!product || hash !== '#customise') return;
    const element = panel.current;
    element.open = true;
    const frame = requestAnimationFrame(() => {
      element.querySelector('summary').focus({ preventScroll: true });
      element.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, key, product?.id]);
  const [note, setNote] = useState(product && typeof state?.signatureRequest === 'string' ? state.signatureRequest : '');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    if (!design && !note.trim()) { setError('Describe the change you would like.'); return; }
    setBusy(true); setError('');
    try {
      await api.sendEnquiry({
        design:configuration, name: fields.get('name'), phone: fields.get('phone'), interest: 'Jewellery customisation',
        message: [
          product ? product.name + ' (ID ' + product.id + ')' : design ? 'Design preview: ' + design : 'Original design',
          note.trim(),
          fields.get('budget') && 'Budget: INR ' + fields.get('budget'),
          fields.get('reference') && 'Reference: ' + fields.get('reference')
        ].filter(Boolean).join('\n'),
      });
      measure('custom_quote_request');setSent(true);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  const content = <>
    {sent ? <p role="status">Request received{product && <span> for {product.name}</span>}. We’ll contact you to confirm what’s possible, the price and delivery time before you order.</p> :
      <form onSubmit={submit}>
        {design && <p className="design-selection">{configuration?'Design':'Bracelet'} &middot; {design} <button type="button" onClick={onRemove}>Remove</button></p>}
        <label>{design ? 'Extra details (optional)' : 'Your customisation request'}
          <textarea className="input" rows="3" maxLength={420} value={note}
            placeholder={configuration ? 'Any additional preferences?' : design ? 'My wrist measures 16 cm.' : 'Could you make green bracelets for a 6-inch wrist?'}
            onChange={e => setNote(e.target.value)} required={!design} />
        </label>
        <div className="form-grid">
          <label>Budget in INR (optional)<input className="input" name="budget" type="number" min="1" max="99999999" placeholder="1500" /></label>
          <label>Reference link (optional)<input className="input" name="reference" type="url" maxLength={240} placeholder="https://..." /></label>
          <label>Your name<input name="name" className="input" autoComplete="name" required minLength={2} maxLength={80} /></label>
          <label>Mobile number<input name="phone" className="input" type="tel" autoComplete="tel-national" inputMode="numeric" pattern="[6-9][0-9]{9}" placeholder="10-digit number" required /></label>
        </div>
        {error && <p role="alert">{error}</p>}
        <details><summary>Keep this design note on this device</summary><p>Only the text of your design request is saved. Avoid personal details.</p>
        {['Save note','Restore note','Clear note'].map((label,i)=><button className="text-link" key={label} type="button" onClick={()=>{
          try{const k='zl-design-'+(product?.id||'custom');
          if(i===0)localStorage.setItem(k,note);else if(i===1)setNote(localStorage.getItem(k)||note);else localStorage.removeItem(k);
          }catch{setError('Device storage is unavailable.');}
        }}>{label} </button>)}</details>
        <button className="btn btn-gold" disabled={busy}>{busy ? 'Sending…' : 'Request a custom quote'}</button>
      </form>}
  </>;
  if (!product) return <div className="piece-studio">{content}</div>;
  return <details ref={panel} id="customise" className="piece-studio">
    <summary>Customise this piece</summary>
    {content}
  </details>;
}
