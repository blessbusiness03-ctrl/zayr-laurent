import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useAdmin } from '../../context/AdminContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Loader, ErrorBox } from '../../components/States.jsx';
import ImageUploader from '../../components/admin/ImageUploader.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Switch from '../../components/admin/Switch.jsx';
import { rupee, discountPct } from '../../utils/format.js';
import { countWords, MAX_DESC_WORDS } from '../../utils/richText.jsx';
import ChipSelect from '../../components/admin/ChipSelect.jsx';
import {
  JEWELLERY_TYPES, BASE_METALS, PLATINGS, STONES, COLOURS, CLOSURES, SIZES, OCCASIONS, FLAGS,
  DEFAULT_CARE, artificialMaterial, NO_PLATING, isNoPlating,
} from '../../utils/jewellery.js';

const EMPTY = {
  name: '', slug: '', sku: '', category: '', tag: '',
  material: '', purity: '', weight: '', description: '',
  price: '', mrp: '', stock: '1',
  images: [], featured: false, status: 'active',
  jewelleryType: 'artificial', // naya product: default artificial
  details: {},
};

const TAG_SUGGESTIONS = ['New', 'Bestseller', 'Bridal', 'Trending', 'Limited'];
const MATERIAL_SUGGESTIONS = ['22K Gold', '18K Gold', '18K White Gold', '18K Rose Gold', '22K Kundan', 'Sterling Silver', 'Platinum'];
const PURITY_SUGGESTIONS = ['916 BIS Hallmark', '750 BIS Hallmark', 'IGI Certified', 'GIA Certified', '925 Silver'];

const slugify = s => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

// Server se aaye product ko form ke format mein (numbers → text)
const toForm = p => ({
  ...EMPTY,
  ...p,
  price: String(p.price ?? ''),
  mrp: p.mrp ? String(p.mrp) : '',
  stock: String(p.stock ?? 0),
  images: p.images || [],
  jewelleryType: p.jewelleryType || 'fine',
  details: p.details || {},
});

