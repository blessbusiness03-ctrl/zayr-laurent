import {useState,useRef,useEffect} from 'react';
import ProductImage from './ProductImage.jsx';
import '../styles/crystal.css';

export default function SignatureViewer({product,model,photo,poster,paused,motion,speed=1,gem,metal,capture,onReady,onExplore,change}){
 const canvas=useRef(null),engine=useRef(null),host=useRef(null);
 const [full,expand]=useState(false),[status,set]=useState('poster');
 const state=useRef({});
 state.current={paused,motion,speed,gem,metal,config:product.details?.hero};
 const origin=useRef(null);
 const [detail,showDetail]=useState(false);
 const ready=status==='ready';
 useEffect(()=>{onReady?.(ready);return ()=>onReady?.(false)},[ready,onReady]);
 useEffect(()=>{
   engine.current?.update();
   if(capture)capture.current=()=>engine.current?.capture();
 },[motion,paused,speed,gem,metal,capture,ready]);
 useEffect(()=>{
   if(!model)return;
   let live=true,timer,idle;
   const fail=()=>{if(live){engine.current?.dispose();engine.current=null;set('failed')}};
   const observer=new IntersectionObserver(async ([entry])=>{
     if(!entry.isIntersecting)return;
     observer.disconnect();
     const poster=host.current?.querySelector('img');
     if(poster)await Promise.race([poster.decode().catch(()=>{}),new Promise(resolve=>{timer=setTimeout(resolve,1100)})]);
     if(!live)return;
     await new Promise(resolve=>{
       if(window.requestIdleCallback)idle=requestIdleCallback(resolve,{timeout:600});
       else timer=setTimeout(resolve,50);
     });
     if(!live)return;
     set('loading');
     try{
       const {mount}=await import('./signatureScene.js');
       if(live)engine.current=mount(canvas.current,model,state,()=>{if(live)set('ready')},fail);
     }catch{fail()}
   });
   observer.observe(host.current);
   return ()=>{live=false;clearTimeout(timer);window.cancelIdleCallback?.(idle);observer.disconnect();engine.current?.dispose();engine.current=null};
 },[model]);
 useEffect(()=>{
   if(!full)return;
   onExplore?.(true);
   const old=document.body.style.overflow;
   document.body.style.overflow='hidden';
   const escape=e=>{if(e.key==='Escape')expand(false)};
   window.addEventListener('keydown',escape);
   return ()=>{document.body.style.overflow=old;window.removeEventListener('keydown',escape);onExplore?.(false)};
 },[full]);
 return <div ref={host} className={'sig-view crystal-view'+(full?' sig-full':'')+(ready?' has-model':'')}>
   <div className="sig-object"
     onPointerDown={e=>{if(!ready&&!full&&change)origin.current=[e.clientX,e.clientY]}}
     onPointerCancel={()=>{origin.current=null}}
     onPointerUp={e=>{
       if(!origin.current)return;
       const [x,y]=origin.current;origin.current=null;
       if(!ready&&!full&&Math.abs(e.clientX-x)>50&&Math.abs(e.clientX-x)>Math.abs(e.clientY-y))change(e.clientX<x?1:-1)
     }}>
     {!ready&&photo&&<ProductImage className="sig-photo" src={model && poster && status!=='failed'?poster:photo} width={1000} priority alt={model&&poster&&status!=='failed'?'Bracelet visualisation':product.name}/>}
     {model&&<canvas ref={canvas} tabIndex={ready?0:-1} className="sig-canvas" aria-label={product.name+' 3D view. Drag or use arrow keys to rotate. Plus or minus to zoom. Home to reset.'}/>}
     {ready&&<button type="button" className="sig-hot" aria-label="Show piece details" aria-expanded={detail} onClick={()=>showDetail(!detail)}>i</button>}
     {detail&&ready&&<div className="sig-info">{product.details?.setIncludes||product.name}<br/>{[product.material,product.details?.size].filter(Boolean).join(' / ')}</div>}
   </div>
   {status==='failed'&&<small role="status">{photo?'3D unavailable. Showing original photo.':'3D unavailable. You can still request a quote.'}</small>}
   {status==='loading'&&<small className="load-3d" role="status">Loading 3D...</small>}
   <div className="sig-tools">
    {ready&&<><button type="button" aria-label="Zoom out" onClick={()=>engine.current.zoom(1.16)}>&minus;</button>
    <button type="button" aria-label="Zoom in" onClick={()=>engine.current.zoom(.86)}>+</button>
    <button type="button" onClick={()=>engine.current.reset()}>Reset</button></>}
    <button type="button" onClick={()=>expand(!full)}>{full?'Exit fullscreen':model?'Fullscreen':'Inspect photograph'}</button>
   </div>
 </div>
}
