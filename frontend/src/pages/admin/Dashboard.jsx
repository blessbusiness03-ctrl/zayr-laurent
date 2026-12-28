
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
    const t = setInterval(load, 30000); // refresh every 30 seconds
    return () => clearInterval(t);
  }, [adminKey, handleError]);

  if (error && !s) return <ErrorBox error={error} />;
  if (!s) return <Loader />;

  return (
    <>
      <div className="page-head">
        <div><h1>Dashboard</h1><p className="muted-sm">Your store at a glance</p><Link to="/admin/content">Business details and policies</Link></div>
      </div>

      <div className="kpis">
        <Kpi label="Today's Orders" value={s.todayOrders} />
        <Kpi label="Pending (new)" value={s.byStatus.pending} accent={s.byStatus.pending > 0} to="/admin/orders?status=pending" />
        <Kpi label="Total Revenue" value={rupee(s.revenue)} hint="Excludes cancelled orders" />
        <Kpi label="Live Products"value={`${s.products.live} / ${s.products.total}`} hint={`${s.products.draft} draft`} to="/admin/products" />
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head"><h3>Recent Orders</h3><Link to="/admin/orders">View all →</Link></div>
          {s.recentOrders.length === 0 ? <p className="muted-sm empty-line">No orders yet.</p> : (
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
          <div className="card-head"><h3>Low Stock</h3><Link to="/admin/products?status=low">View stock →</Link></div>
          {s.lowStock.length === 0 ? <p className="muted-sm empty-line">All products are well stocked ✓</p> : (
            <ul className="list">
              {s.lowStock.map(p => (
                <li key={p.id}>
                  <Link to={`/admin/products/${p.id}`} className="list-prod">
                    <span className="mini-thumb">{p.image && <img src={p.image} alt="" />}</span>
                    <strong>{p.name}</strong>
                  </Link>
                  <span className={`stock-pill ${p.stock === 0 ? 'out' : 'low'}`}>{p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head"><h3>Orders by Status</h3></div>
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
          <div className="card-head"><h3>Quick Actions</h3></div>
          <Link to="/admin/products/new" className="quick-link">＋ Add a new product</Link>
          <Link to="/admin/categories" className="quick-link">▦ Create a category</Link>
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
