import { useEffect, useRef, useState } from 'react';
import ProductImage from './ProductImage.jsx';

export default function SignatureViewer({product, photo, model, motion, paused, speed, change, onExplore}) {
  const host=useRef(null), canvas=useRef(null), engine=useRef(null), origin=useRef(null);
  const [status,setStatus]=useState('loading');
  const [explore,setExplore]=useState(false);
  const [full,setFull]=useState(false);
  const [detail,setDetail]=useState(false);
  const state=useRef({x:0,y:0,motion,paused,speed,explore});
  const ready=status==='ready';
  function view(next){
    origin.current=null; setExplore(next); onExplore(next);
    if(!next){setFull(false);setDetail(false);}
  }
  useEffect(()=>{
    Object.assign(state.current,{motion,paused,speed,explore});
    engine.current?.update();
  },[motion,paused,speed,explore]);
  useEffect(()=>{
    if(!model)return;
    let active=true;
    const el=canvas.current;
    const observer=new IntersectionObserver(([e])=>{
      if(!e.isIntersecting)return;
      observer.disconnect();
      import('./signatureScene.js').then(({mount})=>{
        if(active)engine.current=mount(el,model,state,()=>setStatus('ready'),()=>{
          setStatus('failed');view(false);engine.current?.dispose();engine.current=null;
        });
      }).catch(()=>{if(active)setStatus('failed');});
    });
    observer.observe(el);
    return ()=>{active=false;observer.disconnect();engine.current?.dispose();engine.current=null;};
  },[model]);
  useEffect(()=>{
    if(!explore)return;
    const escape=e=>{if(e.key==='Escape') view(false);};
    window.addEventListener('keydown',escape);
    return ()=>window.removeEventListener('keydown',escape);
  },[explore]);
  useEffect(()=>{
    if(!full)return;
    const old=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=old;};
  },[full]);
  function follow(e){
    if(e.pointerType!=='mouse'||!motion)return;
    const r=host.current.getBoundingClientRect();
    state.current.x=(e.clientX-r.left)/r.width-.5;
    state.current.y=(e.clientY-r.top)/r.height-.5;
  }
  return <div ref={host} className={'sig-view'+(full?' sig-full':'')+(ready?' has-model':'')}
    onPointerMove={follow} onPointerLeave={()=>{state.current.x=state.current.y=0;}}
    onPointerDownCapture={e=>{
      if(ready && !explore && e.pointerType==='mouse' && e.target===canvas.current){
        state.current.explore=true;
        engine.current?.update();
        view(true);
      }
    }}
    onPointerDown={e=>{if(!explore && !state.current.explore && !e.target.closest('button')) origin.current=[e.clientX,e.clientY];}}
    onPointerCancel={()=>{origin.current=null;}}
    onPointerUp={e=>{
      if(!origin.current || explore || state.current.explore)return;
      const [x,y]=origin.current;origin.current=null;
      if(Math.abs(e.clientX-x)>50 && Math.abs(e.clientX-x)>Math.abs(e.clientY-y))change(e.clientX<x?1:-1);
    }}>
    <div className="sig-object">
      {!ready && <ProductImage className="sig-photo" src={photo} width={1200} priority alt={product.name}/>}
      {model && <canvas className="sig-canvas" ref={canvas} aria-label={product.name+' 3D model'} />}
      {!ready && explore && <img className="sig-inspect" alt={product.name} src={photo} />}
      {ready && !explore && <button className="sig-hot" aria-label="Show piece details" aria-expanded={detail} onClick={()=>{setDetail(!detail);onExplore(!detail);}}>+</button>}
      {detail && <div className="sig-info">{product.details?.setIncludes || product.name}<br/>{[product.material,product.details?.size].filter(Boolean).join(' / ')}</div>}
    </div>
    <div className="sig-tools">
      {!explore ? <button onClick={()=>{view(true);if(!ready)setFull(true);}}>{ready?'Experience in 3D':'Inspect photograph'} &#8599;</button> : <>
        {ready && <button onClick={()=>engine.current?.reset()}>Reset</button>}
        {ready && <button onClick={()=>setFull(!full)}>{full?'Window':'Fullscreen'}</button>}
        <button onClick={()=>view(false)}>Exit &times;</button>
      </>}
    </div>
    {ready && explore && <small>Drag to explore &middot; Scroll to discover</small>}
  </div>;

}
