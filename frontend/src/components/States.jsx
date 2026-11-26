export function Loader({ text = 'Loading…' }) {
  return <div className="state"><span className="spinner" />{text}</div>;
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="state error">
      <p>{error?.message || 'Something went wrong'}</p>
      {onRetry && <button className="btn btn-outline" onClick={onRetry}>Try Again</button>}
    </div>
  );
}
