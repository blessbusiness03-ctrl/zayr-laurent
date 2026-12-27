import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { rupee } from '../utils/format.js';
import SignatureViewer from './SignatureViewer.jsx';
import '../styles/signature.css';

const themes={red:'#621835',gold:'#624023',silver:'#253655',green:'#0d463a',pink:'#753e50',plum:'#34203f'};
function theme(p) {
  const key=p.details?.hero?.theme;
  if(Object.hasOwn(themes,key))return themes[key];
  const text=[p.name,...(p.details?.colours||[])].join(' ').toLowerCase();
  return Object.entries(themes).find(([name])=>text.includes(name))?.[1] || themes.plum;
}
function approved(products){
  const live=products.filter(p=>p.status==='active' && p.image);

  return live.slice().sort((a,b)=>Number(b.featured)-Number(a.featured)||(a.details?.hero?.rank??100)-(b.details?.hero?.rank??100));
}
export default function SignatureHero({ products, study='' }) {
  const [index,setIndex]=useState(0);
  const [variant,setVariant]=useState(-1);
  const [panel,setPanel]=useState(false);
  const [paused,setPaused]=useState(false);
  const [picture,setPicture]=useState(null);
  const [photoMode,setPhotoMode]=useState(false);
  const [explore,setExplore]=useState(false);
  const [focus,setFocus]=useState(false);
  const [visible,setVisible]=useState(false);
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion:reduce)').matches);
  const [leaving,setLeaving]=useState(0);
  const root=useRef(null), exit=useRef(null);
  const list=approved(products);
  const position=list.length ? index%list.length : 0;
  const item=list[position];
  const config=item?.details?.hero || {};
  const options=(config.options||[]).filter(o=>o.label && (!o.sku || products.some(p=>p.sku===o.sku && p.status==='active' && p.stock>0)));
  const choice=options[variant];
  const sku=choice?.sku && products.find(p=>p.status==='active' && p.sku===choice.sku && p.stock>0);
  const product=sku||item;
  const photo=product?.images?.[picture??(sku?0:choice?.photo??config.photo??0)] || product?.image;
  const draft=study && !choice && !config.model && item?.slug==='crimson-royale-8-piece-collection';
  const model=draft?study:choice ? choice.model || sku?.details?.hero?.model : config.model;
  const motion=!reduced && config.animate!==false;
  const play=motion && visible && !paused && !panel && !explore && !focus;
  const count=list.length;
  function change(step){
    if(count<2 || leaving || explore)return;
    function advance(){
      setIndex((position+step+count)%count);
      setPicture(null);setPhotoMode(false);setPanel(false);setVariant(-1);setLeaving(0);
    }
    if(!motion)return advance();
    setLeaving(step);exit.current=setTimeout(advance,320);
  }
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion:reduce)');
    const update=()=>setReduced(media.matches);
    media.addEventListener('change',update);
    let inside=false;
    const visibility=()=>setVisible(inside && !document.hidden);
    const observer=new IntersectionObserver(([entry])=>{inside=entry.isIntersecting;visibility();});
    observer.observe(root.current);
    document.addEventListener('visibilitychange',visibility);
    return ()=>{observer.disconnect();clearTimeout(exit.current);media.removeEventListener('change',update);document.removeEventListener('visibilitychange',visibility);};
  },[]);
  useEffect(()=>{
    if(!play || count<2 || leaving)return;
    const timer=setTimeout(()=>change(1),8500);
    return ()=>clearTimeout(timer);
  },[play,position,count,leaving]);
  const title=item?.name.split(/\s+(?=\d+[- ]piece\b)/i);
  const path='/product/'+product?.slug;
  const description=config.copy || (item?.slug==='crimson-royale-8-piece-collection'
    ? 'An expression of timeless elegance, beautifully crafted for your most unforgettable moments.'
    : [item?.details?.setIncludes, item?.details?.size, item?.material].filter(Boolean).join(' · ') || 'Discover the details of this design.');
  const quote=choice&&!sku;
  const personalise=<Link className="sig-primary" state={{signatureRequest:choice?.label}} to={path+'#customise'}
    onPointerMove={e=>{
      if(!motion||e.pointerType!=='mouse')return;
      const r=e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.translate=(e.clientX-r.left-r.width/2)*.04+'px '+(e.clientY-r.top-r.height/2)*.1+'px';
    }} onPointerLeave={e=>{e.currentTarget.style.translate='';}}>
    {choice?'Request this design':'Customise this design'}</Link>;
  return <section ref={root} className={'signature'+(!motion?' no-motion':'')+(!visible||paused?' still':'')}
    onFocus={e=>setFocus(!!e.target.closest('.sig-copy,.sig-stage'))} onBlur={()=>setFocus(false)}
    style={{'--tone':theme(product||{}),'--way':leaving || 1}}
    onPointerMove={e=>{
      if(!motion||e.pointerType!=='mouse')return;
      const r=root.current.getBoundingClientRect();
      root.current.style.setProperty('--lamp',((e.clientX-r.left)/r.width)*100+'% '+((e.clientY-r.top)/r.height)*100+'%');
    }}>
    {item ? <>
      <div className="sig-dust" aria-hidden="true">{Array.from({length:28},(_,i)=>
        <i key={i} style={{left:(i*37%99)+'%',top:(i*59%98)+'%',animationDelay:-i*.91+'s'}}/>)}</div>
      <div className={'sig-inner'+(leaving?' departing':'')} key={item.id}>
        <div className="sig-copy">
          <div className="sig-kicker">The signature collection</div>
          <h1>{title[0]}{title[1] && <em>{title.slice(1).join(' ')}</em>}</h1>
          <p className="sig-description">{description}</p>
          <div className="sig-price" aria-live="polite">{quote?'Request a Quote':rupee(product.price)}{product.stock<1?' / Sold out':''}</div>
          <p className="sig-support">{quote?'We will confirm the price for your selection.':'Price as shown. Personalise your colours, size and finish for a custom quote.'}</p>
          {panel && <div className="sig-options">
            <p>Choose a combination</p>
            {[{label:'As shown'},...options].map((o,i)=><button key={i} aria-pressed={variant===i-1} onClick={()=>{setExplore(false);setPicture(null);setPhotoMode(false);setVariant(i-1);}}>
              {o.color && <i style={{backgroundColor:o.color}}/>}{o.label}</button>)}
          </div>}
          <div className="sig-actions">
            {options.length&&!panel?<button className="sig-primary" onClick={()=>setPanel(true)}>Customise this design</button>:personalise}
            <Link className="sig-secondary" to={path}>View collection</Link>
          </div>
        </div>
        <div className="sig-stage">
          <SignatureViewer key={product.id+'-'+variant+'-'+model+photoMode} product={product} model={photoMode?null:model} photo={photo}
            motion={motion} paused={paused||!visible} speed={config.speed??1} change={change} onExplore={setExplore}/>
          {model && !explore && <button className="sig-compare" onClick={()=>{setPaused(true);setPhotoMode(!photoMode);}}>{photoMode?'Back to model':'Original photo'}</button>}
          {(!model||photoMode) && !explore && !choice && product.images?.length>1 && <div className="sig-photos">
            {product.images.map((src,i)=><button key={src} aria-label={'View photo '+(i+1)} aria-pressed={src===photo}
              onClick={()=>{setPicture(i);setPaused(true);}} />)}
          </div>}
          {draft && !photoMode && <small className="study-label">Approximate 3D view &middot; See original photo for details</small>}
        </div>
      </div>
      <div className="sig-nav">
        {count>1 && <>
          <button disabled={explore} aria-label="Previous design" onClick={()=>change(-1)}>&larr;</button>
          <span>{String(position+1).padStart(2,'0')}</span>
          <div className="sig-progress"><i key={position+'-'+play} className={play?'run':''}/></div>
          <span>{String(count).padStart(2,'0')}</span>
          <button disabled={explore} aria-label="Next design" onClick={()=>change(1)}>&rarr;</button>
        </>}
        {motion && <button aria-label={paused?'Play motion':'Pause motion'} onClick={()=>setPaused(!paused)}>{paused?'Play':'Pause'}</button>}
      </div>
    </> : <div className="sig-empty"><h1>Custom jewellery</h1><a href="#customise">Request a custom design</a></div>}
  </section>;
}
