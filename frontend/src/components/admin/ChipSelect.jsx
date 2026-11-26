import { useState } from 'react';

// Multi-select chips (click to select / deselect) plus adding a custom option
export default function ChipSelect({ label, options, value = [], onChange, max = 12, placeholder = 'Add your own…' }) {
  const [custom, setCustom] = useState('');
  const selected = new Set(value);
  const extra = value.filter(v => !options.includes(v)); // also show custom-added options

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
          aria-label={`${label || 'Option'} — add your own`}
          onChange={e => setCustom(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }}
        />
        <button type="button" className="btn btn-outline btn-sm-pad" onClick={addCustom} disabled={!custom.trim()}>+ Add</button>
      </div>
    </div>
  );
}