export default function ProductForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const { adminKey, handleError } = useAdmin();
  const toast = useToast();

  const [form, setForm] = useState(EMPTY);
  const [initial, setInitial] = useState(EMPTY);
  const [slugTouched, setSlugTouched] = useState(false);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Data laayein
  useEffect(() => {
    api.admin.categories(adminKey).then(cats => {
      setCategories(cats);
      if (isNew && cats[0]) {
        setForm(f => (f.category ? f : { ...f, category: cats[0].id }));
        setInitial(f => (f.category ? f : { ...f, category: cats[0].id }));
      }
    }).catch(e => handleError(e));

    if (isNew) { setForm(EMPTY); setInitial(EMPTY); setErrors([]); setSlugTouched(false); setLoading(false); return; }

    setLoading(true);
    api.admin.product(adminKey, id)
      .then(p => { const f = toForm(p); setForm(f); setInitial(f); setSlugTouched(true); setLoadError(null); })
      .catch(e => setLoadError(handleError(e)))
      .finally(() => setLoading(false));
  }, [id, isNew, adminKey, handleError]);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);

  // Bina save kiye page band karne par chetavni
  useEffect(() => {
    if (!dirty) return;
    const warn = e => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = (key, value) => setForm(f => {
    const next = { ...f, [key]: value };
    if (key === 'name' && !slugTouched) next.slug = slugify(value);
    return next;
  });
  const bind = key => ({ value: form[key], onChange: e => set(key, e.target.value) });
  // Artificial details (form.details ke andar)
  const d = form.details || {};
  const setDetail = (key, value) => setForm(f => ({ ...f, details: { ...f.details, [key]: value } }));
  const bindDetail = key => ({ value: d[key] || '', onChange: e => setDetail(key, e.target.value) });
  const isArtificial = form.jewelleryType === 'artificial';

  const price = Number(form.price) || 0;
  const mrp = Number(form.mrp) || 0;
  const off = discountPct(price, mrp);
  const descWords = useMemo(() => countWords(form.description), [form.description]);

  // Form check — server bhi dobara check karta hai
  function check(status) {
    const errs = [];
    if (form.name.trim().length < 2) errs.push('Product ka naam likhein');
    if (!form.category) errs.push('Category chunein');
    if (!Number.isInteger(price) || price < 1) errs.push('Sahi price daalein');
    if (form.mrp && (!Number.isInteger(mrp) || mrp <= price)) errs.push('MRP price se zyada honi chahiye (ya khaali chhod dein)');
    if (!/^\d+$/.test(String(form.stock))) errs.push('Stock 0 ya usse zyada ka poora number ho');
    if (descWords > MAX_DESC_WORDS) errs.push(`Description ${MAX_DESC_WORDS} shabd se chhoti rakhein (abhi ${descWords})`);
    if (status === 'active' && form.images.length === 0) errs.push('Live karne ke liye kam se kam ek photo lagayein — ya "Draft mein save" karein');
    return errs;
  }

  async function save({ status = form.status, andNew = false } = {}) {
    const errs = check(status);
    setErrors(errs);
    if (errs.length) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }

    const payload = {
      ...form,
      status,
      price,
      mrp: form.mrp ? mrp : null,
      stock: Number(form.stock),
      // Artificial: "material" apne aap bane (jaise "Gold Plated Brass"), purity nahi hoti
      // Fine: artificial wali details saaf
      ...(isArtificial
        ? { material: artificialMaterial(d), purity: '' }
        : { details: {} }),
    };
    setSaving(true);
    try {
      const saved = isNew
        ? await api.admin.createProduct(adminKey, payload)
        : await api.admin.saveProduct(adminKey, id, payload);
      const f = toForm(saved);
      setInitial(f);
      setForm(f);
      toast(isNew ? `"${saved.name}" ban gaya ✓` : 'Badlaav save ho gaye ✓', 'success');
      if (andNew) {
        const fresh = { ...EMPTY, category: saved.category };
        setForm(fresh); setInitial(fresh); setSlugTouched(false);
        navigate('/admin/products/new', { replace: true });
        window.scrollTo(0, 0);
      } else if (isNew) {
        navigate(`/admin/products/${saved.id}`, { replace: true });
      }
    } catch (err) {
      setErrors(handleError(err).errors || [err.message]);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    try {
      await api.admin.deleteProduct(adminKey, id);
      setInitial(form); // chetavni band
      toast('Product delete ho gaya', 'success');
      navigate('/admin/products');
    } catch (err) {
      toast(handleError(err).message, 'error');
      setConfirmDelete(false);
    }
  }

  if (loading) return <Loader />;
  if (loadError) return <><ErrorBox error={loadError} /><div className="center"><Link to="/admin/products" className="btn btn-outline">← Products</Link></div></>;

  const catName = categories.find(c => c.id === form.category)?.name;

  return (
    <form onSubmit={e => { e.preventDefault(); save(); }} className="product-form">
      <div className="page-head sticky-head">
        <div>
          <Link to="/admin/products" className="back-link">← Products</Link>
          <h1>{isNew ? 'Naya Product' : form.name || 'Product edit'}</h1>
          {!isNew && <span className={`pill-status ${initial.status}`}>{initial.status === 'active' ? '● Live' : '○ Draft'}</span>}
          {dirty && <span className="unsaved">● Save nahi hua</span>}
        </div>
        <div className="head-actions">
          {!isNew && initial.status === 'active' && (
            <a className="btn btn-outline btn-sm-pad" href={`/product/${initial.slug}`} target="_blank" rel="noreferrer">↗ Store mein</a>
          )}
          <button type="button" className="btn btn-outline btn-sm-pad" disabled={saving} onClick={() => save({ status: 'draft' })}>Draft mein save</button>
          <button type="submit" className="btn btn-gold btn-sm-pad" disabled={saving}>
            {saving ? 'Save ho raha hai…' : form.status === 'active' ? (isNew ? 'Publish karein' : 'Save karein') : 'Save karein'}
          </button>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="alert">
          <strong>Ye theek karein:</strong>
          <ul>{errors.map(e => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      <div className="form-layout">
        <div className="form-main">
          <section className="card">
            <h3 className="card-title">Basic jaankari</h3>
            <label>Product ka naam *
              <input className="input" {...bind('name')} placeholder="jaise: Kundan Jhumka" maxLength={120} autoFocus={isNew} />
            </label>
            <label>Description
              <textarea className="input" rows={10} {...bind('description')}
                placeholder="Design, mauka (shaadi, party), kaarigari ke baare mein…" />
              <small className={`counter ${descWords > MAX_DESC_WORDS ? 'over' : ''}`}>
                {descWords.toLocaleString('en-IN')}/{MAX_DESC_WORDS.toLocaleString('en-IN')} shabd
              </small>
            </label>
            <p className="hint">
              Formatting: <code>### Heading</code> · <code>**bold**</code> · <code>*italic*</code> ·
              line ke shuru mein <code>- </code> = list · khaali line = naya paragraph
            </p>
          </section>

          <section className="card">
            <h3 className="card-title">Photos <small className="muted-sm">({form.images.length}/8)</small></h3>
            <ImageUploader images={form.images} onChange={imgs => set('images', imgs)} />
          </section>

          <section className="card">
            <h3 className="card-title">Price &amp; Stock</h3>
            <div className="grid-3">
              <label>Selling price (₹) *
                <input className="input" type="number" min="1" step="1" {...bind('price')} placeholder="48500" />
              </label>
              <label>MRP (₹) <small className="muted-sm">— kati hui keemat</small>
                <input className="input" type="number" min="0" step="1" {...bind('mrp')} placeholder="Khaali = koi discount nahi" />
              </label>
              <label>Stock (kitne piece) *
                <input className="input" type="number" min="0" step="1" {...bind('stock')} />
              </label>
            </div>
            {price > 0 && (
              <p className="hint">
                Customer ko dikhega: <b>{rupee(price)}</b>
                {off > 0 && <> <s>{rupee(mrp)}</s> <span className="ok">{off}% OFF</span></>}
                {' '}· GST (3%) checkout par: {rupee(Math.round(price * 0.03))}
              </p>
            )}
          </section>

          <section className="card">
            <h3 className="card-title">Jewellery details</h3>

            <span className="field-label">Ye kis tarah ki jewellery hai? *</span>
            <div className="type-picker" role="radiogroup" aria-label="Jewellery type">
              {JEWELLERY_TYPES.map(t => (
                <button
                  type="button"
                  key={t.id}
                  role="radio"
                  aria-checked={form.jewelleryType === t.id}
                  className={`type-card ${form.jewelleryType === t.id ? 'active' : ''}`}
                  onClick={() => set('jewelleryType', t.id)}
                >
                  <span className="type-icon">{t.icon}</span>
                  <strong>{t.label}</strong>
                  <small>{t.hint}</small>
                </button>
              ))}
            </div>

            {isArtificial ? (
              <div className="detail-groups">
                <p className="hint">Jitna bharenge, customer ko utna saaf samajh aayega. Jo na pata ho, khaali chhod dein.</p>

                <div className="grid-3">
                  <label>Finish / Plating
                    <input className="input" list="platings" {...bindDetail('plating')} placeholder="Gold Plated" />
                    <span className="quick-picks">
                      <button type="button" className={`chip sm ${isNoPlating(d.plating) ? 'active' : ''}`}
                        onClick={() => setDetail('plating', isNoPlating(d.plating) ? '' : NO_PLATING)}>
                        {isNoPlating(d.plating) ? '✓ ' : ''}No plating
                      </button>
                    </span>
                  </label>
                  <label>Base material (kis cheez se bana)
                    <input className="input" list="metals" {...bindDetail('baseMetal')} placeholder="Brass / Elastic thread" />
                  </label>
                  <label>Weight
                    <input className="input" {...bind('weight')} placeholder="12 g" />
                  </label>
                </div>
                <p className="hint">
                  Plating nahi hai to <b>"No plating"</b> dabaiye. Koi field nahi pata to khaali chhod dein —
                  customer ko woh line dikhegi hi nahi. Card par naam apne aap banega: <b>{artificialMaterial(d)}</b>
                </p>

                <ChipSelect label="Stones / Kaam" options={STONES} value={d.stones || []} onChange={v => setDetail('stones', v)} placeholder="Jaise: Ruby colour stone" />
                <ChipSelect label="Colour" options={COLOURS} value={d.colours || []} onChange={v => setDetail('colours', v)} placeholder="Jaise: Maroon" />

                <div className="grid-3">
                  <label>Size / Length
                    <input className="input" list="sizes" {...bindDetail('size')} placeholder="Adjustable, 6–8 inch" />
                  </label>
                  <label>Closure (kaise band hota hai)
                    <input className="input" list="closures" {...bindDetail('closure')} placeholder="Lobster clasp" />
                  </label>
                  <label>Set mein kya milega
                    <input className="input" {...bindDetail('setIncludes')} placeholder="1 Necklace + 2 Earrings" />
                  </label>
                </div>

                <ChipSelect label="Kab pehnein (occasion)" options={OCCASIONS} value={d.occasions || []} onChange={v => setDetail('occasions', v)} max={8} placeholder="Jaise: Haldi" />

                <div>
                  <span className="field-label">Khoobiyan (customer ko ✓ badge ki tarah dikhengi — sirf sach wali on karein)</span>
                  <div className="flag-grid">
                    {FLAGS.map(f => (
                      <Switch key={f.id} checked={Boolean(d[f.id])} onChange={on => setDetail(f.id, on)}
                        label={<><b>{f.label}</b> <small className="muted-sm">— {f.hint}</small></>} />
                    ))}
                  </div>
                </div>

                <label>Warranty / Guarantee
                  <input className="input" {...bindDetail('warranty')} maxLength={100} placeholder="6 mahine plating warranty (na ho to khaali chhod dein)" />
                </label>

                <label>
                  <span className="label-row">
                    Dekhbhaal kaise karein (care tips)
                    {!d.care && <button type="button" className="tiny-link as-btn" onClick={() => setDetail('care', DEFAULT_CARE)}>+ Taiyaar tips daalein</button>}
                  </span>
                  <textarea className="input" rows={4} {...bindDetail('care')} maxLength={1500}
                    placeholder="Khaali chhodenge to customer ko aam tips dikhenge" />
                </label>

                <datalist id="platings">{PLATINGS.map(m => <option key={m} value={m} />)}</datalist>
                <datalist id="metals">{BASE_METALS.map(m => <option key={m} value={m} />)}</datalist>
                <datalist id="sizes">{SIZES.map(m => <option key={m} value={m} />)}</datalist>
                <datalist id="closures">{CLOSURES.map(m => <option key={m} value={m} />)}</datalist>
              </div>
            ) : (
              <>
                <div className="grid-3">
                  <label>Material
                    <input className="input" list="materials" {...bind('material')} placeholder="22K Gold" />
                  </label>
                  <label>Purity / Certificate
                    <input className="input" list="purities" {...bind('purity')} placeholder="916 BIS Hallmark" />
                  </label>
                  <label>Weight
                    <input className="input" {...bind('weight')} placeholder="14.8 g" />
                  </label>
                </div>
                <datalist id="materials">{MATERIAL_SUGGESTIONS.map(m => <option key={m} value={m} />)}</datalist>
                <datalist id="purities">{PURITY_SUGGESTIONS.map(m => <option key={m} value={m} />)}</datalist>
              </>
            )}
          </section>
        </div>

        <aside className="form-side">
          <section className="card">
            <h3 className="card-title">Dikhna</h3>
            <Switch checked={form.status === 'active'} onChange={on => set('status', on ? 'active' : 'draft')}
              label={form.status === 'active' ? 'Live — shop mein dikhega' : 'Draft — chhupa hua'} />
            <Switch checked={form.featured} onChange={v => set('featured', v)} label="Featured — Home page par dikhayein" />
          </section>

          <section className="card">
            <h3 className="card-title">Category &amp; Tag</h3>
            <label>Category *
              <select className="input" {...bind('category')}>
                {categories.length === 0 && <option value="">Pehle category banayein</option>}
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <Link to="/admin/categories" className="tiny-link">+ Nayi category</Link>
            <label>Tag (photo par chhota label)
              <input className="input" {...bind('tag')} maxLength={30} placeholder="New, Bridal…" />
            </label>
            <div className="tag-suggest">
              {TAG_SUGGESTIONS.map(t => (
                <button type="button" key={t} className={`chip sm ${form.tag === t ? 'active' : ''}`} onClick={() => set('tag', form.tag === t ? '' : t)}>{t}</button>
              ))}
            </div>
          </section>

          <section className="card">
            <h3 className="card-title">Pehchaan</h3>
            <label>SKU / Design code
              <input className="input" {...bind('sku')} maxLength={40} placeholder="ZL-ER-014" style={{ textTransform: 'uppercase' }} />
            </label>
            <label>URL
              <div className="slug-row">
                <span>/product/</span>
                <input className="input" value={form.slug} onChange={e => { setSlugTouched(true); set('slug', slugify(e.target.value)); }} placeholder="apne-aap-banega" />
              </div>
            </label>
          </section>

          <section className="card preview-card">
            <h3 className="card-title">Preview</h3>
            <div className="product mini-preview">
              <div className="product-img">
                <div className="img-wrap">{form.images[0] && <img src={form.images[0]} alt="" />}</div>
                {form.tag && <span className="product-tag">{form.tag}</span>}
                {off > 0 && <span className="product-off">-{off}%</span>}
                {Number(form.stock) === 0 && form.stock !== '' && <span className="sold-out">Sold Out</span>}
              </div>
              <div className="product-body">
                <small>{(isArtificial ? artificialMaterial(d) : form.material) || catName || 'Material'}</small>
                <h4>{form.name || 'Product ka naam'}</h4>
                <div className="price">{price ? rupee(price) : '₹—'}{off > 0 && <del>{rupee(mrp)}</del>}</div>
              </div>
            </div>
          </section>

          {!isNew && (
            <section className="card danger-zone">
              <h3 className="card-title">Delete</h3>
              <p className="muted-sm">Sirf chhupana ho to upar "Live" band kar dein.</p>
              <button type="button" className="btn btn-danger-outline btn-block" onClick={() => setConfirmDelete(true)}>Product delete karein</button>
            </section>
          )}
        </aside>
      </div>

      <div className="form-footer">
        {isNew && <button type="button" className="btn btn-outline" disabled={saving} onClick={() => save({ andNew: true })}>Save &amp; ek aur jodein</button>}
        <button type="submit" className="btn btn-gold" disabled={saving}>{saving ? 'Save ho raha hai…' : 'Save karein'}</button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`"${initial.name}" delete karein?`}
        message="Ye hamesha ke liye hat jaayega. Purane orders mein iski jaankari bachi rahegi."
        confirmLabel="Haan, delete karein"
        danger
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </form>
  );
}
