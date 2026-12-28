import {measure} from '../analytics.js';
import SignatureHero from '../components/SignatureHero.jsx';
import crimsonModel from '../../preview-assets/crimson-study.glb?url';
import Studio from '../components/Studio.jsx';
import { useSaved } from '../components/Saved.jsx';
import DesignCard from '../components/DesignCard.jsx';
import { useState,useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Reveal from '../components/Reveal.jsx';
import SocialContacts from '../components/SocialContacts.jsx';
import { Loader, ErrorBox } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../api/client.js';
import { useSEO } from '../seo/useSEO.js';
import { SITE } from '../seo/site.js';
import CustomisePiece from '../components/CustomisePiece.jsx';

export default function Home() {
  const [design, setDesign] = useState(null);
  const products = useFetch(() => api.products(), []);
  const pieces = products.data || [];
  useSEO({fullTitle:SITE.defaultTitle,path:'/',image:pieces[0]?.image});
  useEffect(()=>{if(pieces.length)measure('view_item_list',pieces);},[products.data]);
  const live = pieces.filter(p => p.stock > 0);
  const recent = useSaved('zl-viewed');
  const occasions = [...new Set(live.flatMap(p => p.details?.occasions || []))];
  return <>
    {import.meta.env.VITE_SIGNATURE_HERO !== 'false'
      ? <SignatureHero products={pieces} study={crimsonModel} />
      : <Studio products={pieces} selected={design} onChoose={setDesign} />}
    <nav className="assurance-strip" aria-label="Store services">{[['/shop','Original photos'],['/custom-jewellery','Personalised designs'],['/track','Order tracking'],['/contact','Customer support']].map(([to,label])=><Link key={to} to={to}><span aria-hidden="true">&#10023;</span> {label}</Link>)}</nav>
    <section className="catalogue-stage" id="collections"><div className="container lookbook">
      <div className="edit-heading"><h1>Custom Artificial Jewellery for Women</h1><Link to="/shop" className="browse-all">View all &rarr;</Link></div>
      <p className="trust-intro">{[...new Set(live.map(p=>p.category).filter(Boolean))].map(c=><Link className="text-link" key={c} to={'/shop?category='+encodeURIComponent(c)}>Shop {c} </Link>)} &middot; Explore original photos or <Link className="text-link" to="/custom-jewellery">request a custom design</Link>.</p>
      {products.loading ? <Loader /> : products.error ? <ErrorBox error={products.error} onRetry={products.reload} /> :
        <><h2 className="sort-title">Explore the collection</h2><div className="looks">{pieces.map((p,i) => <DesignCard order={i} key={p.id} product={p} />)}</div></>}
      {live.length > 0 && <nav className="look-links" aria-label="More designs">
        {live.some(p => p.price < 500) && <Link to="/shop?edit=budget">Under &#8377;500</Link>}
        {live.some(p => /^best ?seller$/i.test(p.tag)) && <Link to="/shop?edit=best">Best sellers</Link>}
        {recent.some(id => live.some(p => p.id === id)) && <Link to="/shop?edit=recent">Recently viewed</Link>}
        {occasions.map(o => <Link key={o} to={'/shop?q=' + encodeURIComponent(o)}>{o}</Link>)}
      </nav>}
      {!products.loading && !products.error && !pieces.length && <a href="#customise" className="text-link">Start with your own design</a>}
    </div></section>
    <section className="container design-request" id="customise">
      <div>
        <p className="eyebrow">Personal requests</p>
        <h2>What would you like us to make?</h2>
        <p>Tell us the piece, colour and size. If you need it for an occasion, include the date so we can check the timing.</p>
        <p>We will call to discuss the design and price. There is no charge for a quote.</p>
      </div>
      <CustomisePiece design={design} onRemove={() => setDesign(null)} />
    </section>
    <section className="container narrow studio-faq" id="about">
      <h2>Custom order questions</h2>
      <details><summary>Can I request changes to an existing design?</summary>Select Customise on the piece and describe your changes. Include your budget and any reference link.</details>
      <details><summary>Does a quote reserve my jewellery?</summary>No. A request starts a conversation. Orders are prepaid and require payment verification.</details>
      <details><summary>How can I follow up?</summary>Use the contact form below with your design name or <Link className="text-link" to="/track">track an order</Link> using your order ID and mobile number.</details>
    </section>
    <nav className="read-next container"><Link to="/size-guide">Find your size</Link><Link to="/jewellery-care">Jewellery care</Link><Link to="/faq">All questions</Link></nav>
    <Contact />
  </>;
}

export function Contact() {
  const toast = useToast();
  const {state}=useLocation();
  const empty = { name:'',phone:'',interest:state?.restock?'Restock request':'',message:state?.restock?'Please contact me when available: '+state.restock:'' };
  const [form, setForm] = useState(empty);
  const [sending, setSending] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if(sending)return;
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
          <input aria-label="Mobile number" type="tel" pattern="[6-9][0-9]{9}" title="Enter your 10-digit Indian mobile number" placeholder="Mobile number" value={form.phone} onChange={set('phone')} required />
          <select aria-label="Enquiry topic" value={form.interest} onChange={set('interest')} required>
            <option value="">What are you interested in?</option>
            <option>Product details</option>
            <option>Size and availability</option><option>Restock request</option>
            <option>Order enquiry</option>
            <option>Customisation</option><option>Returns or refunds</option><option>Complaint or feedback</option><option>Other</option>
          </select>
          <textarea aria-label="Your message" rows="4" placeholder="Your message" value={form.message} onChange={set('message')} />
          <label><input type="checkbox" required/> I agree to be contacted about this request. <Link to="/privacy-policy">Privacy policy</Link></label>
          <button className="btn btn-gold" disabled={sending}>{sending ? 'Sending…' : 'Send Enquiry'}</button>
        </Reveal>
      </div>
    </section>
  );
}
