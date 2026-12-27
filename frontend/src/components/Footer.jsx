import { topics } from '../pages/Policies.jsx';
import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import SocialContacts from './SocialContacts.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo />
          <p>Custom jewellery designed with you.</p>
          <SocialContacts />
        </div>
        <div>
          <h5>Shop</h5>
          <Link to="/#customise">Request a custom design</Link>
          <Link to="/shop">All jewellery</Link>
          <Link to="/cart">Your cart</Link>
        </div>
        <div>
          <Link to="/#about">About us</Link>
          <h5>Help</h5>
          {topics.map(t => <Link key={t} to={'/policies#' + t.toLowerCase()}>{t}</Link>)}
          <Link to="/track">Track Order</Link>
          <Link to="/#contact">Contact</Link>
        </div>
      </div>
      <p className="copyright">
        © 2026 Zayr Laurent. All rights reserved.
      </p>
    </footer>
  );
}
