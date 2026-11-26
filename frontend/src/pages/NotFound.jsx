import { Link } from 'react-router-dom';
import { useSEO } from '../seo/useSEO.js';

export default function NotFound() {
  useSEO({ title: 'Page nahi mila', noindex: true });
  return (
    <section className="section page-top container center">
      <p className="eyebrow">404</p>
      <h1 className="page-title">Ye page nahi mila</h1>
      <Link to="/" className="btn btn-gold mt-20">Home par jaayein</Link>
    </section>
  );
}
