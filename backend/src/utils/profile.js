import {query} from '../db.js';
import fields from './fields.js';
export async function readProfile(){
 return (await query('SELECT profile FROM storefront_profile WHERE singleton')).rows[0]?.profile||{};
}
export async function saveProfile(req,res){
 const profile={};
 for(const key of Object.values(fields).flatMap(section=>Object.keys(section))){
   const raw=req.body?.[key];
   if(!raw)continue;
   const v=typeof raw==='string'?raw.trim():'';
   const invalid=()=>res.status(400).json({error:'Check '+key+' before publishing.'});
   if(!v||v.length>1200||/[<>]/.test(v))return invalid();
   if(/email$/i.test(key)&&!/^\S+@[^@\s]+\.\S+$/.test(v))return invalid();
   if(['phone','whatsapp'].includes(key)&&!/^\+?\d{10,15}$/.test(v))return invalid();
   if(key==='pin'&&!/^[1-9]\d{5}$/.test(v))return invalid();
   if(key==='gstin'&&!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(v))return invalid();
   if(key.endsWith('Url')){
     try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password)return invalid();}catch{return invalid();}
   }
   profile[key]=v;
 }
 await query('INSERT INTO storefront_profile(singleton,profile) VALUES(true,$1) ON CONFLICT(singleton) DO UPDATE SET profile=EXCLUDED.profile',[JSON.stringify(profile)]);
 res.json(profile);
}