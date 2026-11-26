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
  { text: 'Meri shaadi ka poora set yahin se liya. Design aur finishing dono laajawaab the!', name: 'Priya Sharma, Mumbai' },
  { text: 'Engagement ring ekdum perfect thi. Staff ne bahut achhe se guide kiya.', name: 'Rahul Verma, Pune' },
  { text: 'Purane gehne exchange kiye, rate bilkul transparent mila. Bharosemand jagah.', name: 'Ayesha Khan, Delhi' },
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
            <h1>Har Pal Ko<br /><em>Chamkaayein</em></h1>
            <p className="hero-sub">Haath se tarashi gayi gold, diamond aur kundan jewellery — parampara aur aaj ke style ka sundar mel.</p>
            <div className="hero-btns">
              <Link to="/shop" className="btn btn-gold">Shop Now</Link>
              <a href="#collections" className="btn btn-outline">Collections Dekhein</a>
            </div>
            <div className="hero-stats">
              <div><strong>25+</strong><span>Saal ka bharosa</span></div>
              <div><strong>50k+</strong><span>Khush grahak</span></div>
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
            ['BIS Hallmark', 'Shuddh sone ki guarantee'],
            ['Certified Diamonds', 'IGI / GIA certified'],
            ['Lifetime Exchange', 'Puraane gehne badlein'],
            ['Secure Delivery', 'Insured, free shipping'],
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
            <h2>Hamari Collections</h2>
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
            <h2>Sabse Pasandida Gehne</h2>
          </Reveal>
          {products.loading ? <Loader /> : products.error ? <ErrorBox error={products.error} onRetry={products.reload} /> : (
            <div className="products-grid">
              {bestsellers.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
          <div className="center mt-40"><Link to="/shop" className="btn btn-gold">Saare Products Dekhein</Link></div>
        </div>
      </section>

      {/* About */}
      <section className="section" id="about">
        <div className="container about">
          <Reveal><ProductImage src={ABOUT_IMG} alt="Jewellery craftsmanship" className="about-img" /></Reveal>
          <Reveal className="about-text">
            <p className="eyebrow">Hamari Kahani</p>
            <h2>Teen Peedhiyon Ki Kaarigari</h2>
            <p>Zayr Laurent ki shuruaat 2001 mein ek chhoti si dukaan se hui thi. Aaj hum apne kaarigaron ke haathon se bane har gehne mein wahi pyaar aur imaandari daalte hain.</p>
            <p>Har piece BIS hallmarked hai aur har diamond certified — taaki aap bina kisi chinta ke apne khaas palon ko yaadgaar bana sakein.</p>
            <a href="#contact" className="btn btn-gold">Store Visit Karein</a>
          </Reveal>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section section-dark">
        <div className="container">
          <Reveal className="section-head">
            <p className="eyebrow">Grahakon Ki Raay</p>
            <h2>Unke Shabdon Mein</h2>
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
      toast('Appointment request mil gayi. Hum jaldi call karenge!', 'success');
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
          <p className="eyebrow">Sampark Karein</p>
          <h2>Hamse Milein</h2>
          <p><strong>Address:</strong> {SITE.contact.street}, {SITE.contact.city} – {SITE.contact.postalCode}</p>
          <p><strong>Phone:</strong> <a href={`tel:${SITE.contact.phone.replace(/\s/g, '')}`}>{SITE.contact.phone}</a></p>
          <p><strong>Email:</strong> <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a></p>
          <p><strong>Timings:</strong> {SITE.contact.hoursText}</p>
        </Reveal>
        <Reveal as="form" className="contact-form" onSubmit={submit}>
          <input placeholder="Aapka naam" value={form.name} onChange={set('name')} required />
          <input type="tel" placeholder="Mobile number" value={form.phone} onChange={set('phone')} required />
          <select value={form.interest} onChange={set('interest')} required>
            <option value="">Kis cheez mein ruchi hai?</option>
            <option>Bridal Jewellery</option>
            <option>Diamond Jewellery</option>
            <option>Custom Design</option>
            <option>Gold Exchange</option>
          </select>
          <textarea rows="4" placeholder="Aapka sandesh" value={form.message} onChange={set('message')} />
          <button className="btn btn-gold" disabled={sending}>{sending ? 'Bhej rahe hain…' : 'Appointment Book Karein'}</button>
        </Reveal>
      </div>
    </section>
  );
}
