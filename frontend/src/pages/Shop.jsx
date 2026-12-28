import {measure} from '../analytics.js';
import {fit,itemList} from '../seo/public.js';
import { useSaved } from '../components/Saved.jsx';
import { useEffect, useState } from 'react';
import { Link,useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import { Loader, ErrorBox } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { api } from '../api/client.js';
import { useSEO, breadcrumbSchema } from '../seo/useSEO.js';
import { SITE } from '../seo/site.js';

// Har category ki Google wali description (nayi category ke liye apne aap ek line ban jaati hai)
const CATEGORY_COPY = {
  necklace: 'Necklaces and sets to bring your whole look together.',
  ring: 'Find a little sparkle for your everyday style.',
  earring: 'Discover earrings for everyday plans and special occasions.',
  bangle: 'Bangles and kadas for the finishing touch.',
  bracelets: fit,
  'bralette-body-chains': 'Statement jewellery for your party and festive looks.',
};

export default function Shop() {
  const cats = useFetch(() => api.categories(), []);
  const CATS = [{ id: 'all', name: 'All' }, ...(cats.data || []).filter(c => c.productCount > 0)];

  const [params, setParams] = useSearchParams();
  const category = params.get('category') || 'all';
  const sort = params.get('sort') || '';
  const q = params.get('q') || '';
  const recent = useSaved('zl-viewed');
  const edit = params.get('edit');
  const saved = useSaved();
  const wishlist = params.has('saved');
  const [search, setSearch] = useState(q);

  useEffect(() => setSearch(q), [q]);

  // Type karna band karne ke 350ms baad search chalayein
  useEffect(() => {
    const t = setTimeout(() => update('q', search.trim()), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, sort, wishlist]);

  function update(key, value) {
    const next = new URLSearchParams(params);
    if (!value || value === 'all') next.delete(key); else next.set(key, value);
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
  }

  const { data: results, loading, error, reload } = useFetch(
    () => api.products({ category: category === 'all' ? undefined : category, sort, q }),
    [category, sort, q]
  );

  const options=key=>[...new Set((results||[]).flatMap(p=>key==='material'?p.material:p.details?.[key]||[]).filter(Boolean))];
  const fields=['colours','size','material','occasions'];
  const data = (results || []).filter(p => {
    if(params.get('max')&&p.price>Number(params.get('max')))return false;
    if(params.has('stock')&&!p.stock)return false;
    if(params.has('adjustable')&&!/adjustable/i.test(p.details?.size))return false;
    for(const key of fields){
      const value=key==='material'?p.material:p.details?.[key];
      if(params.get(key)&&![value].flat().includes(params.get(key)))return false;
    }

    if (wishlist && !saved.includes(p.id)) return false;
    if (edit === 'recent') return recent.includes(p.id);
    if (edit === 'best') return p.stock > 0 && /^best ?seller$/i.test(p.tag);
    if (edit === 'budget') return p.stock > 0 && p.price < 500;
    return true;
  });
  useEffect(()=>{if(results&&q)measure('search');if(results && data.length)measure('view_item_list',data);},[results]);
  const catName = category !== 'all' ? (cats.data || []).find(c => c.id === category)?.name : null;
  const editName = { recent: 'Recently viewed', budget: 'Under INR 500', best: 'Best sellers' }[edit];
  const heading = typeof editName === 'string' ? editName : wishlist ? "Wishlist" : category==='bracelets'?'Beaded bracelets for women':catName || 'Shop Fashion Jewellery Sets';
  const path = catName ? `/shop?category=${encodeURIComponent(category)}` : '/shop';
  useSEO({
    title: heading,
    description: catName ? (CATEGORY_COPY[category] || 'Explore ' + catName + ' at ' + SITE.name) : SITE.description,
    path,
    image: data?.[0]?.image,
    noindex: Boolean(["max","adjustable","stock",...fields].some(k=>params.has(k))||params.has("search") || q || wishlist || edit || sort || error || (category!=='all' && !catName)), // search results Google mein nahi
    jsonLd: [...(data.length?[itemList(data)]:[]),breadcrumbSchema([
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

        {edit && <a className="text-link" href="/shop">All designs</a>}
        <details className="filter-panel"><summary>Filter designs</summary><div className="manager-tools">
          <label>Maximum price (INR)<input className="input" type="number" min="1" value={params.get('max')||''} onChange={e=>update('max',e.target.value)}/></label>
          {fields.map(k=>options(k).length>0&&<label key={k}>{k}<select className="input" value={params.get(k)||''} onChange={e=>update(k,e.target.value)}><option value="">Any</option>{options(k).map(v=><option key={v}>{v}</option>)}</select></label>)}
          {['stock','adjustable'].map(k=><label key={k}><input type="checkbox" checked={params.has(k)} onChange={e=>update(k,e.target.checked?'1':'')}/> {k==='stock'?'In stock':'Adjustable'}</label>)}
          <Link className="text-link" to="/shop">Clear filters</Link>
        </div></details>
        <div className="shop-toolbar">
          <div className="filters">
            {CATS.map(c => (
              <Link to={c.id==='all'?'/shop':'/shop?category='+encodeURIComponent(c.id)} key={c.id} className={`filter ${category === c.id ? 'active' : ''}`} onClick={e=>{e.preventDefault();update('category',c.id);}}>
                {c.name}
              </Link>
            ))}
          </div>
          <div className="shop-controls">
            <input autoFocus={params.has('search')} list="matches" className="input" type="search" aria-label="Search jewellery" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} />
            <datalist id="matches">{q && data.filter(p => p.stock > 0).slice(0,6).map(p => <option key={p.id} value={p.name} />)}</datalist>
            <select aria-label="Sort products" className="input" value={sort} onChange={e => update('sort', e.target.value)}>
              <option value="">Sort: Newest First</option>
              <option value="rating">Highest rated</option><option value="popular">Most reviewed</option><option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {loading ? <Loader /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.length === 0 ? (
          <div className="state">{wishlist && !saved.length ? 'Tap the heart on a design to save it here.' : 'No matching pieces. Try another search.'} <a className="text-link" href="/shop">All designs</a></div>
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
