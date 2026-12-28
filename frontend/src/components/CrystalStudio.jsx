import {useState,useRef,useEffect} from 'react';
import {Link} from 'react-router-dom';
import {useFetch} from '../hooks/useFetch.js';
import {api} from '../api/client.js';
import viewerModel from '../../preview-assets/bracelet.glb?url';
import setModel from '../../preview-assets/crimson-study.glb?url';
import SignatureViewer from './SignatureViewer.jsx';
import CustomisePiece from './CustomisePiece.jsx';
import {colours} from '../utils/palette.js';
import '../styles/signature.css';

const gems={'Crimson Red':'#bd0624','Champagne Gold':'#e6a050','Rose Pink':'#ea7198','Crystal Clear':'#f9fbff','Emerald Green':'#04885a','Sapphire Blue':'#295ada'};
const metals={Silver:'#faf6f1',Gold:'#ffca61','Rose Gold':'#ffa288'};
const summary=d=>[d.crystal,d.finish,d.size+' cm'].join(' / ');
function useRotation(){
 const [pause,toggle]=useState(()=>matchMedia('(prefers-reduced-motion:reduce)').matches);
 useEffect(()=>{
   const media=matchMedia('(prefers-reduced-motion:reduce)');
   const stop=()=>{if(media.matches)toggle(true)};
   media.addEventListener('change',stop);
   return ()=>media.removeEventListener('change',stop);
 },[]);
 return [pause,<button type="button" onClick={()=>toggle(!pause)}>{pause?'Rotate':'Pause'}</button>];
}
export function ProductViews({p,children}){
 const [mode,set]=useState('Original photos');
 const [pause,button]=useRotation();
 const h=p.details?.hero||{};
 const model=h.enable3D!==false&&(h.model||(p.sku==='AL-CR-008'&&setModel));
 const video=/^https:\/\//.test(p.details?.video||'');
 if(!model&&!video)return children;
 return <>
 <div className="product-views">{['Original photos',model&&'360\u00b0 view',video&&'Video'].filter(Boolean).map(k=><button key={k} aria-pressed={k===mode} onClick={()=>set(k)}>{k}</button>)}</div>
 {mode==='Video'?<video controls playsInline src={p.details.video} width="100%"/>:mode==='Original photos'?children:
 <div className="crystal-area"><SignatureViewer product={p} photo={p.image} model={model} motion={h.animate!==false} paused={pause} speed={h.speed??1}/>
 {h.animate!==false&&button}<p>3D visualisation &middot; Check original photos for details.</p></div>}
 {model&&p.sku==='AL-CR-008'&&<Link className="text-link" to="/custom-jewellery#studio">Personalise a crystal bracelet</Link>}
 </>;
}
export default function CrystalStudio(){
 const products=useFetch(()=>api.products(),[]);
 const p=products.data?.find(v=>v.sku==='AL-CR-008'&&v.status==='active');
 const h=p?.details?.hero||{};
 const crystal=h.crystals||Object.keys(gems),finish=h.finishes||Object.keys(metals);
 const min=h.minSize??12,max=h.maxSize??24;
 if(products.error)return <button onClick={products.reload}>Retry bracelet studio</button>;
 if(!p||h.enable3D===false||!crystal.length||!finish.length||min>max)return null;
 return <Workshop {...{p,crystal,finish,min,max,h}}/>;
}
function Workshop({p,crystal,finish,min,max,h}){
 const [design,change]=useState({id:p.id,crystal:crystal[0],finish:finish[0],size:Math.min(max,Math.max(min,16))});
 const [pause,button]=useRotation();
 const [photo,switchPhoto]=useState(false),[ready,setReady]=useState(false);
 const [message,say]=useState(''),[editing,edit]=useState(-1),[request,ask]=useState(false);
 const capture=useRef(null),container=useRef(null);
 const key='zl-studio.1.'+p.id;
 const [saved,save]=useState(()=>{
   try{return JSON.parse(localStorage.getItem(key)||'[]').filter(d=>d.id===p.id&&crystal.includes(d.crystal)&&finish.includes(d.finish)&&d.size>=min&&d.size<=max&&d.image?.startsWith('data:image/jpeg;base64,')).slice(0,3)}
   catch{return []}
 });
 useEffect(()=>{if(location.hash==='#studio')container.current.scrollIntoView({block:'start'});else if(location.hash==='#quote-form')document.getElementById('quote-form')?.scrollIntoView()},[]);
 function update(fields){change({...design,...fields});say('');ask(false)}
 function persist(list){
   try{localStorage.setItem(key,JSON.stringify(list));save(list);edit(-1);say('Saved on this browser.')}
   catch{say('Storage unavailable. Download the preview instead.')}
 }
 function store(){
   const image=capture.current?.();
   if(!image||photo)return;
   const next=saved.slice();
   next[editing<0?next.length:editing]={...design,image};
   persist(next);
 }
 const valid=design.size>=min&&design.size<=max&&Number.isInteger(design.size*2);
 function download(image){
   if(!image)return;
   const link=document.createElement('a');link.download='Zayr-Laurent-design.jpg';link.href=image;link.click();
 }
 return <section ref={container} id="studio" className="workshop">
   <div className="crystal-area" style={colours({details:{colours:[design.crystal]}})}>
    <small>CRIMSON ROYALE / AL-CR-008</small>
    <SignatureViewer key={String(photo)} product={p} photo={p.image} model={photo?null:viewerModel}
       motion={h.animate!==false} speed={h.speed??1} paused={pause} capture={capture} onReady={setReady}
       gem={gems[design.crystal]} metal={metals[design.finish]}/>
    {!photo&&h.animate!==false&&button}
    <button onClick={()=>switchPhoto(!photo)}>{photo?'Back to 3D':'Original photo'}</button>
    <p>{photo?'Original set \u00b7 Custom options are not shown.':'Approximate 3D bracelet \u00b7 Drag to rotate. Wrist size is for your quote only.'}</p>
   </div>
   <div className="work-options">
    <h2>Design your bracelet</h2>
    {Object.entries({crystal,finish}).map(([field,list])=><fieldset key={field}>
      <legend>{field==='crystal'?'Crystal':'Metal finish'} &middot; {design[field]}</legend>
      {list.map(label=><button key={label} title={label} aria-label={label} aria-pressed={design[field]===label} style={{'--stone':(field==='crystal'?gems:metals)[label]}} onClick={()=>{switchPhoto(false);update({[field]:label})}}/>)}
    </fieldset>)}
    <label>Wrist size (cm) <input aria-label="Wrist size in centimetres" type="number" min={min} max={max} step=".5" value={design.size} onChange={e=>update({size:e.target.value===''?'':Number(e.target.value)})}/></label>
    <input aria-label="Wrist size slider" type="range" min={min} max={max} step=".5" value={design.size||min} onChange={e=>update({size:Number(e.target.value)})}/>
    <Link to="/size-guide">How to measure your wrist</Link>
    <p>{valid?(h.customFee==null?'Custom price confirmed by quote.':'Customisation fee INR '+h.customFee+' \u00b7 Final price by quote.'):'Choose '+min+' to '+max+' cm in half-centimetre steps.'}</p>
    <button disabled={!valid||!ready||photo||(editing<0&&saved.length===3)} onClick={store}>{editing>=0?'Update design':'Save my design'}</button>
    <button disabled={!ready||photo} onClick={()=>download(capture.current?.())}>Download image</button>
    <button disabled={!valid} className="primary-quote" onClick={()=>ask(true)}>Request custom quote</button>
    <p role="status">{message}</p>
    {request&&<CustomisePiece key={summary(design)} design={summary(design)} configuration={design} onRemove={()=>ask(false)}/>}
   </div>
   {!!saved.length&&<div className="studio-compare"><h2>Compare designs &middot; {saved.length}/3</h2>
   <p>Saved in this browser. Remove designs on shared devices.</p>
   <div>{saved.map((d,i)=><article key={i} className={editing===i?'chosen':''}>
    <img src={d.image} alt={summary(d)}/><p>{summary(d)}</p>
    <button onClick={()=>{const {image,...options}=d;change(options);edit(i);switchPhoto(false);ask(false);container.current.scrollIntoView()}}>Select &amp; edit</button>
    <button onClick={()=>download(d.image)}>Download</button>
    <button onClick={()=>persist(saved.filter((_,j)=>i!==j))}>Remove</button>
   </article>)}</div></div>}
 </section>
}
