import { Router } from 'express';
import { query, tx } from '../db.js';
import { productFromRow, likeTerm } from '../models.js';
import { validateProduct, validateProductPatch } from '../utils/validate.js';
import { slugify, uniqueSlug } from '../utils/slug.js';
import { newProductId } from '../utils/ids.js';
import { ah, HttpError } from '../utils/http.js';

const router = Router();

async function getProduct(id) {
  const { rows } = await query('SELECT * FROM products WHERE id = $1', [id]);
  if (!rows[0]) throw new HttpError(404, 'Product not found.');
  return productFromRow(rows[0]);
}

// Validation ke baad: category check aur unique slug
async function prepare(value, existingId = null) {
  const cat = await query('SELECT 1 FROM categories WHERE id = $1', [value.category]);
  if (!cat.rowCount) throw new HttpError(400, 'This category does not exist.');

  const base = slugify(value.slug || value.name);
  const { rows } = await query(
    "SELECT slug FROM products WHERE (slug = $1 OR slug LIKE $2) AND id IS DISTINCT FROM $3",
    [base, `${base}-%`, existingId]
  );
  return { ...value, slug: uniqueSlug(base, new Set(rows.map(r => r.slug))) };
}

const COLS = ['slug', 'sku', 'name', 'category', 'material', 'purity', 'weight', 'tag', 'description',
  'price', 'mrp', 'stock', 'images', 'featured', 'status', 'jewellery_type', 'details',
  'seo_title', 'seo_description'];
// column name → product object key (where they differ)
const KEY = { jewellery_type: 'jewelleryType', seo_title: 'seoTitle', seo_description: 'seoDescription' };
const colValues = v => COLS.map(c => {
  if (c === 'images') return JSON.stringify(v.images || []);
  if (c === 'details') return JSON.stringify(v.details || {});
  return v[KEY[c] || c];
});

// GET /api/admin/products?q=&category=&status=&sort=
router.get('/', ah(async (req, res) => {
  const { q, category, status, sort } = req.query;
  const where = [];
  const params = [];
  const add = v => { params.push(v); return `$${params.length}`; };

  if (category && category !== 'all') where.push(`category = ${add(String(category))}`);
  if (status === 'low') where.push('stock <= 2');
  else if (status && status !== 'all') where.push(`status = ${add(String(status))}`);
  if (q) {
    const t = add(likeTerm(q));
    where.push(`(lower(name) LIKE ${t} OR lower(sku) LIKE ${t} OR lower(material) LIKE ${t} OR slug LIKE ${t})`);
  }
  const order = {
    name: 'name ASC',
    'price-asc': 'price ASC',
    'price-desc': 'price DESC',
    'stock-asc': 'stock ASC',
  }[sort] || 'updated_at DESC';

  const { rows } = await query(
    `SELECT * FROM products ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order}, id`,
    params
  );
  res.json(rows.map(productFromRow));
}));

