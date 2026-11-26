export default function Switch({ checked, onChange, label, disabled }) {
  return (
    <label className={`switch ${disabled ? 'disabled' : ''}`}>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} disabled={disabled} />
      <span className="track"><span className="knob" /></span>
      {label && <span className="switch-label">{label}</span>}
    </label>
  );
}
