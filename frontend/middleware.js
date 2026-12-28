import {itemList,articleSchema,faq,base,homeHeading,homeTitle,intro,productTitle,productDescription,productSchema,info,fit} from './src/seo/public.js';
import {imgUrl,rupee} from './src/utils/format.js';

// Keep /index.html outside the matcher so fetching the Vite shell never recurses.
export const config={matcher:'/((?!api/|assets/|index\\.html|robots\\.txt|sitemap(?:-[0-9]+)?\\.xml|.*\\.(?:png|jpg|svg|ico|webp|glb|woff2)$).*)'};
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c');
const link=(url,label)=>'<a href="'+esc(url)+'">'+esc(label)+'</a>';
const photo=(p,priority)=>p.image?'<img width="480" height="480" style="max-width:100%;height:auto" loading="'+(priority?'eager':'lazy')+'" src="'+esc(imgUrl(p.image,768))+'" alt="'+esc(p.details?.imageAlt||p.name)+'">':'';
const crumbs=items=>({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:base+path}))});
const headers={'content-type':'text/html; charset=utf-8','cache-control':'no-store'};
const failure=status=>new Response('<!doctype html><html lang="en-IN"><title>Zayr Laurent</title><meta name="robots" content="noindex"><h1>'+(status===404?'Page not found':'Store temporarily unavailable')+'</h1><a href="/">Back to Zayr Laurent</a> · <a href="/shop?search=1">Search jewellery</a> · <a href="/shop">All designs</a></html>',{status,headers:{...headers,...(status===503?{'retry-after':'60'}:{})}});
export async function renderStore(request,getShell,getData){
  const url=new URL(request.url);
  const path=url.pathname.replace(/\/+$/,'')||'/';
  const utility=/^\/(admin(?:\/.*)?|cart|checkout|track|order\/[^/]+)$/.test(path);
  const clean=utility?path:path.toLowerCase();
  if(clean!==url.pathname||['zayrlaurent.in','www.zayrlaurent.in'].includes(url.hostname)&&url.origin!==base){
    const origin=['zayrlaurent.in','www.zayrlaurent.in'].includes(url.hostname)?base:url.origin;
    return Response.redirect(origin+clean+url.search,301);
  }
  const query=url.searchParams;
  let seed,braceletPoster=false;
  let title=homeTitle,heading=homeHeading,desc=intro,canonical=path,body='',image=base+'/logo.svg',schema=[],product;
  let hide=utility;
  try{
    if(utility){
      title=heading='Zayr Laurent';desc='';canonical='/';
     }else if(/^\/guides\/[a-z0-9-]+$/.test(path)){
      const article=(await getData('/guides')).find(a=>a.published&&a.slug===path.slice(8));
      if(!article)return failure(404);
      heading=article.title;title=article.metaTitle||heading;desc=article.description||article.content.slice(0,155);
      image=article.image||image;
      body='<article>'+esc(article.content)+'</article>';schema=[articleSchema(article),crumbs([['Home','/'],[heading,path]])];
    }else if(Object.hasOwn(info,path.slice(1))){
      [title,desc]=info[path.slice(1)];heading=title;
      if(path==='/guides')body=(await getData('/guides')).filter(a=>a.published).map(a=>link('/guides/'+a.slug,a.title)).join(' ');
      if(path==='/faq')body=faq.map(([q,a])=>'<h2>'+esc(q)+'</h2><p>'+esc(a)+'</p>').join('');
      schema=[crumbs([['Home','/'],[title,path]])];
    }else if(/^\/product\/[a-z0-9-]+$/.test(path)){
      const p=await getData('/products/'+path.slice(9));
      if(!p||p.status!=='active')return failure(404);
      canonical='/product/'+encodeURIComponent(p.slug);
      if(path!==canonical)return Response.redirect(url.origin+canonical+url.search,301);
      seed={path:'/products/'+p.slug,data:p};product=p;heading=p.name;title=productTitle(p);desc=productDescription(p);
      image=p.image?new URL(p.image,base).href:image;
      schema=[productSchema(p),crumbs([['Home','/'],['Shop','/shop'],[heading,path]])];
      body=photo(p,true)+'<p>'+esc(rupee(p.price))+' &middot; '+(p.stock>0?'In stock':'Out of stock')+'</p><p>'+esc([p.material,p.details?.size,p.details?.setIncludes].filter(Boolean).join(' / '))+'</p>';
    }else if(path==='/'||path==='/shop'){
      const cat=path==='/shop'&&query.get('category');
      const rows=await getData('/products');
      if(!Array.isArray(rows))throw Error('Invalid catalogue');
      const live=rows.filter(p=>p.status==='active');
      if(!cat&&!hide&&!['q','sort','edit','saved'].some(k=>query.has(k)))seed={path:'/products',data:live.slice()};
      const list=cat?live.filter(p=>p.category===cat):live;
      if(path==='/')list.sort((a,b)=>Number(b.featured)-Number(a.featured)||(a.details?.hero?.rank??100)-(b.details?.hero?.rank??100));
      if(path==='/shop'){
        hide=['stock','max','adjustable','material','size','occasions','colours','q','search','saved','sort','edit'].some(k=>query.has(k));
        title=heading='Shop Fashion Jewellery Sets';
        const trail=[['Home','/'],['Shop','/shop']];
        if(cat){
          if(!list.length)return failure(404);
          canonical+='?category='+encodeURIComponent(cat);
          const cats=await getData('/products/categories');
          const name=cats.find(c=>c.id===cat)?.name;
          if(!name)return failure(404);
          title=heading=cat==='bracelets'?'Beaded bracelets for women':name;
          desc=cat==='bracelets'?fit:'Explore '+name+' at Zayr Laurent';
          trail.push([name,canonical]);
        }
        schema=[...(list.length?[itemList(list)]:[]),crumbs(trail)];
      }
      if(path==='/'){
        const first=list.find(p=>p.image&&p.details?.hero?.showHero!==false);
        const settings=first?.details?.hero;
        braceletPoster=first?.sku==='AL-CR-008'&&!settings?.model&&settings?.enable3D!==false&&settings?.mobile!=='photo';
      }
      image=list[0]?.image?new URL(list[0].image,base).href:image;
      body=list.map((p,i)=>'<article><h2>'+link('/product/'+p.slug,p.name)+'</h2>'+photo(p,i===0)+'<p>'+esc(rupee(p.price))+'</p></article>').join('');
      for(const cat of new Set(live.map(p=>p.category).filter(Boolean)))body+=link('/shop?category='+encodeURIComponent(cat),cat)+' ';
    }else return failure(404);
    const shell=await getShell();
    if(!shell.includes('<!--seo-->')||!shell.includes('<div id="root"></div>'))throw Error('Invalid shell');
    const full=title.endsWith('Zayr Laurent')?title:title+' | Zayr Laurent';
    const meta=(k,v)=>'<meta '+(k.startsWith('og:')||k.startsWith('product:')?'property':'name')+'="'+k+'" content="'+esc(v)+'">';
    const heroPhoto=(path==='/'||product)&&image!==base+'/logo.svg';
    const preload=braceletPoster?'<link rel="preload" as="image" fetchpriority="high" href="/crystal-poster.webp">':heroPhoto?'<link rel="preload" as="image" fetchpriority="high" href="'+esc(imgUrl(image,768))+'" '+(image.includes('res.cloudinary.com')?'imagesrcset="'+[320,480,768,product?1000:1200].map(n=>esc(imgUrl(image,n))+' '+n+'w').join(', ')+'" imagesizes="(max-width:700px) 95vw,(max-width:1300px) 50vw,720px"':'')+'>':'';
    const snapshot=seed&&json(seed);
    const tags=preload+(snapshot&&snapshot.length<180000?'<script id="catalogue-data" type="application/json">'+snapshot+'</script>':'')+'<title>'+esc(full)+'</title>'+meta('description',desc.length>160?desc.slice(0,157).trimEnd()+'\u2026':desc)+meta('robots',hide?'noindex, follow':'index, follow, max-image-preview:large')+
      (hide?'':'<link rel="canonical" href="'+esc(base+canonical)+'">')+
      ['og:','twitter:'].map(k=>meta(k+'title',full)+meta(k+'description',desc.slice(0,160))+meta(k+'image',image)+meta(k+'image:alt',full)).join('')+
      meta('og:url',base+canonical)+meta('og:type',product?'product':'website')+
      (product?meta('product:price:amount',product.price)+meta('product:price:currency','INR')+meta('product:availability',product.stock>0?'in stock':'out of stock'):'')+
      schema.map(o=>'<script type="application/ld+json" data-seo="page">'+json(o)+'</script>').join('');
    const nav=[['/','Zayr Laurent'],['/shop','Shop'],['/custom-jewellery','Custom designs'],['/about','About'],['/contact','Contact'],['/policies','Policies'],['/guides','Guides'],['/faq','FAQs']].map(a=>link(...a)).join(' &middot; ');
    const content=utility?'':'<main class="container section"><nav>'+nav+'</nav><h1>'+esc(heading)+'</h1><p>'+esc(desc)+'</p>'+body+'</main>';
    return new Response(shell.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/,()=>tags).replace('<div id="root"></div>',()=>'<div id="root">'+content+'</div>'),{headers});
  }catch(error){return failure(error.status===404?404:503);}
}
export default function middleware(request){
  const origin=new URL(request.url);
  const api=new URL(globalThis.process?.env?.VITE_API_URL||'https://api.zayrlaurent.in/api',origin).href.replace(/\/$/,'');
  async function read(url){
    const res=await fetch(url,{signal:AbortSignal.timeout(7500),cache:'no-store'});
    if(!res.ok)throw Object.assign(Error('Store unavailable'),{status:res.status});
    return res;
  }
  return renderStore(request,async()=> (await read(new URL('/index.html',origin))).text(),async path=>(await read(api+path)).json());
}
