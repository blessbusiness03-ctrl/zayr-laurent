import { useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../components/Reveal.jsx';
import ProductCard from '../components/ProductCard.jsx';
import SocialContacts from '../components/SocialContacts.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { Loader, ErrorBox } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../api/client.js';
import { useSEO, storeSchema } from '../seo/useSEO.js';
import { SITE } from '../seo/site.js';
import { rupee } from '../utils/format.js';

export default function Home() {
  useSEO({ fullTitle: SITE.defaultTitle, path: '/', jsonLd: [storeSchema()] });
  const products = useFetch(() => api.products(), []);
  const categories = useFetch(() => api.categories(), []);
  const pieces = products.data || [];
  const hero = pieces.find(p => p.featured && p.stock > 0) || pieces.find(p => p.stock > 0) || pieces[0];
  return <>
    <section className="boutique-hero"><div className="container boutique-grid">
      <div className="boutique-copy"><p className="eyebrow">The next era of everyday jewellery</p>
        <h1>Made to<br /><em>stand out.</em></h1>
        <p>Little details that make the whole look. Discover fashion jewellery for everyday plans, festive moments and thoughtful gifts.</p>
        <div className="hero-btns"><Link className="btn btn-gold" to="/shop">Explore Jewellery</Link><a className="btn btn-outline" href="#how-to-order">How to Order</a></div>
        <div className="boutique-note"><span>FROM OUR STORE TO YOU</span><p>Choose your favourites. Book directly with us.</p></div>
      </div>
      <div className="boutique-visual">
        {hero ? <Link to={'/product/' + hero.slug} className="boutique-photo"><ProductImage src={hero.image} alt={hero.name} width={1000} priority /><div className="boutique-caption"><div><small>IN THE SPOTLIGHT</small><h2>{hero.name}</h2></div><strong>{rupee(hero.price)}</strong></div></Link> : <div className="boutique-placeholder"><span aria-hidden="true">&#10023;</span><h2>A little sparkle<br />is on its way.</h2><p>Our collection will be available here soon.</p></div>}
        <span className="boutique-stamp">A little shine. An entirely new energy.</span>
      </div>
    </div></section>
    <section className="store-benefits"><div className="container"><span>Fashion jewellery</span><span>Order directly from our store</span><span>Prepaid orders only</span><Link to="/track">Track your order</Link></div></section>
    <section className="section" id="collections"><div className="container">
      <div className="edit-heading"><div><p className="eyebrow">Curate your own kind of shine</p><h2>Small details. Big energy.</h2></div><Link to="/shop" className="text-link">Shop all jewellery</Link></div>
      {categories.data?.some(c => c.productCount > 0) && <div className="category-pills"><Link to="/shop">All jewellery</Link>{categories.data.filter(c => c.productCount > 0).map(c => <Link key={c.id} to={'/shop?category=' + encodeURIComponent(c.id)}>{c.name}</Link>)}</div>}
      {products.loading ? <Loader /> : products.error ? <ErrorBox error={products.error} onRetry={products.reload} /> : pieces.length ? <div className="products-grid">{pieces.slice(0,8).map((p,i) => <ProductCard key={p.id} product={p} index={i} />)}</div> : <div className="empty-collection"><h3>New favourites are coming soon</h3><p>Check back for our latest jewellery collection.</p></div>}
    </div></section>
    <section className="brand-story" id="about"><div className="container"><p className="eyebrow">A finishing touch, for every version of you</p><h2>Dress up the everyday.</h2><p>From a simple everyday look to something a little more festive, find pieces you love wearing. Explore our collection, check the photos and details, and order your favourites right here.</p><Link to="/shop" className="btn btn-gold">Find Your Favourite</Link></div></section>
    <section className="section" id="how-to-order"><div className="container"><div className="section-head"><p className="eyebrow">A few simple steps</p><h2>Love it. Book it. Wear it.</h2></div><div className="booking-steps">{[['Choose your jewellery','Browse photos, prices, sizes and available stock.'],['Place your order','Add your favourites to the bag and enter your delivery address.'],['Keep track of it','Save your order ID, follow its status after payment confirmation.']].map(([title,copy]) => <div key={title}><h3>{title}</h3><p>{copy}</p></div>)}</div></div></section>
    <Contact />
  </>;
}

function Contact() {
  const toast = useToast();
  const empty = { name: '', phone: '', interest: '', message: '' };
  const [form, setForm] = useState(empty);
  const [sending, setSending] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setSending(true);
    try {
      await api.sendEnquiry(form);
      setForm(empty);
      toast('Thank you! Your enquiry has been received. We will get back to you.', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="section" id="contact">
      <div className="container contact">
        <Reveal className="contact-info">
          <p className="eyebrow">Get in Touch</p>
          <h2>A little help choosing?</h2><p>Ask about a product, size or an existing order. Leave your mobile number and we will get back to you.</p>
          <SocialContacts />
        </Reveal>
        <Reveal as="form" className="contact-form" onSubmit={submit}>
          <input aria-label="Full name" placeholder="Full name" value={form.name} onChange={set('name')} required />
          <input aria-label="Mobile number" type="tel" placeholder="Mobile number" value={form.phone} onChange={set('phone')} required />
          <select aria-label="Enquiry topic" value={form.interest} onChange={set('interest')} required>
            <option value="">What are you interested in?</option>
            <option>Product details</option>
            <option>Size and availability</option>
            <option>Order enquiry</option>
            <option>Other</option>
          </select>
          <textarea aria-label="Your message" rows="4" placeholder="Your message" value={form.message} onChange={set('message')} />
          <button className="btn btn-gold" disabled={sending}>{sending ? 'Sending…' : 'Send Enquiry'}</button>
        </Reveal>
      </div>
    </section>
  );
}
