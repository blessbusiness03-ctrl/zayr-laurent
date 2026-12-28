import {query} from '../db.js';
import {randomUUID} from 'node:crypto';
import {ah,HttpError} from '../utils/http.js';
const sessions=new Map();
export function previewSession(req,res,next){
  for(const [id,end] of sessions)if(end<Date.now())sessions.delete(id);
  const current=req.headers.cookie?.match(/(?:^|; )zl_media=([a-f0-9-]+)/)?.[1];
  if(!sessions.has(current)){
    const id=randomUUID();
    sessions.set(id,Date.now()+900000);
    res.cookie('zl_media',id,{httpOnly:true,secure:req.secure,sameSite:'strict',maxAge:900000,path:'/api/media'});
  }
  next();
}
export function validImage(file){
 const b=file.buffer,first=b.toString('ascii',0,12);
 return file.mimetype==='image/png'&&b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'||
 file.mimetype==='image/jpeg'&&b.subarray(0,3).toString('hex')==='ffd8ff'||
 file.mimetype==='image/webp'&&first.startsWith('RIFF')&&first.endsWith('WEBP')||
 file.mimetype==='image/avif'&&first.endsWith('ftypavif');
}
export async function protect(file,mime=file.mimetype,write=query){
 const id=randomUUID();
 await write('INSERT INTO media_vault (id,mime,content) VALUES($1,$2,$3)',[id,mime,file.buffer]);
 return '/api/media/'+id;
}
export const serve=ah(async(req,res)=>{
 const id=req.params.id, url='/api/media/'+id;
 const token=req.headers.cookie?.match(/(?:^|; )zl_media=([a-f0-9-]+)/)?.[1];
 if(!(sessions.get(token)>Date.now())){
   const allowed=await query(`SELECT 1 FROM products WHERE status='active' AND
    (images ? $1 OR details->'hero'->>'model'=$1 OR details->'hero'->'options' @> $2::jsonb)
    UNION ALL SELECT 1 FROM product_reviews r JOIN products p ON p.id=r.product_id WHERE r.approved AND r.permission AND p.status='active' AND r.media=$1 LIMIT 1`,[url,JSON.stringify([{model:url}])]);
   if(!allowed.rowCount)throw new HttpError(404,'File not found.');
 }
 const r=(await query('SELECT mime,content FROM media_vault WHERE id=$1',[id])).rows[0];
 if(!r)throw new HttpError(404,'File not found.');
 res.type(r.mime).set({'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Content-Security-Policy':"default-src 'none'"}).send(Buffer.from(r.content));
});