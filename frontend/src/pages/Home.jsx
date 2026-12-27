import { useSaved } from '../components/Saved.jsx';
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
import CustomisePiece from '../components/CustomisePiece.jsx';

export default function Home() {
  useSEO({ fullTitle: SITE.defaultTitle, path: '/', jsonLd: [storeSchema()] });
  const products = useFetch(() => api.products(), []);
  const categories = useFetch(() => api.categories(), []);
  const pieces = products.data || [];
  const recent = useSaved('zl-viewed');
  const live = pieces.filter(p => p.stock > 0);
  const hero = live.find(p => p.featured) || live[0];
  const occasions = [...new Set(live.flatMap(p => p.details?.occasions || []))];
  const groups = [
    ['Best sellers', live.filter(p => /^best ?seller$/i.test(p.tag))],
    ['New arrivals', live.slice(0,4)],
    ['Under \u20b9499', live.filter(p => p.price < 499)],
    ['Recently viewed', recent.map(id => live.find(p => p.id === id)).filter(Boolean)]
  ];
  return <>
    <section className="boutique-hero"><div className="container boutique-grid">
      <div className="boutique-copy"><p className="eyebrow">Zayr Laurent &middot; Custom jewellery</p>
        <h1>Your idea,<br /><em>made to wear.</em></h1>
        <p>A name pendant, earrings to match your outfit or a bracelet in your size. Tell us what you have in mind for a personal quote.</p>
        <div className="hero-btns">
          <a className="btn btn-gold" href="#customise">Design my jewellery</a>
          <a className="btn btn-outline" href="/shop">Shop now</a>
        </div>
      </div>
      <div className="boutique-visual">
        {hero ? (
          <Link to={'/product/' + hero.slug + '#customise'} className="boutique-photo">
            <ProductImage src={hero.image} alt="" width={1000} priority />
            <div className="boutique-caption">
              <small>Design inspiration</small>
              <h2>{hero.name.replace(/(\d+)-(?=piece)/ig, '$1\u2011')}</h2>
              <span>Customise this design <span aria-hidden="true">&rarr;</span></span>
            </div>
          </Link>
        ) : <div className="pearl-display" aria-hidden="true">
          {Array.from({ length: 31 }, (_, i) => <i key={i} style={{ transform: 'rotate(' + (i-15)*6 + 'deg)' }} />)}
          <b>&#10023;</b>
        </div>}
      </div>
    </div></section>
    <section className="container design-request" id="customise">
      <div>
        <p className="eyebrow">Custom jewellery</p>
        <h2>Start with your idea</h2>
        <p>Share your design, size and preferred finish. You can include a reference link or a date you need it by.</p>
        <p>We will contact you to discuss the details, price and delivery time before you decide. No payment is needed for a quote.</p>
      </div>
      <CustomisePiece />
    </section>
    <section className="section" id="collections"><div className="container">
      <div className="edit-heading"><div><h2>Designs to personalise</h2></div><Link to="/shop" className="text-link">View all designs</Link></div>
      {categories.data?.some(c => live.some(p => p.category === c.id)) && <div className="category-pills"><Link to="/shop">All jewellery</Link>{categories.data.filter(c => live.some(p => p.category === c.id)).map(c => <Link key={c.id} to={'/shop?category=' + encodeURIComponent(c.id)}>{c.name}</Link>)}</div>}
      {products.loading ? <Loader /> : products.error ? <ErrorBox error={products.error} onRetry={products.reload} /> : <>
        {groups.map(([title, items]) => items.length > 0 && <div key={title} className="design-group">
          <h3>{title}</h3>
          <div className="products-grid">{items.slice(0,4).map((p,i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
        </div>)}
        {!!occasions.length && <div className="design-group"><h3>Shop by occasion</h3><div className="category-pills">{occasions.map(o => <Link key={o} to={'/shop?q=' + encodeURIComponent(o)}>{o}</Link>)}</div></div>}
        {!live.length && <p>No ready-made pieces are available right now. <a href="#customise" className="text-link">Request a design</a></p>}
      </>}
    </div></section>
    <section className="container narrow studio-faq" id="about">
      <p className="eyebrow">Why Zayr Laurent</p>
      <h2>Love it. Shop it. Wear it.</h2>
      <p>Start with a sketch, a favourite colour or a piece from our collection. We discuss the design, fit and quote with you before you choose to order.</p>
      <details><summary>Can I request changes to an existing design?</summary>Select Customise on the piece and describe your changes. Include your budget and any reference link.</details>
      <details><summary>Does a quote reserve my jewellery?</summary>No. A request starts a conversation. Orders are prepaid and require payment verification.</details>
      <details><summary>How can I follow up?</summary>Use the contact form below with your design name or <Link className="text-link" to="/track">track an order</Link> using your order ID and mobile number.</details>
    </section>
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
