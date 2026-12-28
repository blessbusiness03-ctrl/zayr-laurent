import {useState,useEffect} from 'react';
import {api} from '../../api/client.js';
import {useAdmin} from '../../context/AdminContext.jsx';
const drafts=[["How to measure your wrist for a bracelet","Wrap a strip of paper around the point where you wear your bracelet. Mark the overlap and measure the flat strip in centimetres. Repeat once. Send the actual measurement and your fit preference separately so extra space is not counted twice."],["How to care for artificial jewellery","Apply perfume before putting on your jewellery. After wear, wipe each piece with a dry soft cloth and inspect the links. Check the specific material instructions before using a liquid cleaner."],["How to choose crystal bracelets","Look at the beads against light and dark backgrounds. Ask for a close-up of the cut, the connecting thread and the clasp. Check the width at the thickest point against a sleeve you wear often."],["How to style fashion jewellery","Start with the neckline and cuffs of your outfit. Pair textured sleeves with one slim bracelet or leave space around a floral cuff. Take a photograph in the light you expect at the event."],["Choosing jewellery for gifting","Check whether the recipient wears pierced earrings and how they like bracelets to fit. Ask for the usable length rather than relying on a size label. Confirm the return terms before requesting a personalised detail."],["How to store artificial jewellery","Close clasps before storing chains. Separate earrings from beaded strands to avoid snags and keep pairs together in dry soft pouches. Check that a storage lid does not compress raised beads."],["Matching bracelets and earrings","Pick one shared detail such as bead colour or metal tone. Compare both pieces under the same light. If one piece has a large motif, try repeating just its smallest colour accent in the other."],["Choosing jewellery for an occasion","Check what your hands will be doing. For a long meal, test whether the bracelet catches a cuff or rests on the table. For an evening event, compare the finish under warm and cool indoor light."],["Gold-tone or silver-tone jewellery","Compare the colour against the actual outfit and any metal hardware on your bag. Tone describes appearance. Read the base material and plating separately before making a choice."],["Choosing an adjustable bracelet","Ask for the shortest and longest wearable lengths. Compare your wrist measurement with both ends and check where the extender hangs when fastened. A wide bead cluster can change how a bracelet sits."]];
export function ArticleEditor(){
 const {adminKey}=useAdmin();
 const [saved,list]=useState([]),[form,set]=useState({}),[message,say]=useState('');
 const load=()=>api.admin.guides(adminKey).then(list).catch(e=>say(e.message));
 useEffect(()=>{load();},[]);
 async function save(published){
   if(published&&!window.confirm('Approve this article and its media for publication?'))return;
   try{await api.admin.guide(adminKey,{...form,published});say(published?'Published':'Saved privately');load();}catch(e){say(e.message);}
 }
 return <section className="card"><h2>Jewellery guides</h2>
 <p>Choose a private starting point, edit and verify it before approval.</p>
 {[...saved,...drafts.map(([title,content])=>({title,content,slug:title.toLowerCase().replaceAll(' ','-')}))].map((a,i)=><button className="btn-sm" key={i} onClick={()=>set(a)}>{a.title} · {a.published?'public':'draft'}</button>)}
 {['title','slug','metaTitle','description','image','alt','author','category','content','related','links'].map(k=><label key={k}>{k}<textarea rows={k==='content'?7:1} className="input" value={form[k]||''} onChange={e=>set({...form,[k]:e.target.value})}/></label>)}
 <p>Related product slugs and internal paths are comma separated. Dates are recorded when saved.</p>
 <button className="btn-sm" onClick={()=>save(false)}>Save draft</button><button className="btn-sm" onClick={()=>save(true)}>Approve article</button>
 <p role="status">{message}</p></section>;
}