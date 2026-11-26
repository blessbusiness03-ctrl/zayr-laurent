import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext.jsx';
import { LogoMark } from '../../components/Logo.jsx';
import { Loader } from '../../components/States.jsx';
import { useSEO } from '../../seo/useSEO.js';
import '../../styles/admin.css';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: '◈', end: true },
  { to: '/admin/orders', label: 'Orders', icon: '▤' },
  { to: '/admin/products', label: 'Products', icon: '◆' },
  { to: '/admin/categories', label: 'Categories', icon: '▦' },
  { to: '/admin/enquiries', label: 'Enquiries', icon: '✉' },
];

export default function AdminLayout() {
  useSEO({ title: 'Admin', noindex: true });
  const { status, logout } = useAdmin();
  const [navOpen, setNavOpen] = useState(false);

  if (status === 'checking') return <div className="admin-shell center-screen"><Loader text="Login check ho raha hai…" /></div>;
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
          <a href="/" target="_blank" rel="noreferrer">↗ Store dekhein</a>
          <button onClick={logout}>⎋ Logout</button>
        </div>
      </aside>
      {navOpen && <div className="admin-scrim" onClick={() => setNavOpen(false)} />}

      <div className="admin-main">
        <header className="admin-topbar">
          <button className="admin-burger" onClick={() => setNavOpen(true)} aria-label="Menu">☰</button>
          <span className="admin-topbar-title">Admin Panel</span>
          <Link to="/admin/products/new" className="btn btn-gold btn-sm-pad">+ Naya Product</Link>
        </header>
        <div className="admin-content">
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
        <h2>Admin Login</h2>
        <p className="muted-sm">backend/.env file mein <code>ADMIN_KEY=</code> ke aage wali value daalein.</p>
        {error && <div className="alert">{error}</div>}
        <input className="input" type="password" value={key} onChange={e => setKey(e.target.value)} placeholder="Admin key" autoFocus required />
        <button className="btn btn-gold btn-block" disabled={busy}>{busy ? 'Check ho raha hai…' : 'Login'}</button>
        <Link to="/" className="btn-link">← Store par wapas</Link>
      </form>
    </div>
  );
}
