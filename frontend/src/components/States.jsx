export function Loader({ text = 'Load ho raha hai…' }) {
  return <div className="state"><span className="spinner" />{text}</div>;
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="state error">
      <p>{error?.message || 'Kuch gadbad ho gayi'}</p>
      {onRetry && <button className="btn btn-outline" onClick={onRetry}>Dobara koshish karein</button>}
    </div>
  );
}
