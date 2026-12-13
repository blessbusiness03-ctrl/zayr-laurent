import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../api/client.js';

const ideas = {
  Finish: 'Which colour or finish would you like?',
  Fit: 'What size or length would suit you?',
  Personalisation: 'What initials, charm or detail would you like?',
  Other: 'Describe the change you have in mind.',
};

export default function CustomisePiece({ product }) {
  const panel = useRef(null);
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash !== '#customise') return;
    const element = panel.current;
    element.open = true;
    const frame = requestAnimationFrame(() => {
      element.querySelector('summary').focus({ preventScroll: true });
      element.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, key, product.id]);
  const [kind, choose] = useState('Finish');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    if (!note.trim()) { setError('Describe the change you would like.'); return; }
    setBusy(true); setError('');
    try {
      await api.sendEnquiry({
        name: fields.get('name'), phone: fields.get('phone'), interest: 'Jewellery customisation',
        message: [product.name, 'Product ID: ' + product.id, kind + ': ' + note.trim()].join('\n'),
      });
      setSent(true);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <details ref={panel} id="customise" className="piece-studio">
    <summary>Customise this piece</summary>
    {sent ? <p role="status">Request received for {product.name}. We’ll contact you to confirm what’s possible, the price and delivery time before you order.</p> :
      <form onSubmit={submit}>
        <fieldset><legend>What would you like to change?</legend>
          <div className="studio-options">{Object.keys(ideas).map(option =>
            <button key={option} type="button" aria-pressed={kind === option} onClick={() => choose(option)}>{option}</button>
          )}</div>
        </fieldset>
        <label>{ideas[kind]}<textarea className="input" rows="3" maxLength={600} value={note} onChange={e => setNote(e.target.value)} required /></label>
        <div className="form-grid">
          <label>Your name<input name="name" className="input" autoComplete="name" required minLength={2} maxLength={80} /></label>
          <label>Mobile number<input name="phone" className="input" type="tel" autoComplete="tel-national" inputMode="numeric" pattern="[6-9][0-9]{9}" placeholder="10-digit number" required /></label>
        </div>
        <p>We’ll check your design and quote the final price before you pay.</p>
        {error && <p role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Request a custom quote'}</button>
      </form>}
  </details>;
}
