import { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useCart } from '../context/CartContext.jsx';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/custom-jewellery', label: 'Customise' },
  { to: '/shop', label: 'Shop' },
  {to:'/guides',label:'Guides'},{to:'/about',label:'Our Story'},
  { to: '/track', label: 'Track Order' },
  { to: '/contact', label: 'Contact' },
];

export default function Header() {
  const { count, openDrawer } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const close = () => setMenuOpen(false);

  return (
    <header className={`header ${scrolled ? 'scrolled' : ''}`}>
      <div className="container nav">
        <Logo onClick={close} />

        <nav className={`menu ${menuOpen ? 'open' : ''}`}>
          {links.map(l =>
            l.to.includes('#') ? (
              <Link key={l.to} to={l.to} onClick={close}>{l.label}</Link>
            ) : (
              <NavLink key={l.to} to={l.to} end={l.end} onClick={close}>{l.label}</NavLink>
            )
          )}
        </nav>

        <div className="nav-actions">
          <Link className="icon-btn" to="/shop?search=1" aria-label="Search designs" onClick={close}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>
          </Link>
          <Link className="icon-btn saved-link" to="/shop?saved=1" aria-label="Wishlist" onClick={close}>&#9825;</Link>
          <button className="icon-btn" onClick={openDrawer} aria-label={`Cart (${count} items)`}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M6 7h12l-1 13H7L6 7z" /><path d="M9 7a3 3 0 0 1 6 0" />
            </svg>
            {count > 0 && <span className="cart-count">{count}</span>}
          </button>
          <button className={`icon-btn hamburger ${menuOpen ? 'active' : ''}`} onClick={() => setMenuOpen(o => !o)} aria-label="Menu">
            <span /><span /><span />
          </button>
        </div>
      </div>
      {menuOpen && <div className="overlay show" onClick={close} />}
    </header>
  );
}
