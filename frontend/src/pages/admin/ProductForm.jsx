import {useSettings} from '../../context/SettingsContext.jsx';
import {estimateTotals} from '../../utils/format.js';
import {suggestions} from './Manager.jsx';
import {productTitle,productDescription} from '../../seo/public.js';
import HeroEditor from '../../components/admin/HeroEditor.jsx';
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
import { countWords, MAX_DESC_WORDS, stripMarkdown } from '../../utils/richText.jsx';

const truncate = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
import ChipSelect from '../../components/admin/ChipSelect.jsx';
import {
  JEWELLERY_TYPES, BASE_METALS, PLATINGS, STONES, COLOURS, CLOSURES, SIZES, OCCASIONS, FLAGS,
  DEFAULT_CARE, artificialMaterial, NO_PLATING, isNoPlating,
} from '../../utils/jewellery.js';

const EMPTY = {
  name: '', slug: '', sku: '', category: '', tag: '',
  material: '', purity: '', weight: '', description: '',
  price: '', mrp: '', stock: '',
  images: [], featured: false, status: 'active',
  jewelleryType: 'artificial', // new products default to artificial
  details: {},
  seoTitle: '', seoDescription: '',
};

const TAG_SUGGESTIONS = ['Bridal','Gift','Everyday'];
const MATERIAL_SUGGESTIONS = ['Alloy','Gold-tone','Silver-tone','Glass'];
const PURITY_SUGGESTIONS = [];

const slugify = s => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

// Convert a product from the server into form shape (numbers → text)
const toForm = p => ({
  revision:p.revision,
  ...EMPTY,
  ...p,
  price: String(p.price ?? ''),
  mrp: p.mrp ? String(p.mrp) : '',
  stock: String(p.stock ?? ''),
  images: p.images || [],
  jewelleryType: p.jewelleryType || 'fine',
  details: p.details || {},
  seoTitle: p.seoTitle || '',
  seoDescription: p.seoDescription || '',
});

