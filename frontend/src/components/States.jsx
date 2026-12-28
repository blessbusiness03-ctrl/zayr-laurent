import { Link } from 'react-router-dom';
export function Loader({ text = 'Loading…' }) {
  return <div className="state" role="status"><span className="spinner" />{text}</div>;
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="state error" role="alert">
      <p>{error?.message || 'Something went wrong'}</p>
      {onRetry && <button className="btn btn-outline" onClick={onRetry}>Try Again</button>}
      <p><Link className="text-link" to="/#contact">Contact the store</Link></p>
    </div>
  );
}
