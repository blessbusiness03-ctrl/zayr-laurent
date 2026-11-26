export default function QtyControl({ value, onChange, max = 10 }) {
  return (
    <div className="qty">
      <button type="button" onClick={() => onChange(value - 1)} aria-label="Kam karein">−</button>
      <span>{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Badhayein">+</button>
    </div>
  );
}
