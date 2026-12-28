import {query} from '../db.js';
import {ah,HttpError} from '../utils/http.js';
import {adminAuth} from '../middleware/adminAuth.js';
export function articles(app){
 const read=admin=>ah(async(req,res)=>{
   const {rows}=await query('SELECT * FROM guide_versions '+(admin?'':'WHERE published')+' ORDER BY updated_at DESC');
   res.json(rows.map(r=>({...r.payload,title:r.title,slug:r.slug,published:r.published,updated:r.updated_at})));
 });
 app.get('/api/guides',read(false));
 app.get('/api/admin/guides',adminAuth,read(true));
 app.post('/api/admin/guides',adminAuth,ah(async(req,res)=>{
   const {slug,title,published}=req.body;
   const data={};
   for(const k of ['metaTitle','description','image','alt','author','category','content','related','links']){
     data[k]=String(req.body[k]||'').trim().slice(0,k==='content'?25000:500);
   }
   if(typeof title!=='string'||!title.trim()||title.length>130||typeof published!=='boolean'||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||!slug||slug.length>120)throw new HttpError(400,'Add a title and a lowercase URL slug.');
   if(data.image&&(!/^https:\/\/[^\s]+$/.test(data.image)||!data.alt))throw new HttpError(400,'Check image URL and alt text.');
   if(published&&!data.content)throw new HttpError(400,'Add article content.');
   if(published)data.date=new Date().toISOString();
   await query("INSERT INTO guide_versions(slug,title,payload,published) VALUES($1,$2,$3,$4) ON CONFLICT (slug,published) DO UPDATE SET title=EXCLUDED.title,payload=EXCLUDED.payload||jsonb_strip_nulls(jsonb_build_object('date',guide_versions.payload->'date')),updated_at=now()",[slug,title,JSON.stringify(data),published]);
   res.json({ok:true});
 }));
}