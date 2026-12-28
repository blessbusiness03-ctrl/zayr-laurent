import {useState} from 'react';
import {useSettings} from '../context/SettingsContext.jsx';
import fields from './fields.js';
import {api} from '../api/client.js';
export function Business({section='Seller and support'}){
 const {profile}=useSettings();
 if(!profile||!Object.keys(fields[section]||{}).some(k=>profile[k]))return null;
 return <dl className="specs">{Object.entries(fields[section]).map(([k,label])=>profile[k]&&<div key={k}><dt>{label}</dt><dd>{/email$/i.test(k)?<a href={'mailto:'+profile[k]}>{profile[k]}</a>:k==='phone'?<a href={'tel:'+profile[k]}>{profile[k]}</a>:profile[k]}</dd></div>)}</dl>;
}
export function BusinessEditor({adminKey}){
 const {profile,retry}=useSettings();
 const [status,setStatus]=useState('');
 async function save(e){
   e.preventDefault();
   if(!window.confirm('Publish these public details, including any business address, policies and authorised media?'))return;
   const values=Object.fromEntries(new FormData(e.currentTarget));
   try{await api.admin.saveProfile(adminKey,values);setStatus('Published');retry();}
   catch(err){setStatus(err.message);}
 }
 return <details className="card"><summary>Public business details and policies</summary>
 {profile?<form onSubmit={save}><p>Zayr Laurent · Enter approved public information only. Leave unknown fields blank. Use active mailboxes and authorised photography only.</p>
 {Object.entries(fields).map(([name,group])=><details key={name}><summary>{name}</summary>
 {Object.entries(group).map(([key,label])=><label key={key}>{label}<textarea className="input" name={key} maxLength={1200} defaultValue={profile[key]||''}/></label>)}</details>)}
 <button className="btn btn-gold">Review and publish</button></form>:<p>Waiting for storefront settings.</p>}
 <p role="status">{status}</p></details>;
}