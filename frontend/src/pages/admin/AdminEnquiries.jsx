import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import { useAdmin } from '../../context/AdminContext.jsx';
import { Loader, ErrorBox } from '../../components/States.jsx';
import { formatDate } from '../../utils/format.js';

export default function AdminEnquiries() {
  const { adminKey, handleError } = useAdmin();
  const [list, setList] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    api.admin.enquiries(adminKey).then(setList).catch(e => setError(handleError(e)));
  }, [adminKey, handleError]);
  useEffect(() => { load(); }, [load]);

  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!list) return <Loader />;

  return (
    <>
      <div className="page-head">
        <div><h1>Enquiries</h1><p className="muted-sm">Bookings, customisation requests and customer messages</p></div>
        <button className="btn btn-outline btn-sm-pad" onClick={load}>↻ Refresh</button>
      </div>
      {list.length === 0 ? <div className="card state">No enquiries yet.</div> : (
        <div className="enq-list">
          {list.map(e => (
            <div className="card enq" key={e.id}>
              <div className="enq-head">
                <div><strong>{e.name}</strong> <span className="chip sm static">{e.interest || 'General'}</span></div>
                <small className="muted-sm">{formatDate(e.createdAt)}</small>
              </div>
              {e.message && <p style={{ whiteSpace: 'pre-line' }}>{e.message}</p>}
              <div className="row-actions">
                <a className="btn-sm" href={`tel:${e.phone}`}>📞 {e.phone}</a>
                <a className="btn-sm" href={`https://wa.me/91${e.phone}`} target="_blank" rel="noreferrer">WhatsApp</a>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
