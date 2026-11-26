import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="section page-top container center">
      <p className="eyebrow">404</p>
      <h2>Ye page nahi mila</h2>
      <Link to="/" className="btn btn-gold mt-20">Home par jaayein</Link>
    </section>
  );
}
