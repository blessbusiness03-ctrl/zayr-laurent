import {paymentOptions} from '../payments.js';
import {config} from '../config.js';
import {publicProduct} from '../models.js';
import {query} from '../db.js';
import {ah} from '../utils/http.js';
export const feed=ah(async(req,res)=>{
 const direct=paymentOptions().razorpay===true;
 if(!direct||process.env.MERCHANT_APPROVED!=='true')return res.json({enabled:false,items:[],reason:'Confirm direct checkout eligibility and merchant approval first.'});
 const rows=await query("SELECT * FROM products WHERE status='active' AND details->>'feedEligible'='true'");
 const items=rows.rows.map(publicProduct).filter(p=>p.image&&p.price>0&&p.details.verifiedFacts&&p.details.verifiedBrand&&p.details.brand).map(p=>{
   const d=p.details;
   return {id:p.sku||p.id,title:p.name,description:p.description,link:config.siteUrl+'/product/'+p.slug,
    image_link:new URL(p.image,config.siteUrl).href,additional_image_link:p.images.slice(1).map(x=>new URL(x,config.siteUrl).href),
    price:Number(p.price).toFixed(2)+' INR',availability:p.stock?'in_stock':'out_of_stock',brand:d.brand,
    product_type:p.category,material:p.material,color:d.colours?.join('/'),size:d.size,google_product_category:d.googleCategory};
 });
 res.json({enabled:true,items});
});