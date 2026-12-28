import { Link } from 'react-router-dom';
import { useSEO } from '../seo/useSEO.js';

export default function NotFound() {
  useSEO({ title: 'Page Not Found', noindex: true });
  return (
    <section className="section page-top container center">
      <p className="eyebrow">404</p>
      <h1 className="page-title">Page not found</h1>
      <Link to="/" className="btn btn-gold mt-20">Return Home</Link><p><Link className="text-link" to="/shop?search=1">Search designs</Link> · <Link to="/shop">All jewellery</Link></p>
    </section>
  );
}
