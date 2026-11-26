import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import { Loader, ErrorBox } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { api } from '../api/client.js';
import { useSEO, breadcrumbSchema } from '../seo/useSEO.js';
import { SITE } from '../seo/site.js';

// Har category ki Google wali description (nayi category ke liye apne aap ek line ban jaati hai)
const CATEGORY_COPY = {
  necklace: 'Rani haar, layered malas and bridal necklace sets — in BIS hallmarked 22K gold and kundan.',
  ring: 'Solitaires, eternity bands and engagement rings — IGI certified diamonds set in 18K gold.',
  earring: 'Kundan jhumkas, diamond drops and everyday earrings — in hallmarked gold.',
  bangle: 'Gold kadas, antique and temple-design bangle sets — in 22K BIS hallmarked gold.',
  bracelets: 'Crystal, bead, chain and charm bracelets — stylish designs to wear every day or give as a gift.',
  'bralette-body-chains': 'Bralette chains and body chains — statement jewellery for beach, party and festive looks.',
};

export default function Shop() {
  const cats = useFetch(() => api.categories(), []);
  const CATS = [{ id: 'all', name: 'All' }, ...(cats.data || []).filter(c => c.productCount > 0)];

  const [params, setParams] = useSearchParams();
  const category = params.get('category') || 'all';
  const sort = params.get('sort') || '';
  const q = params.get('q') || '';
  const [search, setSearch] = useState(q);

  // Type karna band karne ke 350ms baad search chalayein
  useEffect(() => {
    const t = setTimeout(() => update('q', search.trim()), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function update(key, value) {
    const next = new URLSearchParams(params);
    if (!value || value === 'all') next.delete(key); else next.set(key, value);
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
  }

  const { data, loading, error, reload } = useFetch(
    () => api.products({ category: category === 'all' ? undefined : category, sort, q }),
    [category, sort, q]
  );

  const catName = category !== 'all' ? (cats.data || []).find(c => c.id === category)?.name : null;
  const heading = catName ? `${catName}` : 'Shop All Jewellery';
  const path = catName ? `/shop?category=${encodeURIComponent(category)}` : '/shop';
  useSEO({
    title: catName ? `${catName} — Gold & Diamond ${catName} Online` : 'Shop Gold, Diamond & Kundan Jewellery Online',
    description: catName
      ? `${CATEGORY_COPY[category] || `The ${catName} collection by ${SITE.name} — hallmarked gold and certified diamonds.`} Lifetime exchange and complimentary insured shipping on orders above ₹25,000.`
      : `The complete ${SITE.name} collection — necklaces, rings, earrings and bangles. BIS hallmarked gold, certified diamonds and bridal designs.`,
    path,
    image: data?.[0]?.image,
    noindex: Boolean(q), // search results Google mein nahi
    jsonLd: [breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Shop', path: '/shop' },
      ...(catName ? [{ name: catName, path }] : []),
    ])],
  });

  return (
    <section className="section page-top">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">Zayr Laurent Collection</p>
          <h1 className="page-title">{heading}</h1>
          {catName && CATEGORY_COPY[category] && <p className="muted mt-10">{CATEGORY_COPY[category]}</p>}
        </div>

        <div className="shop-toolbar">
          <div className="filters">
            {CATS.map(c => (
              <button key={c.id} className={`filter ${category === c.id ? 'active' : ''}`} onClick={() => update('category', c.id)}>
                {c.name}
              </button>
            ))}
          </div>
          <div className="shop-controls">
            <input className="input" type="search" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} />
            <select className="input" value={sort} onChange={e => update('sort', e.target.value)}>
              <option value="">Sort: Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {loading ? <Loader /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.length === 0 ? (
          <div className="state">No pieces found. Try adjusting your filters.</div>
        ) : (
          <>
            <p className="muted-sm mb-20">{data.length} products</p>
            <div className="products-grid">
              {data.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
