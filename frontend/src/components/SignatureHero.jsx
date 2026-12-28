import ClassicViewer from './ClassicViewer.jsx';
import classicSet from '../../preview-assets/classic-crimson-study.glb?url';
import classicBracelet from '../../preview-assets/classic-bracelet.glb?url';
import defaultStudy from '../../preview-assets/crimson-study.glb?url';
import bracelet from '../../preview-assets/bracelet.glb?url';
﻿import {Heart} from './Saved.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { rupee } from '../utils/format.js';
import SignatureViewer from './SignatureViewer.jsx';
import '../styles/signature.css';

import {theme,colours,artwork} from '../utils/palette.js';
function approved(products){
  const live=products.filter(p=>p.status==='active' && p.image && p.details?.hero?.showHero!==false);

  return live.slice().sort((a,b)=>Number(b.featured)-Number(a.featured)||(a.details?.hero?.rank??100)-(b.details?.hero?.rank??100));
}
export default function SignatureHero({ products, study=defaultStudy }) {
  const [classic,setClassic]=useState(()=>{try{return localStorage.getItem('zl-hero-view')==='classic'}catch{return false}});
  const [index,setIndex]=useState(0);
  const [variant,setVariant]=useState(-1);
  const [panel,setPanel]=useState(false);
  const [paused,setPaused]=useState(false);
  const [picture,setPicture]=useState(null);
  const [photoMode,setPhotoMode]=useState(false);

  const [modelVisible,setModelVisible]=useState(false);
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
  const draft=study && config.enable3D!==false && !choice && !config.model && item?.sku==='AL-CR-008';
  const model=config.enable3D===false?null:config.mobile==='photo' && matchMedia('(max-width:600px)').matches ? null : draft?study:choice ? choice.model || sku?.details?.hero?.model : config.model;
  const motion=!reduced && config.animate!==false;
  const play=config.autoplay!==false && motion && visible && !paused && !panel && !explore && !focus;
  const count=list.length;
  function change(step){
    if(count<2 || leaving || explore)return;
    function advance(){
      setMode("auto");setIndex((position+step+count)%count);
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
    const timer=setTimeout(()=>change(1),model&&!classic?38000:8500);
    return ()=>clearTimeout(timer);
  },[play,position,count,leaving,model,classic]);
  const Viewer=classic?ClassicViewer:SignatureViewer;
  const title=item?.name.split(/\s+(?=\d+[- ]piece\b)/i);
  const palette=theme(product||{});
  const [mode,setMode]=useState('auto');
  const art=!choice && artwork(product);
  const campaign=(mode==='campaign'||(mode==='auto'&&(classic||(!model&&config.mobile!=='photo'))))&&art;
  const solo=!!model && draft && (mode==='bracelet'||mode==='auto');
  const words=title?.[0].trim().split(/\s+/) || [];
  const split=words.length===2 && words[1]==='Royale';
  const path='/product/'+product?.slug;
  const description=config.copy || (item?.slug==='crimson-royale-8-piece-collection'
    ? 'Explore the red and clear bead details, then compare the set with the original photographs.'
    : [item?.details?.setIncludes, item?.details?.size, item?.material].filter(Boolean).join(' · ') || 'Discover the details of this design.');
  const quote=choice&&!sku;
  const personalise=<Link className="sig-primary" state={{signatureRequest:choice?.label}} to={choice?path+'#customise':config.destination==='details'?path:config.destination==='quote'?'/custom-jewellery':path+'#customise'}
    onPointerMove={e=>{
      if(!motion||e.pointerType!=='mouse')return;
      const r=e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.translate=(e.clientX-r.left-r.width/2)*.04+'px '+(e.clientY-r.top-r.height/2)*.1+'px';
    }} onPointerLeave={e=>{e.currentTarget.style.translate='';}}>
    {choice?'Request this design':config.cta||(config.destination==='details'?'View design':'Customise this design')}</Link>;
  return <section ref={root} className={'signature'+(!motion?' no-motion':'')+(!visible||paused?' still':'')}
    onFocus={e=>setFocus(!!e.target.closest('.sig-copy,.sig-stage'))} onBlur={()=>setFocus(false)}
    data-art={campaign || undefined} data-palette={palette} style={{...colours(product),'--way':leaving || 1}}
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
          <div className="sig-kicker">{classic?'Signature collection':product.category || 'Signature collection'} <Heart product={product}/></div>
          <h2>{split?<>{words[0]} <em>{words[1]}</em></>:title[0]}</h2>
          {title[1] && <p className="sig-set">{art==='ruby'?'8-piece bracelet & earring set':title.slice(1).join(' ')}</p>}
          {(!title[1] || config.copy) && <p className="sig-description">{description}</p>}
          <div className="sig-price" aria-live="polite">{quote?'Request a Quote':rupee(product.price)}{product.stock<1?' / Sold out':''}</div>
          <p className="sig-support">{quote?'We will confirm the price for your selection.':'Free custom quotes \u00b7 Prepaid orders only'}</p>
          {draft && <Link className="studio-open" to="/custom-jewellery#studio">Design your bracelet &#8599;</Link>}
          {panel && <div className="sig-options">
            <p>Choose a combination</p>
            {[{label:'As shown'},...options].map((o,i)=><button key={i} aria-pressed={variant===i-1} onClick={()=>{setExplore(false);setMode("auto");setPicture(null);setPhotoMode(false);setVariant(i-1);}}>
              {o.color && <i style={{backgroundColor:o.color}}/>}{o.label}</button>)}
          </div>}
          <div className="sig-actions">
            {options.length&&!panel?<button className="sig-primary" onClick={()=>setPanel(true)}>Customise this design</button>:personalise}
            <Link className="sig-secondary" to={path}>View product &#8599;</Link>
          </div>
        </div>
        <div className="sig-stage">
          <span className="sig-orbit" aria-hidden="true" />
          {campaign ? <div className="campaign" role="img" aria-label={product.name+' styled showcase'} /> : <>
          <Viewer solo={mode==='bracelet'} forceModel={mode==='bracelet'||mode==='model'} poster={solo?'/crystal-poster.webp':undefined} key={product.id+'-'+variant+'-'+mode+model+photoMode} product={product} onReady={setModelVisible} model={photoMode?null:classic&&model&&draft?(mode==='bracelet'?classicBracelet:classicSet):solo?bracelet:model} photo={photo}
            motion={motion} paused={paused||!visible} intensity={config.intensity??1} speed={config.speed??1} change={change} onExplore={setExplore}/>
          {!art && model && (modelVisible||photoMode) && !explore && <button className="sig-compare" onClick={()=>{setPhotoMode(!photoMode);}}>{photoMode?'Back to model':'Original photo'}</button>}
          {(!model||photoMode) && !explore && !choice && product.images?.length>1 && <div className="sig-photos">
            {product.images.map((src,i)=><button key={src} aria-label={'View photo '+(i+1)} aria-pressed={src===photo}
              onClick={()=>{setPicture(i);}} />)}
          </div>}
          {draft && model && !photoMode && <small className="study-label">{solo?'Single bracelet':'Full set'} &middot; Approximate 3D view</small>}
        </>}
          {art && !explore && <div className="view-switch">
            {['campaign','original',...(model?['model']:[]),...(model && draft?['bracelet']:[])].map((m,i)=><button key={m} aria-pressed={(mode==='auto'?(campaign?'campaign':solo?'bracelet':model?'model':'original'):mode)===m} onClick={()=>{setMode(m);if(classic)setPaused(true);setPhotoMode(m==='original');setPicture(null);}}>{['Showcase','Original photo','3D view','Bracelet'][i]}</button>)}
          </div>}
        </div>
      </div>
      <div className="sig-nav">
        {study&&<button type="button" onClick={()=>{
          try{localStorage.setItem('zl-hero-view',classic?'studio':'classic')}catch{}
          setClassic(!classic);setMode('auto');setPhotoMode(false);setPicture(null);setExplore(false);setModelVisible(false);
        }}>{classic?'New 3D':'Classic'}</button>}
        {count>1 && <>
          <button disabled={explore} aria-label="Previous design" onClick={()=>change(-1)}>&larr;</button>
          <span>{String(position+1).padStart(2,'0')}</span>
          <div className="sig-progress"><i key={position+'-'+play} style={{animationDuration:model&&!classic?'38s':'8.5s'}} className={play?'run':''}/></div>
          <span>{String(count).padStart(2,'0')}</span>
          <button disabled={explore} aria-label="Next design" onClick={()=>change(1)}>&rarr;</button>
        </>}
        {motion && <button aria-label={paused?'Play motion':'Pause motion'} onClick={()=>setPaused(!paused)}>{paused?'Play':'Pause'}</button>}
      </div>
    </> : <div className="sig-empty"><h2>Custom jewellery</h2><a href="#customise">Request a custom design</a></div>}
  </section>;
}
