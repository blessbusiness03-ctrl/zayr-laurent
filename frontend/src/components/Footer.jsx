import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import SocialContacts from './SocialContacts.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo />
          <p>Fashion jewellery for your everyday sparkle.</p>
          <SocialContacts />
        </div>
        <div>
          <h5>Shop</h5>
          <Link to="/shop?category=necklace">Necklaces</Link>
          <Link to="/shop?category=ring">Rings</Link>
          <Link to="/shop?category=earring">Earrings</Link>
          <Link to="/shop?category=bangle">Bangles</Link>
        </div>
        <div>
          <h5>Help</h5>
          <Link to="/track">Track Order</Link>
          <Link to="/#contact">Contact</Link>
          <Link to="/#about">About Us</Link>
        </div>
      </div>
      <p className="copyright">
        © 2026 Zayr Laurent. All rights reserved.
        <span className="sep">·</span>
        <Link to="/admin" className="admin-link">Seller Login</Link>
      </p>
    </footer>
  );
}
