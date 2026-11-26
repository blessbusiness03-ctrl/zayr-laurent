import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useAdmin } from '../../context/AdminContext.jsx';
import { Loader, ErrorBox } from '../../components/States.jsx';
import { rupee, formatDate, STATUS_LABELS } from '../../utils/format.js';

export default function Dashboard() {
  const { adminKey, handleError } = useAdmin();
  const [s, setS] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = () => api.admin.stats(adminKey).then(d => { setS(d); setError(null); }).catch(e => setError(handleError(e)));
    load();
    const t = setInterval(load, 30000); // har 30 second naya data
    return () => clearInterval(t);
  }, [adminKey, handleError]);

  if (error && !s) return <ErrorBox error={error} />;
  if (!s) return <Loader />;

  return (
    <>
      <div className="page-head">
        <div><h1>Dashboard</h1><p className="muted-sm">Aapki dukaan ka haal ek nazar mein</p></div>
      </div>

      <div className="kpis">
        <Kpi label="Aaj ke orders" value={s.todayOrders} />
        <Kpi label="Pending (naye)" value={s.byStatus.pending} accent={s.byStatus.pending > 0} to="/admin/orders?status=pending" />
        <Kpi label="Kul revenue" value={rupee(s.revenue)} hint="Cancelled orders ke bina" />
        <Kpi label="Live products" value={`${s.products.live} / ${s.products.total}`} hint={`${s.products.draft} draft`} to="/admin/products" />
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head"><h3>Haal ke orders</h3><Link to="/admin/orders">Sab dekhein →</Link></div>
          {s.recentOrders.length === 0 ? <p className="muted-sm empty-line">Abhi koi order nahi aaya.</p> : (
            <ul className="list">
              {s.recentOrders.map(o => (
                <li key={o.id}>
                  <div><strong>{o.id}</strong><small>{o.name} · {formatDate(o.createdAt)}</small></div>
                  <div className="list-right"><span>{rupee(o.total)}</span><span className={`status-badge s-${o.status}`}>{STATUS_LABELS[o.status]}</span></div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head"><h3>Kam stock</h3><Link to="/admin/products?status=low">Stock dekhein →</Link></div>
          {s.lowStock.length === 0 ? <p className="muted-sm empty-line">Sab products mein kaafi stock hai ✓</p> : (
            <ul className="list">
              {s.lowStock.map(p => (
                <li key={p.id}>
                  <Link to={`/admin/products/${p.id}`} className="list-prod">
                    <span className="mini-thumb">{p.image && <img src={p.image} alt="" />}</span>
                    <strong>{p.name}</strong>
                  </Link>
                  <span className={`stock-pill ${p.stock === 0 ? 'out' : 'low'}`}>{p.stock === 0 ? 'Khatam' : `${p.stock} bache`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head"><h3>Orders ka status</h3></div>
          <div className="status-bars">
            {Object.entries(s.byStatus).map(([k, n]) => (
              <div key={k} className="status-bar">
                <span className={`status-badge s-${k}`}>{STATUS_LABELS[k]}</span>
                <div className="bar"><span style={{ width: `${s.totalOrders ? (n / s.totalOrders) * 100 : 0}%` }} /></div>
                <b>{n}</b>
              </div>
            ))}
          </div>
        </section>

        <section className="card quick">
          <div className="card-head"><h3>Jaldi kaam</h3></div>
          <Link to="/admin/products/new" className="quick-link">＋ Naya product jodein</Link>
          <Link to="/admin/categories" className="quick-link">▦ Category banayein</Link>
          <Link to="/admin/enquiries" className="quick-link">✉ Enquiries ({s.newEnquiries})</Link>
        </section>
      </div>
    </>
  );
}

function Kpi({ label, value, hint, accent, to }) {
  const body = (
    <>
      <small>{label}</small>
      <strong>{value}</strong>
      {hint && <span className="muted-sm">{hint}</span>}
    </>
  );
  return to
    ? <Link to={to} className={`kpi ${accent ? 'accent' : ''}`}>{body}</Link>
    : <div className={`kpi ${accent ? 'accent' : ''}`}>{body}</div>;
}
