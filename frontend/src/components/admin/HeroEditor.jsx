import { useState } from 'react';
import { createPortal } from 'react-dom';
import SignatureHero from '../SignatureHero.jsx';
import { api } from '../../api/client.js';
import { useAdmin } from '../../context/AdminContext.jsx';

function ModelField({url,onChange}) {
  const {adminKey}=useAdmin();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  async function upload(event){
    const file=event.target.files[0];
    if(!file)return;
    setBusy(true);setError('');
    try {onChange((await api.admin.uploadModel(adminKey,file)).url);}
    catch(e){setError(e.message);}
    finally{setBusy(false);}
  }
  return <div><label>GLB or embedded GLTF, up to 10 MB
    <input type="file" className="input" accept=".glb,.gltf" disabled={busy} onChange={upload}/>
  </label>
  {busy && <p>Uploading...</p>}
  {url && <button type="button" className="btn-sm" onClick={()=>onChange('')}>Remove model</button>}
  {error && <p role="alert">{error}</p>}</div>;
}

export default function HeroEditor({form,update}){
  const h=form.details?.hero||{};
  const [width,setWidth]=useState(0);
  const options=h.options||[];
  const item={...form,details:{...form.details,hero:{...h,showHero:true}},id:form.id||'preview',status:'active',image:form.images[0]};
  const patch=values=>update(old=>({...old,...values}));
  const amend=(i,values)=>update(old=>({...old,options:old.options.map((o,j)=>i===j?{...o,...values}:o)}));
  function photo(value,onChange){
    return <label>Fallback photo<select className="input" value={value||0} onChange={e=>onChange(Number(e.target.value))}>
      {form.images.map((url,i)=><option value={i} key={url}>Photo {i+1}</option>)}
    </select></label>;
  }
  return <details className="card hero-editor"><summary>Signature hero settings</summary>
    <p>Featured designs appear first. Use a lower position to show a piece earlier. Upload only assets approved for this product.</p>
    <fieldset><legend>3D presentation</legend>
    {['enable3D','showHero'].map(k=><label key={k}><input type="checkbox" checked={h[k]!==false} onChange={e=>patch({[k]:e.target.checked})}/>{k==='enable3D'?' Enable 3D':' Show on homepage'}</label>)}
    {[[ 'angle','Starting angle',0,360,1,0],['scale','Model scale',.5,1.1,.05,1],['minSize','Minimum wrist (cm)',12,24,.5,12],['maxSize','Maximum wrist (cm)',12,24,.5,24]].map(([k,label,min,max,step,v])=><label key={k}>{label} &middot; {h[k]??v}<input type="range" min={min} max={max} step={step} value={h[k]??v} onChange={e=>patch({[k]:Number(e.target.value)})}/></label>)}
    <p>Studio options for AL-CR-008. Leave fee blank for a manual quote.</p>
    <label>Customisation fee (INR)<input className="input" type="number" min="0" max="100000" value={h.customFee??''} onChange={e=>patch({customFee:e.target.value===''?null:Number(e.target.value)})}/></label>
    {Object.entries({crystals:['Crimson Red','Champagne Gold','Rose Pink','Crystal Clear','Emerald Green','Sapphire Blue'],finishes:['Silver','Gold','Rose Gold']}).map(([k,list])=><div key={k}>{list.map(v=><label key={v}><input type="checkbox" checked={(h[k]||list).includes(v)} onChange={e=>patch({[k]:e.target.checked?[...h[k],v]:(h[k]||list).filter(i=>i!==v)})}/> {v}</label>)}</div>)}
    </fieldset>
    <label>Button text<input className="input" maxLength={60} value={h.cta||''} onChange={e=>patch({cta:e.target.value})}/></label>
    <label>Button destination<select className="input" value={h.destination||'customise'} onChange={e=>patch({destination:e.target.value})}><option value="customise">Customise product</option><option value="details">Product details</option><option value="quote">New quote</option></select></label>
    <label>Lighting intensity<input type="range" min="0" max="1.5" step=".1" value={h.intensity??1} onChange={e=>patch({intensity:+e.target.value})}/></label>
    <label><input type="checkbox" checked={h.autoplay!==false} onChange={e=>patch({autoplay:e.target.checked})}/> Automatic slide changes</label>
    <label><input type="checkbox" checked={h.mobile==='photo'} onChange={e=>patch({mobile:e.target.checked?'photo':'standard'})}/> Use original photo on small screens</label>
    <label>Campaign copy<textarea className="input" maxLength={220} value={h.copy||''} onChange={e=>patch({copy:e.target.value})}/></label>
    <ModelField url={h.model} onChange={model=>patch({model})}/>
    {photo(h.photo,photo=>patch({photo}))}
    <label>Background<select className="input" value={h.theme||'auto'} onChange={e=>patch({theme:e.target.value})}>
      {['auto','red','gold','silver','green','pink','plum'].map(t=><option key={t}>{t}</option>)}
    </select></label>
    <label>Position<input className="input" type="number" min="0" max="999" value={h.rank??100} onChange={e=>patch({rank:Number(e.target.value)})}/></label>
    <label>Rotation speed<input type="range" min="0" max="2" step=".1" value={h.speed??1} onChange={e=>patch({speed:Number(e.target.value)})}/></label>
    <label><input type="checkbox" checked={h.animate!==false} onChange={e=>patch({animate:e.target.checked})}/> Enable motion</label>
    <p>Only add combinations you can supply. Set crystal colour, bead colour, size and finish in the label. Link an available SKU for its current price or leave blank for a quote.</p>
    {options.map((o,i)=><fieldset key={i}>
      <label>Combination<input className="input" maxLength={90} value={o.label} onChange={e=>amend(i,{label:e.target.value})}/></label>
      <label>Swatch <input type="color" value={o.color} onChange={e=>amend(i,{color:e.target.value})}/></label>
      <label>Product SKU<input className="input" value={o.sku||''} onChange={e=>amend(i,{sku:e.target.value.toUpperCase()})}/></label>
      {photo(o.photo,photo=>amend(i,{photo}))}
      <ModelField url={o.model} onChange={model=>amend(i,{model})}/>
      <button type="button" className="btn-sm" onClick={()=>patch({options:options.filter((_,j)=>i!==j)})}>Remove combination</button>
    </fieldset>)}
    <button type="button" className="btn-sm" disabled={options.length>=16} onClick={()=>patch({options:[...options,{label:'',color:'#cc1632'}]})}>Add combination</button>
    <button type="button" className="btn-sm" disabled={!item.image} onClick={()=>setWidth(1280)}>Preview hero</button>
    {width>0 && createPortal(<dialog className="hero-dialog" ref={el=>{if(el&&!el.open)el.showModal();}} onClose={()=>setWidth(0)}>
      <div>{[390,1280].map(n=><button key={n} type="button" className="btn" onClick={()=>setWidth(n)}>{n===390?'Mobile':'Desktop'}</button>)}
      <button type="button" className="btn" onClick={()=>setWidth(0)}>Close</button></div>
      <div style={{width,maxWidth:'100%',margin:'auto'}} onClickCapture={e=>{if(e.target.closest('a')){e.preventDefault();e.stopPropagation();}}}>
        <SignatureHero products={[item]}/>
      </div>
    </dialog>,document.body)}
  </details>;
}