// Owner-only private revisions. No field of the submitted draft reaches products until approval.
const latest="SELECT DISTINCT ON (product_id) * FROM catalogue_revisions ORDER BY product_id,revision DESC";
async function current(db,id){
  return (await db.query('SELECT * FROM catalogue_revisions WHERE product_id=$1 ORDER BY revision DESC LIMIT 1',[id])).rows[0];
}
async function record(db,id,payload,state,action){
  return (await db.query('INSERT INTO catalogue_revisions(product_id,payload,state,action) VALUES($1,$2,$3,$4) RETURNING *',[id,JSON.stringify(payload),state,action])).rows[0];
}
function issues(p){
  const missing=validateProduct({...p,status:'active'}).errors;
  if(p.images?.some(u=>{try{return !['https:'].includes(new URL(u,'https://www.zayrlaurent.in').protocol);}catch{return true;}}))missing.push('Correct the image URL.');
  if(!p.material?.trim())missing.push('Add the material.');
  if(!p.description?.trim())missing.push('Add a product description.');
  if(!p.details?.setIncludes?.trim())missing.push('Confirm package contents.');
  if(!p.details?.verifiedFacts)missing.push('Verify product facts, claims and photos.');
  if(p.mrp&&!p.details?.verifiedMrp)missing.push('Verify the reference price or remove it.');
  if(/aeterna luscinia/i.test([p.name,p.description,p.seoTitle,p.seoDescription].join(' '))&&!p.details?.collection)missing.push('Correct the maker or explain the collection relationship.');
  if(/\b(?:bis hallmarked|pure gold|certified diamonds?|since 2001)\b/i.test([p.name,p.description,p.seoTitle,p.seoDescription].join(' ')))missing.push('Remove fine jewellery or historical claims.');
  if(p.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug))missing.push('Use a valid product address.');
  return missing;
}
function draft(row){return {...row.payload,id:row.product_id,status:'draft',revision:row.revision,state:row.state};}
async function stage(db,id,body,action='save'){
  const {value}=validateProduct({...body,status:'draft'});
  const payload={...value,price:Number.isFinite(value.price)?value.price:null,stock:Number.isFinite(value.stock)?value.stock:null};
  if(!payload.slug)payload.slug=slugify(payload.name);
  if(!payload.name && !payload.images.length)throw new HttpError(400,'Add a working name or an image.');
  if(value.images.some(url=>!/^https:\/\/[^\s"<>]+$|^\/api\/media\/[a-f0-9-]+$/.test(url)))throw new HttpError(400,'Invalid image address.');
  return record(db,id,payload,issues(payload).length?'needs-details':'ready-for-review',action);
}
async function lock(db,id){
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',[id]);
}
router.get('/workflow/history',ah(async(req,res)=>{
  const rows=(await query(latest)).rows;
  const history=(await query('SELECT revision,product_id,actor,state,action,recorded_at FROM catalogue_revisions ORDER BY revision DESC LIMIT 200')).rows;
  res.json({entries:rows.map(r=>({...draft(r),issues:issues(r.payload)})),history});
}));
router.get('/:id',ah(async(req,res)=>{
  const rev=await current({query},req.params.id);
  res.json(rev&&!['published','unpublished'].includes(rev.state)?draft(rev):await getProduct(req.params.id));
}));
router.post('/',ah(async(req,res)=>{
  const id=newProductId();
  const row=await tx(db=>stage(db,id,req.body,'create'));
  res.status(201).json(draft(row));
}));
router.put('/:id',ah(async(req,res)=>{
  const id=req.params.id;
  res.json(draft(await tx(async db=>{
    await lock(db,id);
    const prev=await current(db,id);
    if(!prev&&!(await db.query('SELECT id FROM products WHERE id=$1',[id])).rowCount)throw new HttpError(404,'Product not found.');
    if(req.body.revision && prev && String(prev.revision)!==String(req.body.revision))throw new HttpError(409,'Reload the latest revision before editing.');
    return stage(db,id,req.body);
  })));
}));
router.patch('/:id',ah(async(req,res)=>{
  const id=req.params.id;
  const result=await tx(async db=>{
    await lock(db,id);
    const rev=await current(db,id);
    const row=(await db.query('SELECT * FROM products WHERE id=$1 FOR UPDATE',[id])).rows[0];
    if(!row)throw new HttpError(404,'Product not found.');
    const item=productFromRow(row);
    if(req.body.status==='active')throw new HttpError(409,'Use the approvals screen to review and publish.');
    if(req.body.status==='draft'){
      await db.query("UPDATE products SET status='draft',updated_at=now() WHERE id=$1",[id]);
      await record(db,id,item,'unpublished','unpublish');
      return {...item,status:'draft'};
    }
    const {errors,value}=validateProductPatch(req.body,item);
    if(errors.length)throw new HttpError(400,errors[0]);
    const source=rev&&['needs-details','ready-for-review'].includes(rev.state)?rev.payload:item;
    await stage(db,id,{...source,...value},'quick edit');
    return {...item,pending:true};
  });
  res.json(result);
}));
router.post('/:id/decision',ah(async(req,res)=>{
  const {revision,action,target}=req.body;
  const id=req.params.id;
  const result=await tx(async db=>{
    await lock(db,id);
    const prev=await current(db,id);
    if(!prev||String(prev.revision)!==String(revision))throw new HttpError(409,'Already changed. Refresh the review.');
    if(action==='restore'){
      const row=(await db.query('SELECT payload FROM catalogue_revisions WHERE product_id=$1 AND revision=$2',[id,target||revision])).rows[0];
      if(!row)throw new HttpError(404,'No such version.');
      return stage(db,id,row.payload,'restore');
    }
    if(!['needs-details','ready-for-review'].includes(prev.state))throw new HttpError(409,'Restore this version before editing.');
    if(action==='reject')return record(db,id,prev.payload,'rejected','reject');
    if(action!=='approve-publish')throw new HttpError(400,'Choose an owner action.');
    const errors=issues(prev.payload);
    if(errors.length)throw new HttpError(400,errors.join(' '));
    const p=validateProduct({...prev.payload,status:'active'}).value;
    const old=(await db.query('SELECT * FROM products WHERE id=$1 FOR UPDATE',[id])).rows[0];
    if(old)await record(db,id,productFromRow(old),'archived','before replacement');
    if(!(await db.query('SELECT id FROM categories WHERE id=$1',[p.category])).rowCount)throw new HttpError(400,'Unknown category.');
    if(!p.slug||['categories','reviews'].includes(p.slug)||(await db.query('SELECT id FROM products WHERE (slug=$1 OR id=$1) AND id<>$2',[p.slug,id])).rowCount)throw new HttpError(409,'Use a unique product URL.');
    const references=[...p.images,p.details?.hero?.model,...(p.details?.hero?.options||[]).map(x=>x.model)].filter(u=>u?.startsWith('/api/media/'));
    for(const url of references){
      const file=(await db.query('SELECT mime FROM media_vault WHERE id=$1',[url.slice(11)])).rows[0];
      if(!file||!file.mime.startsWith(p.images.includes(url)?'image/':'model/'))throw new HttpError(400,'A private file is missing or has the wrong format.');
    }
    await record(db,id,p,'approved','approve');
    const fields=COLS.map((_,i)=>'$'+(i+2)).join(',');
    await db.query('INSERT INTO products (id,'+COLS.join(',')+') VALUES ($1,'+fields+') ON CONFLICT(id) DO UPDATE SET '+COLS.map(c=>c+'=EXCLUDED.'+c).join(',')+', updated_at=now()',[id,...colValues(p)]);
    return record(db,id,p,'published','publish');
  });
  res.json(draft(result));
}));

// POST /api/admin/products/:id/duplicate — copy banakar Draft mein rakhta hai
router.post('/:id/duplicate', ah(async (req, res) => {
  const src = await getProduct(req.params.id);
  const base = `${src.slug}-copy`;
  const { rows: taken } = await query('SELECT slug FROM products WHERE slug = $1 OR slug LIKE $2', [base, `${base}-%`]);
  const copy = {
    ...src,
    name: `${src.name} (Copy)`.slice(0, 120),
    slug: uniqueSlug(base, new Set(taken.map(r => r.slug))),
    sku: '',
    status: 'draft',
    featured: false,
  };
  const placeholders = COLS.map((_, i) => `$${i + 2}`).join(', ');
  const { rows } = await query(
    `INSERT INTO products (id, ${COLS.join(', ')}) VALUES ($1, ${placeholders}) RETURNING *`,
    [newProductId(), ...colValues(copy)]
  );
  res.status(201).json(productFromRow(rows[0]));
}));

// DELETE /api/admin/products/:id
// Purane orders par asar nahi — order mein product ki copy (naam, price, photo) save hoti hai.
router.delete('/:id', ah(async (req, res) => {
  const { rowCount } = await query('DELETE FROM products WHERE id = $1', [req.params.id]);
  if (!rowCount) throw new HttpError(404, 'Product not found.');
  res.json({ ok: true, id: req.params.id });
}));

export default router;
