import {measure} from '../analytics.js';
import {useSettings} from '../context/SettingsContext.jsx';
import {productTitle,productDescription,fit} from '../seo/public.js';
import Reviews, { Rating } from '../components/Reviews.jsx';
import Delivery from '../components/Delivery.jsx';
import { remember, Heart } from '../components/Saved.jsx';
import { sizeHelp } from '../components/SocialContacts.jsx';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ProductImage from '../components/ProductImage.jsx';
import ProductCard from '../components/ProductCard.jsx';
import CustomisePiece from '../components/CustomisePiece.jsx';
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

export default function ProductDetail() {
  const { slug } = useParams();
  const {payments,profile}=useSettings();
  const booking=payments && !payments.razorpay && !payments.manualUpi;
  const navigate = useNavigate();
  const { add } = useCart();
  const toast = useToast();
  const [zoom, setZoom] = useState(false);
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);

  const { data: p, loading, error, reload } = useFetch(() => api.product(slug), [slug]);
  const related = useFetch(
    () => (p ? api.products({ category: p.category }) : Promise.resolve([])),
    [p?.category]
  );

  useEffect(() => { if(p?.id){remember(p.id);measure('view_item',[p]);} }, [p?.id]);
  useEffect(() => { setZoom(false); setQty(1); setActive(0); }, [slug]);

  // SEO: product ka title, description, share photo aur Google ke liye Product schema
  useSEO(
    p
      ? {
          // Custom SEO title/description from the admin win; otherwise generate them
          title: productTitle(p),description:productDescription(p),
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
      : { title: error ? 'Product not found' : 'Product', noindex: Boolean(error), path: `/product/${slug}` }
  );

  if (loading) return <div className="section page-top"><Loader /></div>;
  if (error) return <div className="section page-top container"><ErrorBox error={error} onRetry={reload} /></div>;

  const off = discountPct(p.price, p.mrp);
  const max = Math.min(MAX_QTY, p.stock);
  const outOfStock = p.stock < 1;

  // Jewellery details — type ke hisaab se, sirf bhari hui cheezein
  const isArtificial = p.jewelleryType === 'artificial';
  const d = p.details || {};
  const availability = outOfStock ? 'Sold out' : p.stock <= 3 ? `Only ${p.stock} left` : 'In stock';
  // "130" → "130 g" (a bare number is assumed to be grams)
  const weight = /^\d+(\.\d+)?$/.test(String(p.weight || '').trim()) ? `${String(p.weight).trim()} g` : p.weight;
  // "0", "none", "-" etc. mean no warranty — don't show it
  const warranty = /^(0|none|no|nil|na|n\/a|-|—)?$/i.test(String(d.warranty || '').trim()) ? '' : d.warranty;
  const specs = (isArtificial
    ? [
        ['Type', typeInfo('artificial').customerLabel],
        ['Finish / Plating', d.plating],
        ['Base Material', d.baseMetal],
        ['Stones', d.stones?.join(', ')],
        ['Colour', d.colours?.join(', ')],
        ['Size', d.size], ['Dimensions', d.dimensions],
        ['Closure', d.closure],
        ['Weight', d.verifiedFacts&&weight],
        ['Includes', d.setIncludes],
        ['Wrist range',d.adjustableRange],
        ['Brand',d.verifiedBrand&&d.brand],
        ['Availability', availability],
      ]
    : [
        ['Material', p.material],
        ['Purity', d.verifiedFacts&&p.purity],
        ['Weight', d.verifiedFacts&&weight],
        ['Availability', availability],
      ]
  ).filter(([, v]) => v);
  const sizes = d.family && related.data?.filter(r => r.details?.family === d.family && r.details.size);
  const flags = isArtificial && d.verifiedFacts ? FLAGS.filter(f => d[f.id]) : [];

  const addToCart = () => { add(p, qty); toast(`${p.name} has been added to your cart`, 'success'); };
  const buyNow = () => { add(p, qty); navigate('/checkout'); };

  return (
    <section className="section page-top">
      <div className="container">
        <nav className="breadcrumb">
          <Link to="/">Home</Link> / <Link to={`/shop?category=${p.category}`}>Shop</Link> / <span>{p.name}</span>
        </nav>

        <div className="pdp">
          <div className="gallery">
            <button className="zoom-photo" aria-label="Zoom product photo" onClick={() => setZoom(true)}>
            <ProductImage src={(p.images?.length ? p.images : [p.image])[active] || p.image} alt={p.details?.alts?.[active]||(!active && p.details?.imageAlt)||`${p.name}${p.material ? ` – ${p.material}` : ''} | ${SITE.name}`} className="pdp-img" width={1000} priority />
            <span>Zoom +</span></button>
            {zoom && <dialog className="lightbox" ref={el => { if (el && !el.open) el.showModal(); }} onClose={() => setZoom(false)}>
              <button className="btn btn-gold" onClick={() => setZoom(false)}>Close</button>
              <img src={p.images?.[active] || p.image} alt={p.name} />
            </dialog>}
            {/^https:\/\//.test(d.video || '') && <video controls playsInline preload="none" width="100%" src={d.video} />}
            {p.images?.length > 1 && (
              <div className="gallery-thumbs">
                {p.images.map((src, i) => (
                  <button key={src} className={i === active ? 'active' : ''} onClick={() => setActive(i)} aria-label={`Photo ${i + 1}`}>
                    <ProductImage src={src} alt={d.alts?.[i]||`${p.name} — view ${i + 1}`} width={160} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pdp-info">
            {p.tag && <span className="pill">{p.tag}</span>}
            <div className="design-title"><h1>{p.name}</h1><Heart product={p} /></div>
            <a href="#reviews"><Rating product={p} />Read or write a review &darr;</a>
            <div className="pdp-price">
              {rupee(p.price)}
              {p.details?.verifiedMrp && p.mrp > p.price && <><del>{rupee(p.mrp)}</del><span className="off">{off}% OFF</span></>}
            </div>
            <p className="muted-sm">Price shown for this design. Personalised pieces are quoted separately.</p>
            <p>{[d.setIncludes,d.colours?.join(' / '),d.size,d.adjustableRange].filter(Boolean).join(' · ')}</p>
            {outOfStock&&<Link className="text-link" state={{restock:p.name}} to="/contact">Request a restock update</Link>}

                        <Delivery price={p.price * qty} />
            {!outOfStock && (
              <div className="pdp-actions">
                <QtyControl value={qty} onChange={v => setQty(Math.max(1, Math.min(v, max)))} max={max} />
                <button className="btn btn-outline" onClick={addToCart}>Add to Cart</button>
                <button className="btn btn-gold" onClick={buyNow}>{booking?'Request booking':'Review checkout'}</button>
              </div>
            )}

<CustomisePiece key={p.id} product={p} /><div className="trust-note">
              {(d.shipping||profile?.dispatch) && <p>{d.shipping||profile.dispatch}</p>}
              <p>{booking?'Review your details and send a request. We call to confirm stock and payment. No payment is taken with the request.':'Review delivery details and the final total before payment.'}</p>
              <p>{d.returns||profile?.standardReturns||'Check return eligibility before ordering.'} <Link className="text-link" to="/policies#returns">Return policy</Link></p>
              <Link className="text-link" to="/custom-jewellery">Discuss a different design</Link>
            </div>
            {d.collection&&<p>{d.collection}</p>}<p><Link to="/size-guide">Size guide</Link> · <Link to="/jewellery-care">Jewellery care</Link></p>
            {p.description && <RichText className="pdp-desc" text={p.description} />}

            {flags.length > 0 && (
              <ul className="badges" aria-label="Features">
                {flags.map(f => <li key={f.id} title={f.hint}>✓ {f.label}</li>)}
              </ul>
            )}

            <dl className="specs">
              {specs.map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>

            {d.occasions?.length > 0 && (
              <p className="occasions"><span>Occasion:</span> {d.occasions.join(' · ')}</p>
            )}

            {sizes?.length > 0 && <div className="category-pills">{sizes.map(r => r.stock > 0 ?
              <Link key={r.id} aria-current={r.id === p.id ? 'page' : undefined} to={'/product/' + r.slug}>{r.details.size}</Link>
              : <del key={r.id}>{r.details.size} sold out</del>)}</div>}
            <details className="care"><summary>Size guide</summary>
              {p.category==='bracelets'?fit:'Compare your measurements with the listed dimensions or ask us for help before ordering.'}
            </details>
            <p><a className="text-link" href={sizeHelp(p.name) || '/#contact'}>Ask about size</a> &middot; <Link className="text-link" to="/policies#returns">Returns</Link></p>
            <button className="text-link share-piece" onClick={async () => {
              try {
                if (navigator.share) await navigator.share({ title: p.name, url: SITE.url+'/product/'+p.slug });
                else {
                  await navigator.clipboard.writeText(SITE.url+'/product/'+p.slug);
                  toast('Product link copied', 'success');
                }
              } catch (err) {
                if (err.name !== 'AbortError') toast('Copy the link from your address bar to share.', 'error');
              }
            }}>Share this design &#8599;</button>
            <ul className="assurances">
              {warranty && <li>{warranty}</li>}
              <li>Check your cart and delivery details before booking.</li>
            </ul>

            {(isArtificial || d.care) && (
              <details className="care">
                <summary>Care Guide</summary>
                <RichText text={d.care || DEFAULT_CARE} />
              </details>
            )}
          </div>
        </div>

        <Reviews key={p.id} product={p} />
        {related.data?.filter(r => r.id !== p.id && r.stock > 0).length > 0 && (
          <div className="mt-80">
            <div className="section-head"><h2>You May Also Like</h2></div>
            <div className="products-grid">
              {related.data.filter(r => r.id !== p.id && r.stock > 0).slice(0, 4).map((r, i) => <ProductCard key={r.id} product={r} index={i} />)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