export default function ProductForm() {
  const pricing=useSettings();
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

  // Load data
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

  // Warn before leaving the page with unsaved changes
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
  // Artificial details (stored in form.details)
  const d = form.details || {};
  const setDetail = (key, value) => setForm(f => ({ ...f, details: { ...f.details, [key]: value } }));
  const bindDetail = key => ({ value: d[key] || '', onChange: e => setDetail(key, e.target.value) });
  const isArtificial = form.jewelleryType === 'artificial';

  const price = Number(form.price) || 0;
  const mrp = Number(form.mrp) || 0;
  const off = discountPct(price, mrp);
  const descWords = useMemo(() => countWords(form.description), [form.description]);
  // What Google will show when the SEO fields are left blank (same rules as the product page)
  const autoMaterial = isArtificial ? artificialMaterial(d) : form.material;
  const autoSeoTitle=productTitle({...form,seoTitle:''})||'Product name';
  const autoSeoDescription=productDescription({...form,seoDescription:''});

  // Form validation — the server validates again
  function check(status) {
    const errs = [];
    if ((form.name||'').trim().length < 2) errs.push('Enter a product name');
    if (!form.category) errs.push('Select a category');
    if (!Number.isInteger(price) || price < 1) errs.push('Enter a valid price');
    if (form.mrp && (!Number.isInteger(mrp) || mrp <= price)) errs.push('MRP must be higher than the selling price (or leave it blank)');
    if (!/^\d+$/.test(String(form.stock))) errs.push('Stock must be a whole number, 0 or more');
    if (descWords > MAX_DESC_WORDS) errs.push(`Keep the description under ${MAX_DESC_WORDS} words (currently ${descWords})`);
    if (status === 'active' && form.images.length === 0) errs.push('Add at least one photo to publish — or choose "Save as Draft"');
    return errs;
  }

  async function save({ status = form.status, andNew = false } = {}) {
    const errs = status==='draft'?[]:check(status);
    setErrors(errs);
    if (errs.length) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }

    const payload = {
      ...form,
      status,
      price:form.price===''?null:price,
      mrp: form.mrp ? mrp : null,
      stock: form.stock===''?null:Number(form.stock),
      // Artificial: "material" is generated (e.g. "Gold Plated Brass"), no purity
      // Fine: clear the artificial details
      ...(isArtificial
        ? { material: artificialMaterial(d), purity: '' }
        : { details: d }),
    };
    setSaving(true);
    try {
      const saved = isNew
        ? await api.admin.createProduct(adminKey, payload)
        : await api.admin.saveProduct(adminKey, id, payload);
      const f = toForm(saved);
      setInitial(f);
      setForm(f);
      toast('Private revision saved. Review it in Approvals.', 'success');
      if (andNew) {
        const fresh = { ...EMPTY, category: saved.category };
        setForm(fresh); setInitial(fresh); setSlugTouched(false);
        navigate('/admin/products/new', { replace: true });
        window.scrollTo(0, 0);
      } else if(status==='active'){navigate('/admin/approvals');} else if (isNew) {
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
      setInitial(form); // disable the unsaved-changes warning
      toast('Product deleted', 'success');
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
          <h1>{isNew ? 'New Product' : form.name || 'Edit Product'}</h1>
          {!isNew && <span className={`pill-status ${initial.status}`}>{initial.status === 'active' ? '● Live' : '○ Draft'}</span>}
          {dirty && <span className="unsaved">● Unsaved changes</span>}
        </div>
        <div className="head-actions">
          {!isNew && initial.status === 'active' && (
            <a className="btn btn-outline btn-sm-pad" href={`/product/${initial.slug}`} target="_blank" rel="noreferrer">↗ View in Store</a>
          )}
          <button type="button" className="btn btn-outline btn-sm-pad" disabled={saving} onClick={() => save({ status: 'draft' })}>Save as Draft</button>
          <button type="submit" className="btn btn-gold btn-sm-pad" disabled={saving}>
            {saving ? 'Saving…' : form.status === 'active' ? 'Send for review' : 'Save draft'}
          </button>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="alert">
          <strong>Please fix the following:</strong>
          <ul>{errors.map(e => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      <div className="form-layout">
        <div className="form-main">
          <section className="card">
            <h3 className="card-title">Basic Information</h3>
            <label>Product name *
              <input className="input" {...bind('name')} placeholder="e.g. Kundan Jhumka" maxLength={120} autoFocus={isNew} />
            </label>
            <label>Description
              <textarea className="input" rows={10} {...bind('description')}
                placeholder="Describe the design, the occasion (wedding, party) and the craftsmanship…" />
              <small className={`counter ${descWords > MAX_DESC_WORDS ? 'over' : ''}`}>
                {descWords.toLocaleString('en-IN')}/{MAX_DESC_WORDS.toLocaleString('en-IN')} words
              </small>
            </label>
            <p className="hint">
              Formatting: <code>### Heading</code> · <code>**bold**</code> · <code>*italic*</code> ·
              start a line with <code>- </code> for a list · blank line = new paragraph
            </p>
          </section>

          <section className="card">
            <h3 className="card-title">Photos <small className="muted-sm">({form.images.length}/8)</small></h3>
            <p>For key designs, add 5 to 7 photos including a worn view, clasp, close-up and scale reference.</p>
            <ImageUploader images={form.images} onChange={imgs => set('images', imgs)} />
          </section>

          <section className="card">
            <details className="care"><summary>Listing suggestions</summary>
 <p>Check facts before using these suggestions. Manual edits are preserved unless you replace a field.</p>
 {Object.entries(suggestions({...form,material:isArtificial?autoMaterial:form.material})).map(([key,val])=><div key={key}><b>{key}</b><p>{val}</p><button type="button" className="btn-sm" onClick={()=>{
 const nested=['imageAlt','tags'].includes(key);
 if((nested?d[key]:form[key])&&!window.confirm('Replace '+key+'?'))return;
 if(nested)setDetail(key,val);else set(key,val);
 }}>Use suggestion</button></div>)}</details>
            <label>Cover photo description<input className="input" value={d.imageAlt||''} maxLength={160} onChange={e=>setDetail('imageAlt',e.target.value)}/></label>
            {/(aeterna luscinia|hallmark|hypoallergenic|pure gold|since 2001)/i.test([form.description,form.seoTitle,form.seoDescription].join(' '))&&<p role="alert">Confirm brand, material and historical claims before publishing.</p>}
            {['collection','brand','adjustableRange','shortDescription','tags','keywords','shipping','returns','googleCategory'].map(k=><label key={k}>{k}<input className="input" value={d[k]||''} onChange={e=>setDetail(k,e.target.value)}/></label>)}
            {form.images.map((url,i)=><label key={url}>Photo {i+1} alt text<input className="input" maxLength={160} value={d.alts?.[i]||''} onChange={e=>{const a=[...(d.alts||[])];a[i]=e.target.value;setDetail('alts',a);}}/></label>)}
            {Object.entries({verifiedFacts:'I verified the specifications, claims and image permissions',verifiedMrp:'Reference price verified',verifiedBrand:'Brand verified',gift:'Gift packaging enquiries available',feedEligible:'Eligible for merchant feed after separate approval'}).map(([k,label])=><label key={k}><input type="checkbox" checked={!!d[k]} onChange={e=>setDetail(k,e.target.checked)}/> {label}</label>)}
            <HeroEditor form={form} update={change=>setForm(f=>({...f,details:{...f.details,hero:change(f.details?.hero||{})}}))}/>
            <h3 className="card-title">Price &amp; Stock</h3>
            <div className="grid-3">
              <label>Selling price (₹) *
                <input className="input" type="number" min="1" step="1" {...bind('price')} placeholder="48500" />
              </label>
              <label>MRP (₹) <small className="muted-sm">— struck-through price</small>
                <input className="input" type="number" min="0" step="1" {...bind('mrp')} placeholder="Leave blank for no discount" />
              </label>
              <label>Stock (pieces) *
                <input className="input" type="number" min="0" step="1" {...bind('stock')} />
              </label>
            </div>
            {price > 0 && (
              <p className="hint">
                Customer sees: <b>{rupee(price)}</b>
                {off > 0 && <> <s>{rupee(mrp)}</s> <span className="ok">{off}% OFF</span></>}
                {' '}· Estimated GST: {pricing.payments?rupee(estimateTotals(price,pricing).gst):'Loading'}
              </p>
            )}
          </section>

          <section className="card">
            <h3 className="card-title">Jewellery Details</h3>

            <span className="field-label">Jewellery type *</span>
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
                <p className="hint">The more you fill in, the clearer the piece is to your customer. Leave anything you are unsure of blank.</p>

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
                  <label>Base material
                    <input className="input" list="metals" {...bindDetail('baseMetal')} placeholder="Brass / Elastic thread" />
                  </label>
                  <label>Weight
                    <input className="input" {...bind('weight')} placeholder="12 g" />
                  </label>
                </div>
                <p className="hint">
                  If the piece has no plating, select <b>"No plating"</b>. Leave any unknown field blank —
                  that line simply won't be shown to the customer. The card label is generated automatically: <b>{artificialMaterial(d)}</b>
                </p>

                <ChipSelect label="Stones / Work" options={STONES} value={d.stones || []} onChange={v => setDetail('stones', v)} placeholder="e.g. Ruby colour stone" />
                <ChipSelect label="Colour" options={COLOURS} value={d.colours || []} onChange={v => setDetail('colours', v)} placeholder="Maroon or #812342" /><small>The first colour sets the display background unless a hero theme is selected. Use a six-digit hex code for a custom shade.</small>

                <div className="grid-3">
                  <label>Size group (same code for separate listings of each size)
                    <input className="input" {...bindDetail('family')} placeholder="Example BR-01" maxLength={80} />
                  </label>
                  <label>Dimensions with units<input className="input" {...bindDetail('dimensions')} /></label>
                  <label>Product video (10 to 15 seconds, HTTPS MP4 URL)<input type="url" pattern="https://.+" className="input" {...bindDetail('video')} /></label>
                  <label>Size / Length
                    <input className="input" list="sizes" {...bindDetail('size')} placeholder="Adjustable, 6–8 inch" />
                  </label>
                  <label>Closure
                    <input className="input" list="closures" {...bindDetail('closure')} placeholder="Lobster clasp" />
                  </label>
                  <label>What's included
                    <input className="input" {...bindDetail('setIncludes')} placeholder="1 Necklace + 2 Earrings" />
                  </label>
                </div>

                <ChipSelect label="Occasion" options={OCCASIONS} value={d.occasions || []} onChange={v => setDetail('occasions', v)} max={8} placeholder="e.g. Haldi" />

                <div>
                  <span className="field-label">Highlights (shown to customers as ✓ badges — enable only those that genuinely apply)</span>
                  <div className="flag-grid">
                    {FLAGS.map(f => (
                      <Switch key={f.id} checked={Boolean(d[f.id])} onChange={on => setDetail(f.id, on)}
                        label={<><b>{f.label}</b> <small className="muted-sm">— {f.hint}</small></>} />
                    ))}
                  </div>
                </div>

                <label>Warranty / Guarantee
                  <input className="input" {...bindDetail('warranty')} maxLength={100} placeholder="6-month plating warranty (leave blank if none)" />
                </label>

                <label>
                  <span className="label-row">
                    Care instructions
                    {!d.care && <button type="button" className="tiny-link as-btn" onClick={() => setDetail('care', DEFAULT_CARE)}>+ Insert standard care tips</button>}
                  </span>
                  <textarea className="input" rows={4} {...bindDetail('care')} maxLength={1500}
                    placeholder="If left blank, customers will see general care tips" />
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

          <section className="card">
            <h3 className="card-title">Search Engine Listing (SEO)</h3>
            <p className="hint">
              How this product appears on Google. Leave blank to generate it automatically from the name and description.
            </p>
            <label>
              <span className="label-row">SEO title <small className={`counter ${form.seoTitle.length > 60 ? 'over' : ''}`}>{form.seoTitle.length}/60</small></span>
              <input className="input" {...bind('seoTitle')} maxLength={70} placeholder={autoSeoTitle} />
            </label>
            <label>
              <span className="label-row">SEO description <small className={`counter ${form.seoDescription.length > 160 ? 'over' : ''}`}>{form.seoDescription.length}/160</small></span>
              <textarea className="input" rows={3} {...bind('seoDescription')} maxLength={180} placeholder={autoSeoDescription} />
            </label>
            <div className="serp" aria-label="Google preview">
              <span className="serp-url">zayrlaurent.in › product › {form.slug || 'product-url'}</span>
              <span className="serp-title">{(form.seoTitle || autoSeoTitle)} | Zayr Laurent</span>
              <span className="serp-desc">{truncate(form.seoDescription || autoSeoDescription, 160)}</span>
            </div>
            <p className="hint">Tip: include what it is, the colour and the occasion — e.g. "Red Crystal Bracelet &amp; Earring Set for Parties".</p>
          </section>
        </div>

        <aside className="form-side">
          <section className="card">
            <h3 className="card-title">Visibility</h3>
            <Switch checked={form.status === 'active'} onChange={on => set('status', on ? 'active' : 'draft')}
              label={form.status === 'active' ? 'Prepare for review' : 'Draft — hidden'} />
            <Switch checked={form.featured} onChange={v => set('featured', v)} label="Featured — show on home page" />
          </section>

          <section className="card">
            <h3 className="card-title">Category &amp; Tag</h3>
            <label>Category *
              <select className="input" {...bind('category')}>
                {categories.length === 0 && <option value="">Create a category first</option>}
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <Link to="/admin/categories" className="tiny-link">+ New category</Link>
            <label>Tag (small label on the photo)
              <input className="input" {...bind('tag')} maxLength={30} placeholder="New, Bridal…" />
            </label>
            <div className="tag-suggest">
              {TAG_SUGGESTIONS.map(t => (
                <button type="button" key={t} className={`chip sm ${form.tag === t ? 'active' : ''}`} onClick={() => set('tag', form.tag === t ? '' : t)}>{t}</button>
              ))}
            </div>
          </section>

          <section className="card">
            <h3 className="card-title">Identification</h3>
            <label>SKU / Design code
              <input className="input" {...bind('sku')} maxLength={40} placeholder="ZL-ER-014" style={{ textTransform: 'uppercase' }} />
            </label>
            <label>URL
              <div className="slug-row">
                <span>/product/</span>
                <input className="input" value={form.slug} onChange={e => { setSlugTouched(true); set('slug', slugify(e.target.value)); }} placeholder="generated-automatically" />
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
                <h4>{form.name || 'Product name'}</h4>
                <div className="price">{price ? rupee(price) : '₹—'}{off > 0 && <del>{rupee(mrp)}</del>}</div>
              </div>
            </div>
          </section>

          {!isNew && (
            <section className="card danger-zone">
              <h3 className="card-title">Delete</h3>
              <p className="muted-sm">To simply hide this product, switch off "Live" above.</p>
              <button type="button" className="btn btn-danger-outline btn-block" onClick={() => setConfirmDelete(true)}>Delete Product</button>
            </section>
          )}
        </aside>
      </div>

      <div className="form-footer">
        {isNew && <button type="button" className="btn btn-outline" disabled={saving} onClick={() => save({ andNew: true })}>Save &amp; Add Another</button>}
        <button type="submit" className="btn btn-gold" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete "${initial.name}"?`}
        message="This product will be permanently removed. Its details will remain on past orders."
        confirmLabel="Yes, delete"
        danger
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </form>
  );
}
