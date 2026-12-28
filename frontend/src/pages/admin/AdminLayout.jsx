import { api } from '../../api/client.js';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext.jsx';
import { LogoMark } from '../../components/Logo.jsx';
import { Loader } from '../../components/States.jsx';
import { useSEO } from '../../seo/useSEO.js';
import '../../styles/admin.css';

const NAV = [
  {to:'/admin/approvals',label:'Product approvals',icon:'A'},
  {to:'/admin/seo',label:'SEO manager',icon:'S'},
  {to:'/admin/content',label:'Website content',icon:'C'},
  { to: '/admin/payments', label: 'Payments', icon: '₹' },
  { to: '/admin', label: 'Dashboard', icon: '◈', end: true },
  { to: '/admin/orders', label: 'Orders', icon: '▤' },
  { to: '/admin/products', label: 'Products', icon: '◆' },
  { to: '/admin/categories', label: 'Categories', icon: '▦' },
  { to: '/admin/reviews', label: 'Reviews', icon: '\u2605' },
  { to: '/admin/enquiries', label: 'Enquiries', icon: '✉' },
];

export default function AdminLayout() {
  useSEO({ title: 'Admin', noindex: true });
  const { status, logout } = useAdmin();
  const [navOpen, setNavOpen] = useState(false);

  if (status === 'checking') return <div className="admin-shell center-screen"><Loader text="Verifying your session…" /></div>;
  if (status !== 'in') return <AdminLogin />;

  return (
    <div className="admin-shell">
      <aside className={`admin-side ${navOpen ? 'open' : ''}`}>
        <Link to="/admin" className="admin-brand" onClick={() => setNavOpen(false)}>
          <LogoMark />
          <span><b>Zayr Laurent</b><small>Admin</small></span>
        </Link>
        <nav>
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setNavOpen(false)}>
              <span className="nav-icon">{n.icon}</span>{n.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-side-foot">
          <a href="/" target="_blank" rel="noreferrer">↗ View Store</a>
          <button onClick={logout}>⎋ Log Out</button>
        </div>
      </aside>
      {navOpen && <div className="admin-scrim" onClick={() => setNavOpen(false)} />}

      <div className="admin-main">
        <header className="admin-topbar">
          <button className="admin-burger" onClick={() => setNavOpen(true)} aria-label="Menu">☰</button>
          <span className="admin-topbar-title">Admin Panel</span>
          <Link to="/admin/products/new" className="btn btn-gold btn-sm-pad">+ New Product</Link>
        </header>
        <div className="admin-content">
          <PaymentAlerts />
          <Outlet />
        </div>
      </div>
    </div>
  );
}

function AdminLogin() {
  const { login } = useAdmin();
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await login(key.trim()); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="admin-shell center-screen">
      <form className="admin-login-card" onSubmit={submit}>
        <LogoMark className="login-mark" />
        <h2>Admin Sign In</h2>
        <p className="muted-sm">Enter the value set for <code>ADMIN_KEY=</code> in your backend/.env file.</p>
        {error && <div className="alert">{error}</div>}
        <input className="input" type="password" value={key} onChange={e => setKey(e.target.value)} placeholder="Admin key" autoFocus required />
        <button className="btn btn-gold btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign In'}</button>
        <Link to="/" className="btn-link">← Back to Store</Link>
      </form>
    </div>
  );
}

function PaymentAlerts() {
  const { adminKey } = useAdmin();
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    let timer;
    async function refresh() {
      try {
        const list = await api.admin.orders(adminKey, { paymentStatus: 'verification_pending' });
        if (active) setCount(list.filter(order => order.status === 'pending').length);
      } catch { /* Keep the last known count during network outages. */ }
      if (active) timer = setTimeout(refresh, 15000);
    }
    refresh();
    return () => { active = false; clearTimeout(timer); };
  }, [adminKey]);
  return <div role="status">{count > 0 && <p className="notice mb-20">
    <Link className="text-link" to="/admin/payments?paymentStatus=verification_pending">{count} UPI payment reference(s) to verify</Link>
    {' '}Check the bank credit before approving.
  </p>}</div>;
}
