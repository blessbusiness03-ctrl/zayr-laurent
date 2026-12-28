import multer from 'multer';
import {protect,validImage} from '../utils/vault.js';
import { normalizePhone, PHONE_RE } from '../utils/validate.js';
import { newId } from '../utils/ids.js';
import { Router } from 'express';
import { query } from '../db.js';
import { publicProduct, categoryFromRow, likeTerm } from '../models.js';
import { ah } from '../utils/http.js';

const router = Router();
const ratedProducts = `SELECT p.*,
  (SELECT count(*) FROM product_reviews WHERE product_id=p.id AND approved) AS rating_count,
  (SELECT round(avg(stars),1) FROM product_reviews WHERE product_id=p.id AND approved) AS rating
  FROM products p`;

const mediaReceive=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:8}}).single('photo');
const attempts = new Map();
router.post('/:id/reviews',(req,res,next)=>mediaReceive(req,res,err=>err?res.status(400).json({error:'Use one photo under 5 MB.'}):next()),ah(async (req,res) => {
  const now=Date.now();
  const record=attempts.get(req.ip)||{start:now,count:0};
  if(record.start<now-600000){record.start=now;record.count=0;}
  if(++record.count>12)return res.status(429).json({error:'Please wait before retrying.'});
  attempts.set(req.ip,record);
  const {phone,orderId,body='',permission}=req.body||{},stars=Number(req.body?.stars);
  const mobile=normalizePhone(phone);
  if(!PHONE_RE.test(mobile)||typeof orderId!=='string'||!Number.isInteger(stars)||stars<1||stars>5||typeof body!=='string'||body.length>500)
    return res.status(400).json({error:'Check order details, rating and review length.'});
  if(req.file&&(!validImage(req.file)||permission!=='on'))return res.status(400).json({error:'Use an original image and confirm permission.'});
  const result=await query(`
    INSERT INTO product_reviews(id,product_id,order_id,stars,body)
    SELECT $1,p.id,o.id,$2,$3 FROM products p JOIN orders o ON o.id=$4
    WHERE p.id=$5 AND p.status='active' AND o.status='delivered'
      AND o.customer->>'phone'=$6 AND o.items @> $7::jsonb
    ON CONFLICT (product_id,order_id) DO NOTHING RETURNING id`,
    [newId(),stars,body.trim(),orderId.trim().toUpperCase(),req.params.id,mobile,JSON.stringify([{productId:req.params.id}])]);
  if(!result.rowCount)return res.status(409).json({error:'Check the delivered order and phone. One review per product per order.'});
  if(req.file){
    const url=await protect(req.file);
    await query('UPDATE product_reviews SET media=$1,permission=true,approved=false WHERE id=$2',[url,result.rows[0].id]);
  }
  res.status(201).json({ok:true});
}));
router.post('/reviews/:id/feedback',ah(async(req,res)=>{
 const {voter,action}=req.body||{};
 if(typeof voter!=='string'||!/^[a-f0-9-]{36}$/.test(voter)||!['helpful','report'].includes(action))return res.sendStatus(400);
 await query('INSERT INTO review_feedback(review_id,voter,action) SELECT id,$2,$3 FROM product_reviews WHERE id=$1 AND approved ON CONFLICT DO NOTHING',[req.params.id,voter,action]);
 res.json({ok:true});
}));
// GET /api/products?category=ring&q=diamond&sort=price-asc&featured=1
// Customer ko sirf "active" (live) products dikhte hain
router.get('/', ah(async (req, res) => {
  const { category, q, sort, featured } = req.query;
  const where = ["status = 'active'"];
  const params = [];
  const add = v => { params.push(v); return `$${params.length}`; };

  if (category && category !== 'all') where.push(`category = ${add(String(category))}`);
  if (featured === '1' || featured === 'true') where.push('featured');
  if (q) {
    for(const term of String(q).trim().toLowerCase().split(/\s+/).slice(0,8)){
    const t=add(likeTerm(term.replace(/jewelry/g,'jewellery').replace(/(bracelet|earring|ring)s$/,'$1')));
    where.push(`(lower(sku) LIKE ${t} OR lower(name) LIKE ${t} OR lower(material) LIKE ${t} OR lower(description) LIKE ${t}
                 OR lower(category) LIKE ${t} OR lower(tag) LIKE ${t} OR lower(details::text) LIKE ${t})`);
    }
  }

  // Default: naye products pehle
  const order = { rating:'rating DESC NULLS LAST, rating_count DESC', popular:'rating_count DESC', 'price-asc': 'price ASC', 'price-desc': 'price DESC' }[sort] || 'created_at DESC';
  const { rows } = await query(`${ratedProducts} WHERE ${where.join(' AND ')} ORDER BY ${order}, id`, params);
  res.json(rows.map(publicProduct));
}));

// GET /api/products/categories — har category ke saath live products ki ginti
router.get('/categories', ah(async (req, res) => {
  const { rows } = await query(`
    SELECT c.*, count(p.id) FILTER (WHERE p.status = 'active') AS product_count
    FROM categories c LEFT JOIN products p ON p.category = c.id
    GROUP BY c.id
    ORDER BY c.sort_order, c.name`);
  res.json(rows.map(categoryFromRow));
}));

// GET /api/products/:slugOrId
router.get('/:slug', ah(async (req, res) => {
  const { rows } = await query(
    `${ratedProducts} WHERE status = 'active' AND (slug = $1 OR id = $1 OR id=(SELECT product_id FROM product_slug_history WHERE slug=$1)) LIMIT 1`,
    [req.params.slug]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Product not found.' });
  const reviews=await query(`SELECT r.id,r.stars,r.body,r.created_at,r.response,
    CASE WHEN r.permission THEN r.media END AS media,
    (SELECT count(*) FROM review_feedback f WHERE f.review_id=r.id AND f.action='helpful') AS helpful
    FROM product_reviews r WHERE r.product_id=$1 AND r.approved ORDER BY r.created_at DESC LIMIT 20`,[rows[0].id]);
  const counts=await query('SELECT stars,count(*) AS n FROM product_reviews WHERE product_id=$1 AND approved GROUP BY stars',[rows[0].id]);
  res.json({...publicProduct(rows[0]),reviews:reviews.rows,distribution:counts.rows});
}));

export default router;
