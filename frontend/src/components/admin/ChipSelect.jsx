import { useState } from 'react';

// Kai options mein se chunna (click = chuna / hataya) + apna option likh kar jodna
export default function ChipSelect({ label, options, value = [], onChange, max = 12, placeholder = 'Apna likhein…' }) {
  const [custom, setCustom] = useState('');
  const selected = new Set(value);
  const extra = value.filter(v => !options.includes(v)); // khud jode gaye options bhi dikhein

  const toggle = opt => {
    if (selected.has(opt)) onChange(value.filter(v => v !== opt));
    else if (value.length < max) onChange([...value, opt]);
  };

  const addCustom = () => {
    const v = custom.trim();
    if (!v || selected.has(v) || value.length >= max) return;
    onChange([...value, v.slice(0, 40)]);
    setCustom('');
  };

  return (
    <div className="chip-select" role="group" aria-label={label}>
      {label && <span className="field-label">{label}</span>}
      <div className="chip-row">
        {[...options, ...extra].map(opt => (
          <button
            type="button"
            key={opt}
            className={`chip sm ${selected.has(opt) ? 'active' : ''}`}
            aria-pressed={selected.has(opt)}
            onClick={() => toggle(opt)}
          >
            {selected.has(opt) ? '✓ ' : ''}{opt}
          </button>
        ))}
      </div>
      <div className="chip-add">
        <input
          className="input"
          value={custom}
          placeholder={placeholder}
          aria-label={`${label || 'Option'} — apna likhein`}
          onChange={e => setCustom(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }}
        />
        <button type="button" className="btn btn-outline btn-sm-pad" onClick={addCustom} disabled={!custom.trim()}>+ Jodein</button>
      </div>
    </div>
  );
}
