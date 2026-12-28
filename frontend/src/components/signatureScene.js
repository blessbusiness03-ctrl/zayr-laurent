import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import studioLight from '../../preview-assets/room.bin?url';

// Pre-filtered Three.js RoomEnvironment. Avoid rendering the whole room on each phone.
let lighting;
async function readLight(){
  const response=await fetch(studioLight);
  if(!response.ok)throw Error('Lighting unavailable');
  const raw=response.body.pipeThrough(new DecompressionStream('gzip'));
  return new Uint16Array(await new Response(raw).arrayBuffer());
}
function lightTexture(data){
  const texture=new T.DataTexture(data.subarray(2),data[0],data[1],T.RGBAFormat,T.HalfFloatType);
  texture.mapping=T.CubeUVReflectionMapping;
  texture.colorSpace=T.LinearSRGBColorSpace;
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

function release(scene) {
  const assets=new Set();
  scene.traverse(o=>{
    if(o.isInstancedMesh) o.dispose();
    if(o.geometry) assets.add(o.geometry);
    for(const material of [o.material].flat().filter(Boolean)){
      assets.add(material);
      Object.values(material).filter(v=>v?.isTexture).forEach(t=>assets.add(t));
    }
  });
  assets.forEach(a=>a.dispose());
}

export function mount(canvas, url, state, ready, fail) {
  const compact=innerWidth<760||navigator.deviceMemory<=4;
  const context=canvas.getContext('webgl2',{alpha:true,antialias:!compact,powerPreference:'high-performance'});
  if(!context){fail();return null}
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:!compact});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(31,1,.01,60);
  const pivot=new T.Group();
  scene.add(pivot);
  const key=new T.DirectionalLight(0xfff4e7,2.05);
  const rim=new T.DirectionalLight(getComputedStyle(canvas).getPropertyValue('--rim').trim() || '#e1cdff',2.35);
  rim.position.set(-4,4,-3);
  scene.add(key,rim);
  let frame, env, visible=false, loaded=false, disposed=false,last=0, idle=0;
  let quality=Math.min(devicePixelRatio,compact?1.15:1.65);
  let slow=0,yaw=0,pitch=0,velocity=0,distance=5.5,lastTap=-1000,gesture=false;
  const points=new Map(),parts=[];
  const clamp=T.MathUtils.clamp;
  function reset(){
    yaw=(state.current.config?.angle||0)*Math.PI/180;
    pitch=velocity=0;distance=5.5;
  }
  reset();
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setPixelRatio(quality);
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(.278/Math.min(1,w/h)));
    camera.updateProjectionMatrix();
    renderer.transmissionResolutionScale=quality<1.4?.6:.85;
    if(loaded)wake();
  }
  const sizing=new ResizeObserver(resize);
  sizing.observe(canvas);
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;last=0;
    wake();
  });
  observer.observe(canvas);
  const abort=new AbortController();
  const opts={signal:abort.signal};
  const wake=()=>{
    cancelAnimationFrame(frame);
    if(visible && !document.hidden && loaded && !disposed) frame=requestAnimationFrame(draw);
  };
  const rest=()=>{idle=performance.now()+2300;wake()};
  const zoom=k=>{distance=clamp(distance*k,2.3,10);rest()};
  function finish(e){
    if(!points.delete(e.pointerId))return;
    if(e.type==='pointercancel')velocity=0;
    if(!gesture && e.pointerType==='touch' && e.type==='pointerup'){
      const now=performance.now();
      if(now-lastTap<330)reset();
      lastTap=now;
    }
    rest();
  }
  function gap(){
    const [a,b]=points.values();
    return b?Math.hypot(b.x-a.x,b.y-a.y):0;
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId,{x:e.clientX,y:e.clientY,time:e.timeStamp});
    gesture=points.size>1;velocity=0;rest();
  },opts);
  canvas.addEventListener('pointermove',e=>{
    const prev=points.get(e.pointerId);if(!prev)return;
    const dx=e.clientX-prev.x,dy=e.clientY-prev.y,before=gap();
    points.set(e.pointerId,{x:e.clientX,y:e.clientY,time:e.timeStamp});
    if(before>0 && gap()>0){zoom(before/gap());return}
    if(Math.abs(dx)+Math.abs(dy)>2)gesture=true;
    yaw+=dx*.011;
    pitch=clamp(pitch+dy*.009,-1.15,1.15);
    velocity=state.current.motion&&!state.current.paused?clamp(dx*11/Math.max(10,e.timeStamp-prev.time),-3,3):0;
    rest();
  },opts);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,finish,opts);
  canvas.addEventListener('wheel',e=>{
    if(document.activeElement!==canvas)return;
    e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-100,100)*.002));
  },{...opts,passive:false});
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','=','-'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='Home') reset();
    else if(e.key.length===1)zoom(e.key==='-'?1.15:.87);
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?-.24:.24;
    else pitch=clamp(pitch+(e.key==='ArrowUp'?-.14:.14),-1.15,1.15);
    rest();
  },opts);
  canvas.addEventListener('dblclick',()=>{reset();rest()},opts);
  canvas.addEventListener('webglcontextlost',fail,opts);
  document.addEventListener('visibilitychange',()=>{last=0;points.clear();wake()},opts);
  function draw(now){
    if(!visible||document.hidden||disposed)return;
    if(!points.size&&last&&now-last<(innerWidth<760?30:14)){wake();return}
    const delta=last?Math.min(1,(now-last)/1000):0;last=now;
    const s=state.current;
    const spin=s.motion&&!s.paused&&s.speed>0;
    if(!points.size){
      yaw+=velocity*delta;
      velocity*=Math.exp(-5*delta);
      if(spin && now>idle)yaw+=delta*Math.PI*2/33*s.speed*T.MathUtils.smoothstep(now-idle,0,520);
    }
    pivot.rotation.set(pitch,yaw,0,'XYZ');
    pivot.scale.setScalar(s.config?.scale||1);
    camera.position.z=distance;
    scene.environmentRotation.y=.7+Math.sin(yaw)*.18;
    renderer.render(scene,camera);
    if(delta>.039&&quality>1&&++slow>42){quality=1;resize()}
    if((spin && !points.size)||Math.abs(velocity)>.002)wake();
  }
  const manager=new T.LoadingManager();
  manager.setURLModifier(src=>{
    if(src===url || /^(data:|blob:)/.test(src)) return src;
    throw new Error('Use a self-contained model');
  });
  lighting??=readLight().catch(()=>null);
  Promise.all([new GLTFLoader(manager).loadAsync(url),lighting]).then(([asset,data])=>{
    if(disposed){release(asset.scene);return;}
    const box=new T.Box3().setFromObject(asset.scene);
    const size=box.getSize(new T.Vector3());
    const max=Math.max(size.x,size.y,size.z);
    if(!Number.isFinite(max)||!max) throw new Error('Empty model');
    const group=new T.Group();
    group.add(asset.scene);
    asset.scene.position.sub(box.getCenter(new T.Vector3()));
    group.scale.setScalar(2.48/max);
    pivot.add(group);
    if(data){
      env=lightTexture(data);
      scene.environment=env;
      scene.environmentRotation.y=.9;
      scene.environmentIntensity=.9;
    }else scene.add(new T.HemisphereLight(0xfff7ed,0x81435c,1.1));
    scene.traverse(o=>{
      if(o.material?.color){
        const m=o.material;
        if(/^Clear[ _]crystal/.test(m.name)){
          m.color.set('#cdb9ae');m.opacity=.52;m.roughness=.025;
          m.envMapIntensity=1.15;
        }
        if(compact && m.isMeshPhysicalMaterial)m.transmission=0;
        parts.push(m);
      }
    });
    resize();
    renderer.compileAsync(scene,camera).then(()=>{
      if(disposed)return;
      loaded=true;resize();apply();ready();
    }).catch(()=>{if(!disposed)fail()});
  }).catch(()=>{if(!disposed)fail();});
  function apply(){
    const s=state.current;
    key.intensity=2.05*(s.config?.intensity??1);

    if(s.paused||!s.motion)velocity=0;
    for(const m of parts){
      if(/^Red[ _]crystal/.test(m.name)&&s.gem)m.color.set(s.gem);
      if(m.name==='Silver'&&s.metal)m.color.set(s.metal);
    }
    wake();
  }
  return {
    reset(){reset();rest()}, zoom,update:apply,
    capture(){
      if(!loaded||disposed)return;
      renderer.render(scene,camera);
      const out=document.createElement('canvas');
      out.width=out.height=640;
      const ctx=out.getContext('2d');
      const bg=ctx.createRadialGradient(320,280,10,320,320,460);
      bg.addColorStop(0,'#753049');bg.addColorStop(1,'#160b19');
      ctx.fillStyle=bg;ctx.fillRect(0,0,640,640);
      const k=640/Math.max(canvas.width,canvas.height);
      ctx.drawImage(canvas,(640-canvas.width*k)/2,(640-canvas.height*k)/2,canvas.width*k,canvas.height*k);
      ctx.fillStyle='#ffe6c7';ctx.font='18px Georgia';ctx.textAlign='center';
      ctx.fillText('ZAYR LAURENT   /   Design visualisation',320,618);
      return out.toDataURL('image/jpeg',.88);
    },
    dispose(){
      disposed=true;
      cancelAnimationFrame(frame);
      abort.abort();observer.disconnect();sizing.disconnect();
      release(scene);env?.dispose();renderer.dispose();
    }
  };
}


