import Importer from './Importer.jsx';
import {useState,useEffect} from 'react';
import {Link} from 'react-router-dom';
import {useAdmin} from '../../context/AdminContext.jsx';
import {api} from '../../api/client.js';
import {BusinessEditor} from '../../components/Business.jsx';
import {useSettings} from '../../context/SettingsContext.jsx';
import {estimateTotals,rupee} from '../../utils/format.js';
import {productTitle,productDescription,productSchema} from '../../seo/public.js';
import {ArticleEditor} from './ArticleEditor.jsx';

export function suggestions(p){
  const d=p.details||{},kind=p.category||'jewellery';
  const words=[...(d.colours||[]),d.size,p.material,d.setIncludes].filter(Boolean);
  const summary=[p.name,words.join(' / ')].filter(Boolean).join(' — ');
  return {name:p.name||[d.collection,...words,kind].filter(Boolean).join(' '),
    seoTitle:productTitle({...p,seoTitle:''}).slice(0,70),
    seoDescription:(summary+'. View original photos and ask Zayr Laurent about a personalised design.').slice(0,160),
    description:[summary,d.closure?'Closure: '+d.closure:'',d.care].filter(Boolean).join('\n'),
    imageAlt:[p.name,...(d.colours||[])].join(' '),tags:[kind,...words].join(', ').slice(0,240)};
}
function review(p,list){
 const tests={'Missing SEO title':!p.seoTitle,'Missing meta description':!p.seoDescription,'Missing description':!p.description,'Missing alt':!p.details?.imageAlt||p.images?.some((_,i)=>i>0&&!p.details?.alts?.[i]),'Missing product data':!p.material||!p.details?.setIncludes||!p.images?.length||!p.price||p.stock==null,
 'Duplicate title':list.some(q=>q.id!==p.id&&productTitle(q).toLowerCase()===productTitle(p).toLowerCase()),
 'Duplicate description':list.some(q=>q.id!==p.id&&productDescription(q)===productDescription(p)),
 'Duplicate slug':list.some(q=>q.id!==p.id&&p.slug&&p.slug===q.slug)};
 return Object.keys(tests).filter(k=>tests[k]);
}
function Shipping(){
 const settings=useSettings();
 const [amount,set]=useState(0);
 if(!settings.payments)return null;
 return <details className="care"><summary>Shipping scenarios · preview only</summary>
 <label>Bag subtotal<input type="number" min="0" className="input" value={amount} onChange={e=>set(Math.max(0,Number(e.target.value)))}/></label>
 {[settings.freeShippingMin,799,999,1499].map((min,i)=><p key={i}>{!i?'Current threshold':'Scenario'} {rupee(min)} · payable {rupee(estimateTotals(amount,{...settings,freeShippingMin:min}).total)}</p>)}
 <p>Only an approved server configuration change to FREE_SHIPPING_MIN affects checkout.</p></details>;
}
export default function Manager({mode}){
 const {adminKey,handleError}=useAdmin();
 const [data,setData]=useState(null),[message,say]=useState(''),[search,find]=useState(''),[filter,select]=useState(''),[busy,setBusy]=useState(false);
 const load=async()=>{const [products,flow]=await Promise.all([api.admin.products(adminKey),api.admin.workflow(adminKey)]);setData({products,...flow});};
 useEffect(()=>{load().catch(e=>say(handleError(e).message));},[adminKey]);
 async function run(fn){
   if(busy)return;
   setBusy(true);say('');
   try{await fn();await load();say('Saved');}catch(e){say(handleError(e).message);}finally{setBusy(false);}
 }
 if(mode==='content')return <div><h1>Website content</h1><BusinessEditor adminKey={adminKey}/><Shipping/><ArticleEditor/></div>;
 if(!data)return <p role="status">{message||'Loading catalogue...'}</p>;
 const {entries,history,products}=data;
 const seo=mode==='seo';
 const pending=entries.filter(p=>['ready-for-review','needs-details'].includes(p.state));
 const all=[...new Map([...products,...entries.filter(p=>p.state!=='published')].map(p=>[p.id,p])).values()];
 const shown=(seo?all:entries).filter(p=>(p.name+' '+p.sku+' '+p.slug).toLowerCase().includes(search.toLowerCase())&&(!filter||review(p,all).includes(filter)||p.state===filter));
 const flags=[...new Set(all.flatMap(p=>review(p,all)))];
 function bulk(){if(window.confirm('Fill missing metadata in private drafts only?'))run(async()=>{
   for(const p of shown.filter(p=>!p.state||pending.includes(p))){
    const s=suggestions(p);
    await api.admin.saveProduct(adminKey,p.id,{...p,seoTitle:p.seoTitle||s.seoTitle,seoDescription:p.seoDescription||s.seoDescription,details:{...p.details,imageAlt:p.details?.imageAlt||s.imageAlt}});
   }
 });}
 function decide(p,action,target){
  if(action==='approve-publish'&&!window.confirm('Approve this exact revision, its photos, price and hero for publication?'))return;
  run(()=>api.admin.decide(adminKey,p.id,{revision:p.revision,action,target}));
 }
 return <div className="manager">
 <h1>{seo?'SEO manager':'Product approvals'}</h1>
 <p>{products.filter(p=>p.status==='active').length} published · {all.length} designs · {all.filter(p=>p.status==='draft').length} drafts · {pending.length} pending · {entries.filter(p=>p.state==='failed').length} failed imports</p>
 {seo&&<div className="manager-tools">{flags.map(flag=><button className="btn-sm" key={flag} onClick={()=>select(flag)}>{flag} · {all.filter(p=>review(p,all).includes(flag)).length}</button>)}</div>}
 <p role="status">{message}</p>
 {!seo&&<Importer adminKey={adminKey} reload={load}/>}
 {seo&&<button className="btn-sm" onClick={async()=>{try{const feed=await api.admin.merchant(adminKey);say(feed.reason||JSON.stringify(feed.items));}catch(e){say(e.message);}}}>Merchant feed readiness</button>}
 <div className="manager-tools"><input className="input" placeholder="Find by name, SKU or slug" aria-label="Find a design" value={search} onChange={e=>find(e.target.value)}/>
 <select aria-label="Filter designs" className="input" value={filter} onChange={e=>select(e.target.value)}><option value="">All designs</option>{[...flags,...new Set(entries.map(p=>p.state))].map(k=><option key={k}>{k}</option>)}</select>
 <Link className="btn-sm" to="/admin/products/new">New draft</Link>
 {seo&&<><button className="btn-sm" disabled={busy} onClick={bulk}>Prepare SEO drafts</button><a className="btn-sm" download="catalogue-checks.json" href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(shown.map(p=>({slug:p.slug,issues:review(p,all)}))))}>Export report</a><button className="btn-sm" onClick={async()=>{
 try{const result=await fetch('/sitemap.xml');const xml=new DOMParser().parseFromString(await result.text(),'application/xml');
 if(!result.ok||xml.querySelector('parsererror')||!xml.querySelector('urlset'))throw Error();
 const live=products.filter(p=>p.status==='active');
 const urls=Array.from(xml.querySelectorAll('url>loc')).map(e=>e.textContent);
 const missing=live.filter(p=>!urls.some(u=>u.endsWith('/product/'+p.slug)));
 say(urls.length+' sitemap URLs. Missing product links: '+(missing.map(p=>p.slug).join(', ')||'none'));
 }catch{say('Sitemap could not be checked. Retry later.');}
 }}>Check sitemap</button></>}</div>
 {!shown.length&&<p>No matching revisions. Edit a product and save a draft to start.</p>}
 {shown.map(p=><section className="card" key={p.id}>
 <small>{p.state||p.status} {p.revision&&' · Revision '+p.revision}</small>
 <h2>{p.name||'Untitled design'}</h2><p>{p.sku} · {p.price?rupee(p.price):'Price needed'} · Stock {p.stock??'unknown'}</p>
 {p.images?.[0]&&<img style={{objectFit:"cover",borderRadius:8}} width="110" height="110" alt={p.name} src={p.images[0].replace('/image/upload/','/image/upload/f_auto,q_auto,c_limit,w_320/')}/>}
 <p>{[...new Set([...(p.issues||[]),...review(p,all)])].join(' / ')}</p>
 <details><summary>Search, social and structured data preview</summary><h3>{productTitle(p)} | Zayr Laurent</h3><small>www.zayrlaurent.in/product/{p.slug}</small><p>{productDescription(p)}</p><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(productSchema({...p,status:'active'}),null,2)}</pre><Link to="/guides">Guides</Link> · /shop?category={p.category}</details>
 <div className="manager-tools"><Link className="btn-sm" to={'/admin/products/'+p.id}>Edit</Link>
 {pending.includes(p)&&<><button className="btn-sm" disabled={busy||!!p.issues.length} onClick={()=>decide(p,'approve-publish')}>Approve and publish</button>
 <button className="btn-sm danger" disabled={busy} onClick={()=>decide(p,'reject')}>Reject</button></>}
 {p.state==='published'&&<button className="btn-sm" onClick={()=>run(()=>api.admin.patchProduct(adminKey,p.id,{status:'draft'}))}>Unpublish</button>}
 </div>
 {p.revision&&<details><summary>Revision history and restore</summary>{history.filter(r=>r.product_id===p.id).map(r=><p key={r.revision}>{r.recorded_at} · {r.actor} · {r.action} · {r.state} <button type="button" disabled={busy} onClick={()=>decide(p,'restore',r.revision)}>Restore draft #{r.revision}</button></p>)}</details>}
 </section>)}</div>;
}