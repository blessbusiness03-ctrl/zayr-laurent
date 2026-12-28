import {useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {useSettings} from '../context/SettingsContext.jsx';
import {base} from '../seo/public.js';
export function Support(){
 const {profile:p}=useSettings();
 const {pathname}=useLocation();
 const [blocked,block]=useState(false);
 useEffect(()=>{
  if(p?.iconUrl){const el=document.querySelector('link[rel="icon"]');if(el)el.href=p.iconUrl;}
  if(!p?.whatsapp)return;
  const check=()=>block([...document.querySelectorAll('.signature,.pdp-actions,.menu-open,.cart-drawer.open')].some(el=>{const r=el.getBoundingClientRect();return r.top<innerHeight&&r.bottom>innerHeight-120;}));
  check();window.addEventListener('scroll',check,{passive:true});return()=>window.removeEventListener('scroll',check);
 },[p,pathname]);
 if(!p?.whatsapp||blocked||/^\/(checkout|order|track|cart)/.test(pathname))return null;
 const product=/^\/product\/[a-z0-9-]+$/.test(pathname);
 function open(e){
   const name=document.querySelector('.pdp h1')?.textContent;
   const msg='Hello Zayr Laurent, could you share more details'+(product&&name?' about '+name+'? '+base+pathname:' about a design?');
   e.currentTarget.href='https://wa.me/'+p.whatsapp.replace(/\D/g,'')+'?text='+encodeURIComponent(msg);
 }
 return <a className="support-link" target="_blank" rel="noopener noreferrer" onClick={open} href={'https://wa.me/'+p.whatsapp.replace(/\D/g,'')} aria-label="Ask Zayr Laurent on WhatsApp">WhatsApp</a>;
}