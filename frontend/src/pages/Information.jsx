import CrystalStudio from '../components/CrystalStudio.jsx';
﻿import {Link,useParams} from 'react-router-dom';
import {Contact} from './Home.jsx';
import {Business} from '../components/Business.jsx';
import {useSettings} from '../context/SettingsContext.jsx';
import CustomisePiece from '../components/CustomisePiece.jsx';
import {useSEO,breadcrumbSchema} from '../seo/useSEO.js';
import {info,policies,faq,base,articleSchema} from '../seo/public.js';
import {api} from '../api/client.js';
import {useFetch} from '../hooks/useFetch.js';
import {rupee} from '../utils/format.js';
export function Questions(){
 return faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>);
}
export default function Information({page}){
 const {slug}=useParams();
 const guides=useFetch(()=>page==='guides'?api.guides():Promise.resolve([]),[page]);
 const article=slug&&guides.data?.find(a=>a.slug===slug);
 const [title,description]=article?[article.title,article.description||article.content.slice(0,155)]:info[page];
 const settings=useSettings(),profile=settings.profile||{};
 const section=policies[page];
 const path='/'+page+(slug?'/'+slug:'');
 const meta=article?.metaTitle||title;
 useSEO({fullTitle:meta.includes('Zayr Laurent')?meta:undefined,title:meta,description,path,noindex:!!slug&&!article,image:article?.image||profile.shareUrl,
 jsonLd:[breadcrumbSchema([{name:'Home',path:'/'},{name:title,path}]),...(article?[articleSchema(article)]:[])]});
 if(slug&&!article)return <section className="container section">{guides.loading?'Loading guide...':<Link to="/guides">Browse available guides</Link>}</section>;
 if(page==='custom-jewellery')return <section className="quote-page">
   <CrystalStudio/>
   <div className="quote-layout">
     <div className="quote-story">
       <div className="quote-photo" role="img" aria-label="Crimson and clear crystal bracelet with a floral charm"/>
       <div className="quote-intro">
         <span>THE CUSTOM STUDIO</span>
         <h1>Custom <em>jewellery</em></h1>
         <p>Choose a colour, adjust the fit or create a matching set. Share your idea and we’ll call you with a free quote.</p>
         <a href="#quote-form">Start your design &darr;</a>
       </div>
     </div>
     <div className="quote-panel" id="quote-form"><h2>Tell us about your design</h2>
       <p>For bracelets, include your wrist size in centimetres. If you have a date in mind, mention it here.</p>
       <CustomisePiece/>
     </div>
     <div className="quote-help">
       <details><summary>When will my design be ready?</summary>{profile.customTime||'Share your event date so we can check timing before you order.'}</details>
       <details><summary>Does a quote place an order?</summary>No. You can review the design, price and timing before deciding.</details>
       <nav className="read-next"><Link to="/shop">Explore jewellery</Link><Link to="/contact">Contact our team</Link></nav>
     </div>
   </div>
 </section>;
 return <><section className="container section narrow studio-faq zl-reading">
 <div className="reading-title"><Link className="eyebrow" to="/">Zayr Laurent</Link><h1>{title}</h1><p>{description}</p></div>
 {section&&<>
 {section==='Shipping'&&settings.payments&&<p>Standard shipping is {rupee(settings.shippingFee)} below {rupee(settings.freeShippingMin)} and free from that subtotal. Check your PIN and the final charge before confirming. <Link to="/track">Track an order</Link>.</p>}
 <Business section={section}/>
 {section==='Shipping'&&<><h2>Custom designs</h2><p>Ask for a preparation estimate with your quote. Check the proposed delivery date separately before payment.</p></>}
 {['Returns','Refunds','Cancellation'].includes(section)&&<><h2>Before you send an item</h2><p>Contact the store with the order ID. Ask us to confirm eligibility, evidence, charges and next steps for your specific item before posting it. For personalised pieces, check conditions when reviewing the quote.</p><p>{profile.returnsContact}</p></>}
 {section==='Privacy'&&<p>We use contact, order and design details to respond and fulfil requests. This browser stores your bag, recent designs, wishlist and checkout state. Optional shopping analytics can be switched off in the footer. Hosting, media and payment services may process requests and use cookies when enabled. A service enquiry does not opt you into marketing. Contact us with privacy or retention questions.</p>}
 {section==='Terms'&&<p>Check stock, specifications and your total including GST and shipping before booking. A design request is a request for a quote. Confirm pricing, availability, delivery arrangements and rights to use any reference images before ordering.</p>}
 </>}
 
 {page==='about'&&<>
 {Object.entries({description:'Our jewellery',story:'Our story',mission:'Our mission',philosophy:'Our design approach',collection:'Collections',quality:'Quality checks',packaging:'Packaging',commitment:'Customer care'}).map(([k,label])=>profile[k]&&<section key={k}><h2>{label}</h2><p>{profile[k]}</p></section>)}
 <h2>Designed around you</h2><p>Start with a piece from the collection or describe an idea of your own. Ask about colour, fit and matching pieces. Review the quote before you order.</p>
 {profile.studioUrl&&<img width="620" loading="lazy" src={profile.studioUrl} alt="Behind the scenes at Zayr Laurent"/>}
 {[profile.filmUrl,profile.unboxingUrl].filter(Boolean).map(url=><video key={url} controls preload="none" src={url}/>)}
 <Link className="text-link" to="/custom-jewellery">Request a free custom quote</Link></>}
 {['about','contact'].includes(page)&&<Business/>}
 {page==='faq'&&<Questions/>}
 {page==='guides'&&(!article?<div className="guide-list"><h2><Link to="/size-guide">Measure your wrist</Link></h2><h2><Link to="/jewellery-care">Care and storage</Link></h2>
 {guides.data?.map(a=><h2 key={a.slug}><Link to={'/guides/'+a.slug}>{a.title}</Link></h2>)}</div>:<article>
 {article.image&&<img src={article.image} alt={article.alt} width="600"/>}
 <p>{article.author} · {article.date?.slice(0,10)}</p><p style={{whiteSpace:'pre-line'}}>{article.content}</p>
 {article.related.split(',').map(x=>x.trim()).filter(x=>/^[\w-]+$/.test(x)).map(x=><p key={x}><Link to={'/product/'+x}>{x.replaceAll('-',' ')}</Link></p>)}
 {article.links.split(',').map(x=>x.trim()).filter(x=>/^\/[a-z0-9-]+$/.test(x)).map(x=><p key={x}><Link to={x}>{x.slice(1).replaceAll('-',' ')}</Link></p>)}</article>)}
 {page==='size-guide'&&<p>Measure twice. For an adjustable chain, check the usable length between the fastening points. Tell us whether you prefer a close or loose fit. <Link to="/shop?category=bracelets">Browse bracelets</Link></p>}
 {page==='jewellery-care'&&<p>Store pieces separately with clasps fastened so hooks do not snag beads. Avoid abrasive cleaners. Check the material-specific guidance on the product page.</p>}
 <nav className="read-next"><Link to="/shop">Explore jewellery</Link>{page!=='contact'&&<Link to="/contact">Contact our team</Link>}<Link to="/policies">Store policies</Link></nav>
 </section>{page==='contact'&&<Contact/>}</>;
}

