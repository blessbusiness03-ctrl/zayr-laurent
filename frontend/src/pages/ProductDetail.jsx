import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ProductImage from '../components/ProductImage.jsx';
import ProductCard from '../components/ProductCard.jsx';
import QtyControl from '../components/QtyControl.jsx';
import { Loader, ErrorBox } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useCart, MAX_QTY } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../api/client.js';
import { rupee, discountPct } from '../utils/format.js';
import { useSEO, productSchema, breadcrumbSchema } from '../seo/useSEO.js';
import { SITE } from '../seo/site.js';
import { RichText, stripMarkdown } from '../utils/richText.jsx';
import { FLAGS, DEFAULT_CARE, typeInfo } from '../utils/jewellery.js';
import { useSettings } from '../context/SettingsContext.jsx';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const toast = useToast();
  const settings = useSettings();
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);

  const { data: p, loading, error, reload } = useFetch(() => api.product(slug), [slug]);
  const related = useFetch(
    () => (p ? api.products({ category: p.category }) : Promise.resolve([])),
    [p?.category]
  );

  useEffect(() => { setQty(1); setActive(0); }, [slug]);

  // SEO: product ka title, description, share photo aur Google ke liye Product schema
  useSEO(
    p
      ? {
          title: `${p.name}${p.material ? ` – ${p.material}` : ''}`,
          description: `${stripMarkdown(p.description).slice(0, 200) || `${p.name} by ${SITE.name}.`} ${p.purity ? `${p.purity}. ` : ''}Price ${rupee(p.price)}.`,
          path: `/product/${p.slug}`,
          image: p.image,
          type: 'product',
          product: { price: p.price, availability: p.stock > 0 ? 'in stock' : 'out of stock' },
          jsonLd: [
            productSchema(p),
            breadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: 'Shop', path: '/shop' },
              { name: p.name, path: `/product/${p.slug}` },
            ]),
          ],
        }
      : { title: error ? 'Product nahi mila' : 'Product', noindex: Boolean(error), path: `/product/${slug}` }
  );

  if (loading) return <div className="section page-top"><Loader /></div>;
  if (error) return <div className="section page-top container"><ErrorBox error={error} onRetry={reload} /></div>;

  const off = discountPct(p.price, p.mrp);
  const max = Math.min(MAX_QTY, p.stock);
  const outOfStock = p.stock < 1;

  // Jewellery details — type ke hisaab se, sirf bhari hui cheezein
  const isArtificial = p.jewelleryType === 'artificial';
  const d = p.details || {};
  const availability = outOfStock ? 'Stock khatam' : p.stock <= 3 ? `Sirf ${p.stock} bache hain` : 'In stock';
  const specs = (isArtificial
    ? [
        ['Type', typeInfo('artificial').customerLabel],
        ['Finish / Plating', d.plating],
        ['Base material', d.baseMetal],
        ['Stones / Kaam', d.stones?.join(', ')],
        ['Colour', d.colours?.join(', ')],
        ['Size', d.size],
        ['Closure', d.closure],
        ['Weight', p.weight],
        ['Set mein', d.setIncludes],
        ['Availability', availability],
      ]
    : [
        ['Material', p.material],
        ['Purity', p.purity],
        ['Weight', p.weight],
        ['Availability', availability],
      ]
  ).filter(([, v]) => v);
  const flags = isArtificial ? FLAGS.filter(f => d[f.id]) : [];

  const addToCart = () => { add(p, qty); toast(`${p.name} cart mein add ho gaya`, 'success'); };
  const buyNow = () => { add(p, qty); navigate('/checkout'); };

  return (
    <section className="section page-top">
      <div className="container">
        <nav className="breadcrumb">
          <Link to="/">Home</Link> / <Link to={`/shop?category=${p.category}`}>Shop</Link> / <span>{p.name}</span>
        </nav>

        <div className="pdp">
          <div className="gallery">
            <ProductImage src={(p.images?.length ? p.images : [p.image])[active] || p.image} alt={`${p.name}${p.material ? ` – ${p.material}` : ''} | ${SITE.name}`} className="pdp-img" width={1000} priority />
            {p.images?.length > 1 && (
              <div className="gallery-thumbs">
                {p.images.map((src, i) => (
                  <button key={src} className={i === active ? 'active' : ''} onClick={() => setActive(i)} aria-label={`Photo ${i + 1}`}>
                    <ProductImage src={src} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pdp-info">
            {p.tag && <span className="pill">{p.tag}</span>}
            <h1>{p.name}</h1>
            <div className="pdp-price">
              {rupee(p.price)}
              {p.mrp > p.price && <><del>{rupee(p.mrp)}</del><span className="off">{off}% OFF</span></>}
            </div>
            <p className="muted-sm">GST alag se. Price mein making charges shaamil hain.</p>

            {p.description && <RichText className="pdp-desc" text={p.description} />}

            {flags.length > 0 && (
              <ul className="badges" aria-label="Khoobiyan">
                {flags.map(f => <li key={f.id} title={f.hint}>✓ {f.label}</li>)}
              </ul>
            )}

            <dl className="specs">
              {specs.map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>

            {d.occasions?.length > 0 && (
              <p className="occasions"><span>Kab pehnein:</span> {d.occasions.join(' · ')}</p>
            )}

            {!outOfStock && (
              <div className="pdp-actions">
                <QtyControl value={qty} onChange={v => setQty(Math.max(1, Math.min(v, max)))} max={max} />
                <button className="btn btn-outline" onClick={addToCart}>Add to Cart</button>
                <button className="btn btn-gold" onClick={buyNow}>Buy Now</button>
              </div>
            )}

            <ul className="assurances">
              {isArtificial ? (
                <>
                  {d.warranty && <li>◆ {d.warranty}</li>}
                  <li>◆ Cash on Delivery uplabdh</li>
                  <li>◆ Free shipping {rupee(settings.freeShippingMin)}+ ke order par</li>
                </>
              ) : (
                <>
                  <li>◆ BIS Hallmarked &amp; certified</li>
                  <li>◆ Free insured shipping {rupee(settings.freeShippingMin)}+ par</li>
                  <li>◆ Lifetime exchange</li>
                </>
              )}
            </ul>

            {(isArtificial || d.care) && (
              <details className="care">
                <summary>Dekhbhaal kaise karein (care tips)</summary>
                <RichText text={d.care || DEFAULT_CARE} />
              </details>
            )}
          </div>
        </div>

        {related.data?.filter(r => r.id !== p.id).length > 0 && (
          <div className="mt-80">
            <div className="section-head"><h2>Aapko ye bhi pasand aa sakta hai</h2></div>
            <div className="products-grid">
              {related.data.filter(r => r.id !== p.id).slice(0, 4).map((r, i) => <ProductCard key={r.id} product={r} index={i} />)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
