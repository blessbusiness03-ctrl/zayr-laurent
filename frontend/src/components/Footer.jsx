import {useState} from 'react';
import {Link} from 'react-router-dom';
import Logo from './Logo.jsx';
import SocialContacts from './SocialContacts.jsx';
import {consent} from '../analytics.js';
import {useSettings} from '../context/SettingsContext.jsx';
import {useFetch} from '../hooks/useFetch.js';
import {api} from '../api/client.js';
export default function Footer(){
 const [allow,setAllow]=useState(consent);
 const {profile:p}=useSettings();
 const {data}=useFetch(()=>api.categories(),[]);
 const groups={
  Shop:[['/shop','All jewellery'],...(data||[]).filter(c=>c.productCount>0).map(c=>['/shop?category='+c.id,c.name]),['/custom-jewellery','Custom jewellery'],['/shop?saved=1','Wishlist']],
  'Customer care':[['/contact','Contact us'],['/track','Track order'],['/shipping-policy','Shipping'],['/return-policy','Returns'],['/refund-policy','Refunds'],['/cancellation-policy','Cancellations']],
  'About and guides':[['/about','Our story'],['/guides','Guides'],['/size-guide','Size guide'],['/jewellery-care','Jewellery care'],['/faq','FAQs']],
  Legal:[['/privacy-policy','Privacy policy'],['/terms-and-conditions','Terms and conditions'],['/policies','Store information']]
 };
 return <footer className="footer"><div className="container footer-grid">
 <div><Logo/><p>Fashion jewellery and personal designs.</p><SocialContacts/>
 {p?.email&&<a href={'mailto:'+p.email}>{p.email}</a>}
 {p?.whatsapp&&<a href={'https://wa.me/'+p.whatsapp.replace(/\D/g,'')}>WhatsApp</a>}
 {['instagram','facebook','youtube','pinterest'].map(k=>p?.[k+'Url']&&<a key={k} href={p[k+'Url']}>{k}</a>)}</div>
 {Object.entries(groups).map(([heading,links])=><div key={heading}><h2>{heading}</h2>{links.map(([to,text])=><Link key={to} to={to}>{text}</Link>)}</div>)}</div>
 <p className="copyright">© Zayr Laurent · <label><input type="checkbox" checked={allow} onChange={e=>{try{localStorage.setItem('zl-measure',e.target.checked?'yes':'no');setAllow(e.target.checked);}catch{}}}/> Allow optional shopping analytics</label></p></footer>
}