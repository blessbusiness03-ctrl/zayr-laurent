import { Heart, useSaved } from '../components/Saved.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../components/Reveal.jsx';
import SocialContacts from '../components/SocialContacts.jsx';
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
  const pieces = products.data || [];
  const live = pieces.filter(p => p.stock > 0);
  const recent = useSaved('zl-viewed');
  const occasions = [...new Set(live.flatMap(p => p.details?.occasions || []))];
  const featured = live.find(p => p.slug === 'golden-royale-2-piece-bracelet-set');
  return <>
    <section className="studio-hero" aria-labelledby="studio-title">
      <img src="/golden-royale.webp" alt="Golden Royale beaded bracelets worn as a pair" fetchpriority="high" />
      <div className="studio-copy">
        <p className="eyebrow">Custom jewellery</p>
        <h1 id="studio-title">Made to match<br /><em>your outfit.</em></h1>
        <p>Share a link to your outfit. We will suggest bead colours and a finish to go with it.</p>
        <div className="hero-btns">
          <a className="btn" href="#customise">Request a custom design</a>
          <Link className="studio-shop" to="/shop">Shop all jewellery</Link>
        </div>
      </div>
      {featured && <Link className="worn-link" to={'/product/' + featured.slug}>Golden Royale bracelets &nearr;</Link>}
    </section>
    <section className="container lookbook" id="collections">
      <div className="edit-heading"><h2>Designs to customise</h2><Link to="/shop" className="text-link">View all</Link></div>
      {products.loading ? <Loader /> : products.error ? <ErrorBox error={products.error} onRetry={products.reload} /> :
        <div className="looks">{live.slice(0,4).map(p => (
          <article key={p.id}>
            <Heart product={p} />
            <Link to={'/product/' + p.slug}>
              <ProductImage src={p.images?.[3] && p.id === featured?.id ? p.images[3] : p.image} alt={p.name} width={960} />
              <h3>{p.name}</h3>
            </Link>
            <div><span>As shown &middot; &#8377;{Number(p.price).toLocaleString('en-IN')}</span>
              <Link className="text-link" to={'/product/' + p.slug + '#customise'}>Customise &rarr;</Link>
            </div>
          </article>
        ))}</div>}
      {live.length > 0 && <nav className="look-links" aria-label="More designs">
        {live.some(p => p.price < 499) && <Link to="/shop?edit=budget">Under &#8377;499</Link>}
        {live.some(p => /^best ?seller$/i.test(p.tag)) && <Link to="/shop?edit=best">Best sellers</Link>}
        {recent.some(id => live.some(p => p.id === id)) && <Link to="/shop?edit=recent">Recently viewed</Link>}
        {occasions.map(o => <Link key={o} to={'/shop?q=' + encodeURIComponent(o)}>{o}</Link>)}
      </nav>}
      {!products.loading && !products.error && !live.length && <a href="#customise" className="text-link">Start with your own design</a>}
    </section>
    <section className="container design-request" id="customise">
      <div>
        <p className="eyebrow">Personal requests</p>
        <h2>What would you like us to make?</h2>
        <p>Tell us the piece, colour and size. If you need it for an occasion, include the date so we can check the timing.</p>
        <p>We will call to discuss the design and price. There is no charge for a quote.</p>
      </div>
      <CustomisePiece />
    </section>
    <section className="container narrow studio-faq" id="about">
      <h2>Custom order questions</h2>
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
          <h2>Talk to us</h2><p>Ask about a product, size or an existing order. Leave your mobile number and we will get back to you.</p>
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
