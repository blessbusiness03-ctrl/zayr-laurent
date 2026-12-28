import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useAdmin } from '../../context/AdminContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Loader, ErrorBox } from '../../components/States.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Switch from '../../components/admin/Switch.jsx';
import { rupee, imgUrl } from '../../utils/format.js';

export default function AdminProducts() {
  const { adminKey, handleError } = useAdmin();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const category = params.get('category') || 'all';
  const status = params.get('status') || 'all';
  const sort = params.get('sort') || 'updated';
  const [q, setQ] = useState(params.get('q') || '');

  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const setParam = (key, value, def) => {
    const next = new URLSearchParams(params);
    if (!value || value === def) next.delete(key); else next.set(key, value);
    setParams(next, { replace: true });
  };

  const load = useCallback(() => {
    setError(null);
    api.admin.products(adminKey, { category, status, sort, q: q.trim() })
      .then(setProducts)
      .catch(e => setError(handleError(e)));
  }, [adminKey, category, status, sort, q, handleError]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { api.admin.categories(adminKey).then(setCategories).catch(() => {}); }, [adminKey]);

  const catName = id => categories.find(c => c.id === id)?.name || id;
  const replace = updated => setProducts(list => list.map(p => (p.id === updated.id ? updated : p)));

  const patch = async (p, changes, msg) => {
    try {
      replace(await api.admin.patchProduct(adminKey, p.id, changes));
      if (msg) toast(changes.status==='draft'?msg:'Private revision saved. Open Approvals.', 'success');
      return true;
    } catch (err) {
      toast(handleError(err).message, 'error');
      return false;
    }
  };

  const duplicate = async p => {
    try {
      const copy = await api.admin.duplicateProduct(adminKey, p.id);
      toast('Copied as draft — edit away', 'success');
      navigate(`/admin/products/${copy.id}`);
    } catch (err) {
      toast(handleError(err).message, 'error');
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.admin.deleteProduct(adminKey, toDelete.id);
      setProducts(list => list.filter(p => p.id !== toDelete.id));
      toast(`"${toDelete.name}" deleted`, 'success');
      setToDelete(null);
    } catch (err) {
      toast(handleError(err).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Products</h1>
          <p className="muted-sm">{products ? `${products.length} products` : '…'} · Edit stock and prices directly in the table</p>
        </div>
        <Link to="/admin/products/new" className="btn btn-gold btn-sm-pad">+ New Product</Link>
      </div>

      <div className="chips">
        {[['all', 'All'], ['active', 'Live'], ['draft', 'Draft'], ['low', 'Low stock']].map(([k, label]) => (
          <button key={k} className={`chip ${status === k ? 'active' : ''}`} onClick={() => setParam('status', k, 'all')}>{label}</button>
        ))}
      </div>

      <div className="card">
        <div className="toolbar">
          <input className="input grow" placeholder="Search by name, SKU or material…" value={q}
            onChange={e => { setQ(e.target.value); }} onBlur={() => setParam('q', q.trim(), '')} />
          <select className="input" value={category} onChange={e => setParam('category', e.target.value, 'all')}>
            <option value="all">All categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="input" value={sort} onChange={e => setParam('sort', e.target.value, 'updated')}>
            <option value="updated">Recently updated</option>
            <option value="name">Name (A–Z)</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="stock-asc">Stock: lowest first</option>
          </select>
        </div>

        {error ? <ErrorBox error={error} onRetry={load} /> : !products ? <Loader /> : products.length === 0 ? (
          <div className="state">
            <p>No products found.</p>
            <Link to="/admin/products/new" className="btn btn-gold">Add your first product</Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table products-table">
              <thead>
                <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Live</th><th title="Shown on the home page">Featured</th><th></th></tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id} className={p.status === 'draft' ? 'is-draft' : ''}>
                    <td>
                      <Link to={`/admin/products/${p.id}`} className="prod-cell">
                        <span className="prod-thumb">{p.image ? <img src={imgUrl(p.image, 120)} alt="" /> : <em>No photo</em>}</span>
                        <span>
                          <strong>{p.name}</strong>
                          <small className="muted-sm">{p.sku || 'No SKU'} · {p.material || '—'}</small>
                        </span>
                      </Link>
                    </td>
                    <td>{catName(p.category)}</td>
                    <td>
                      <InlineNumber value={p.price} min={1} prefix="₹" onSave={v => patch(p, { price: v }, 'Price updated')} />
                      {p.mrp > p.price && <small className="muted-sm strike">{rupee(p.mrp)}</small>}
                    </td>
                    <td>
                      <InlineNumber value={p.stock} min={0} warn={p.stock <= 2} onSave={v => patch(p, { stock: v }, 'Stock updated')} />
                    </td>
                    <td>
                      <Switch checked={p.status === 'active'}
                        onChange={on => on ? patch(p,{featured:p.featured},'Review') : window.confirm('Unpublish this product?') && patch(p,{status:'draft'},'Unpublished')} />
                    </td>
                    <td>
                      <button className={`star ${p.featured ? 'on' : ''}`} title={p.featured ? 'Remove from featured' : 'Mark as featured'}
                        onClick={() => patch(p, { featured: !p.featured })}>★</button>
                    </td>
                    <td className="nowrap row-actions">
                      <Link to={`/admin/products/${p.id}`} className="btn-sm">Edit</Link>
                      <button className="btn-sm" onClick={() => duplicate(p)} title="Duplicate">Copy</button>
                      {p.status === 'active' && <a className="btn-sm" href={`/product/${p.slug}`} target="_blank" rel="noreferrer" title="View in store">↗</a>}
                      <button className="btn-sm danger" onClick={() => setToDelete(p)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title={`Delete "${toDelete?.name}"?`}
        message="This product will be permanently removed. Its details will remain on past orders. To simply hide it, switch off 'Live' instead."
        confirmLabel="Yes, delete"
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}

// Edit numbers inline: Enter or click away = save, Esc = cancel
function InlineNumber({ value, onSave, min = 0, prefix = '', warn = false }) {
  const [draft, setDraft] = useState(String(value));
  const [saving, setSaving] = useState(false);
  const cancelled = useRef(false);

  useEffect(() => setDraft(String(value)), [value]);

  const commit = async () => {
    if (cancelled.current) { cancelled.current = false; return; }
    const n = Number(draft);
    if (draft === String(value)) return;
    if (!Number.isInteger(n) || n < min) { setDraft(String(value)); return; }
    setSaving(true);
    const ok = await onSave(n);
    setSaving(false);
    if (!ok) setDraft(String(value));
  };

  return (
    <span className={`inline-num ${warn ? 'warn' : ''} ${saving ? 'saving' : ''}`}>
      {prefix && <span className="prefix">{prefix}</span>}
      <input type="number" min={min} value={draft} disabled={saving}
        onChange={e => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={e => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') { cancelled.current = true; setDraft(String(value)); e.currentTarget.blur(); }
        }} />
    </span>
  );
}
