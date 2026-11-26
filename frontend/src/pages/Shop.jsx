import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import { Loader, ErrorBox } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { api } from '../api/client.js';

export default function Shop() {
  const cats = useFetch(() => api.categories(), []);
  const CATS = [{ id: 'all', name: 'Sabhi' }, ...(cats.data || []).filter(c => c.productCount > 0)];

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

  return (
    <section className="section page-top">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">Zayr Laurent Collection</p>
          <h2>Shop</h2>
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
            <input className="input" type="search" placeholder="Search karein…" value={search} onChange={e => setSearch(e.target.value)} />
            <select className="input" value={sort} onChange={e => update('sort', e.target.value)}>
              <option value="">Sort: Naye Pehle</option>
              <option value="price-asc">Price: Kam se Zyada</option>
              <option value="price-desc">Price: Zyada se Kam</option>
            </select>
          </div>
        </div>

        {loading ? <Loader /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.length === 0 ? (
          <div className="state">Koi product nahi mila. Filter badal kar dekhein.</div>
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
