import { useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../components/Reveal.jsx';
import ProductCard from '../components/ProductCard.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { Loader, ErrorBox } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../api/client.js';
import { useSEO, storeSchema } from '../seo/useSEO.js';
import { SITE } from '../seo/site.js';

const HERO_IMG = 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=900&q=80';
const ABOUT_IMG = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800&q=80';

const testimonials = [
  { text: 'I chose my entire wedding set here. Both the design and the finishing were simply exquisite!', name: 'Priya Sharma, Mumbai' },
  { text: 'The engagement ring was absolutely perfect. The team guided us beautifully.', name: 'Rahul Verma, Pune' },
  { text: 'I exchanged my old jewellery and the rates were completely transparent. A house you can trust.', name: 'Ayesha Khan, Delhi' },
];

export default function Home() {
  useSEO({ fullTitle: SITE.defaultTitle, path: '/', jsonLd: [storeSchema()] });
  const categories = useFetch(() => api.categories(), []);
  const products = useFetch(() => api.products({ featured: 1 }), []);
  const bestsellers = (products.data || []).slice(0, 8);

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="container hero-inner">
          <Reveal className="hero-text">
            <p className="eyebrow">New Bridal Collection 2026</p>
            <h1>Illuminate Every<br /><em>Moment</em></h1>
            <p className="hero-sub">Hand-crafted gold, diamond and kundan jewellery — a graceful union of heritage and modern style.</p>
            <div className="hero-btns">
              <Link to="/shop" className="btn btn-gold">Shop Now</Link>
              <a href="#collections" className="btn btn-outline">Explore Collections</a>
            </div>
            <div className="hero-stats">
              <div><strong>25+</strong><span>Years of Trust</span></div>
              <div><strong>50k+</strong><span>Happy Clients</span></div>
              <div><strong>100%</strong><span>Hallmarked</span></div>
            </div>
          </Reveal>
          <Reveal className="hero-img">
            <ProductImage src={HERO_IMG} alt="Zayr Laurent gold necklace — bridal collection" className="hero-frame" priority />
            <div className="hero-badge"><span>Flat</span><strong>20%</strong><span>Making Charges Off</span></div>
          </Reveal>
        </div>
      </section>

      {/* Features */}
      <section className="features">
        <div className="container features-grid">
          {[
            ['BIS Hallmark', 'Guaranteed pure gold'],
            ['Certified Diamonds', 'IGI / GIA certified'],
            ['Lifetime Exchange', 'Exchange your old jewellery'],
            ['Secure Delivery', 'Insured, complimentary shipping'],
          ].map(([t, d]) => (
            <div className="feature" key={t}><span>◆</span><h4>{t}</h4><p>{d}</p></div>
          ))}
        </div>
      </section>

      {/* Collections */}
      <section className="section" id="collections">
        <div className="container">
          <Reveal className="section-head">
            <p className="eyebrow">Shop by Category</p>
            <h2>Our Collections</h2>
          </Reveal>
          {categories.loading ? <Loader /> : categories.error ? <ErrorBox error={categories.error} onRetry={categories.reload} /> : (
            <div className="collections-grid">
              {categories.data.filter(c => c.productCount > 0).map(c => (
                <Reveal key={c.id}>
                  <Link to={`/shop?category=${c.id}`} className="collection">
                    <ProductImage src={c.image} alt={c.name} />
                    <div className="collection-label"><h3>{c.name}</h3><span>Explore →</span></div>
                  </Link>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Bestsellers */}
      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-head">
            <p className="eyebrow">Bestsellers</p>
            <h2>Most Coveted Pieces</h2>
          </Reveal>
          {products.loading ? <Loader /> : products.error ? <ErrorBox error={products.error} onRetry={products.reload} /> : (
            <div className="products-grid">
              {bestsellers.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
          <div className="center mt-40"><Link to="/shop" className="btn btn-gold">View All Jewellery</Link></div>
        </div>
      </section>

      {/* About */}
      <section className="section" id="about">
        <div className="container about">
          <Reveal><ProductImage src={ABOUT_IMG} alt="Jewellery craftsmanship" className="about-img" /></Reveal>
          <Reveal className="about-text">
            <p className="eyebrow">Our Story</p>
            <h2>Three Generations of Craftsmanship</h2>
            <p>Zayr Laurent began in 2001 as a small atelier. Today, every piece shaped by the hands of our artisans carries the same love and integrity.</p>
            <p>Every piece is BIS hallmarked and every diamond certified — so you can make your most precious moments unforgettable, with complete peace of mind.</p>
            <a href="#contact" className="btn btn-gold">Visit Our Store</a>
          </Reveal>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section section-dark">
        <div className="container">
          <Reveal className="section-head">
            <p className="eyebrow">Client Stories</p>
            <h2>In Their Words</h2>
          </Reveal>
          <div className="testimonials">
            {testimonials.map(t => (
              <Reveal className="testimonial" key={t.name}>
                <p>"{t.text}"</p>
                <div className="stars">★★★★★</div>
                <h5>{t.name}</h5>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <Contact />
    </>
  );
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
      toast('Thank you — your appointment request has been received. We will call you shortly.', 'success');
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
          <h2>Visit Us</h2>
          <p><strong>Address:</strong> {SITE.contact.street}, {SITE.contact.city} – {SITE.contact.postalCode}</p>
          <p><strong>Phone:</strong> <a href={`tel:${SITE.contact.phone.replace(/\s/g, '')}`}>{SITE.contact.phone}</a></p>
          <p><strong>Email:</strong> <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a></p>
          <p><strong>Timings:</strong> {SITE.contact.hoursText}</p>
        </Reveal>
        <Reveal as="form" className="contact-form" onSubmit={submit}>
          <input placeholder="Full name" value={form.name} onChange={set('name')} required />
          <input type="tel" placeholder="Mobile number" value={form.phone} onChange={set('phone')} required />
          <select value={form.interest} onChange={set('interest')} required>
            <option value="">What are you interested in?</option>
            <option>Bridal Jewellery</option>
            <option>Diamond Jewellery</option>
            <option>Custom Design</option>
            <option>Gold Exchange</option>
          </select>
          <textarea rows="4" placeholder="Your message" value={form.message} onChange={set('message')} />
          <button className="btn btn-gold" disabled={sending}>{sending ? 'Sending…' : 'Book an Appointment'}</button>
        </Reveal>
      </div>
    </section>
  );
}
