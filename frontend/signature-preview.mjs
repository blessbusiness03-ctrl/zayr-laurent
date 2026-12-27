// Loopback-only review build. Shopping and admin mutations are never proxied.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('./dist-study/',import.meta.url));
const types={'.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.html':'text/html; charset=utf-8'};
const items=JSON.parse(await readFile(new URL('./preview-assets/catalogue.json',import.meta.url),'utf8'));
function catalogue(path) {
  if(path==='/api/settings')return {payments:{},gstRate:.03,freeShippingMin:25000,shippingFee:99};
  if(path==='/api/products')return items;
  if(path==='/api/products/categories')return [];
  return items.find(p=>path==='/api/products/'+p.slug);
}
createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1:4186');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Robots-Tag','noindex');
  try{
    if(req.method!=='GET')return res.writeHead(403,{'Content-Type':'application/json'}).end(JSON.stringify({error:'Preview only. No data was submitted.'}));
    if(url.pathname.startsWith('/api/')){
      if(!/^\/api\/(products(\/[\w-]+)?|settings)$/.test(url.pathname))return res.writeHead(404).end();
      const json=JSON.stringify(catalogue(url.pathname));
      res.writeHead(200,{'Content-Type':'application/json'}).end(json);return;
    }
    const file=resolve(root,'.'+decodeURIComponent(url.pathname));
    if(!file.startsWith(root) && file+sep!==root)return res.writeHead(404).end();
    const target=extname(file)?file:resolve(root,'index.html');
    const body=await readFile(target);
    res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream'}).end(body);
  } catch {res.writeHead(503).end('Preview asset unavailable');}
}).listen(4186,'127.0.0.1',()=>console.log('Preview http://127.0.0.1:4186'));
