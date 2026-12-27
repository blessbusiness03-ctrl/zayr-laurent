import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function polishCrystals(model, crimson=false) {
  const processed=new Map();
  function polish(source) {
    if(!source?.isMeshStandardMaterial)return source;
    if(processed.has(source))return processed.get(source);
    const label=source.name.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[^a-z]+/gi,' ');
    const gem=/\b(crystals?|glass|diamonds?|gems?|gemstones?|ruby|rubies|sapphires?|emeralds?|zircon(?:ia)?|quartz|rhinestones?|amethyst|moissanite|topaz)\b/i;
    if(/\b(gold|silver|metal|brass|platinum|chain|setting|prongs?)\b/i.test(label) ||
       (!gem.test(label) && !(source.transmission>0 && source.metalness<.5)))return source;
    const m=source.isMeshPhysicalMaterial?source:new T.MeshPhysicalMaterial();
    if(m!==source){
      T.MeshStandardMaterial.prototype.copy.call(m,source);
      m.defines.PHYSICAL='';
    }
    processed.set(source,m);
    if(crimson)m.color.set(m.name==='Red crystal'?0xaa0018:0xdce8f5);
    const clear=Math.min(m.color.r,m.color.g,m.color.b)>.5;
    m.metalness=0;
    m.roughness=.045;
    m.transmission=clear?.58:.34;
    m.ior=1.68;
    m.clearcoat=.32;
    m.clearcoatRoughness=.055;
    m.envMapIntensity=1.45;
    // Only the built-in beads have known per-instance centres.
    if(crimson)m.defines.CRIMSON_BEADS=1;
    m.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 beadRadius;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         #if defined(CRIMSON_BEADS) && defined(USE_INSTANCING)
           beadRadius = normalMatrix * mat3(instanceMatrix) * position;
         #else
           beadRadius = vec3(0.);
         #endif`);
      shader.fragmentShader='varying vec3 beadRadius;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `#ifdef ENVMAP_TYPE_CUBE_UV
          vec3 insideRay = refract(-normalize(vViewPosition),normal,1.0/1.68);
          vec3 radiusDir = dot(beadRadius,beadRadius)>0.0 ? normalize(beadRadius) : normal;
          vec3 backFace = reflect(radiusDir,insideRay);
          vec3 bounce = reflect(insideRay,normalize(backFace + .65*(normal-radiusDir)));
          vec3 direction = inverseTransformDirection(bounce,viewMatrix);
          vec3 lightReturn = textureCubeUV(envMap,envMapRotation * direction,.065).rgb;
          float clearBead = step(.5,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));
          vec3 contrast = pow(clamp(lightReturn,0.0,3.0),vec3(1.65));
          outgoingLight = totalSpecular + (outgoingLight-totalSpecular)*mix(.38,.14,clearBead)
            + diffuseColor.rgb * contrast * mix(1.05,.46,clearBead);
        #endif
        #include <opaque_fragment>`);
    };
    return m;
  }
  model.traverse(mesh=>{
    if(mesh.isMesh)mesh.material=Array.isArray(mesh.material)?mesh.material.map(polish):polish(mesh.material);
  });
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
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.82;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(31,1,.01,60);
  const pivot=new T.Group();
  scene.add(pivot);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true;
  controls.dampingFactor=.085;
  controls.enablePan=false;
  controls.rotateSpeed=.62;
  controls.zoomSpeed=.65;
  controls.minDistance=1.7;
  controls.maxDistance=12;
  controls.enabled=false;
  canvas.style.touchAction='pan-y';
  const key=new T.DirectionalLight(0xffeed5,1.45);
  const rim=new T.DirectionalLight(0xe1cdff,1.8);
  rim.position.set(-4,4,-3);
  scene.add(key,rim);
  let frame, env, visible=false, loaded=false, disposed=false, started=0, last=0, idle=0, interacting=false;
  let quality=Math.min(devicePixelRatio,innerWidth<700?1.45:1.85);
  let slow=0;
  function reset(){
    camera.position.set(0,0,5.3);
    controls.target.set(0,0,0);
    pivot.rotation.set(0,0,0);
    controls.update();
    idle=performance.now()+4200;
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
  }
  const sizing=new ResizeObserver(resize);
  sizing.observe(canvas);
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    wake();
  });
  observer.observe(canvas);
  const abort=new AbortController();
  const opts={signal:abort.signal};
  const wake=()=>{
    cancelAnimationFrame(frame);
    if(visible && !document.hidden && loaded && !disposed) frame=requestAnimationFrame(draw);
  };
  document.addEventListener('visibilitychange',wake,opts);
  controls.addEventListener('start',()=>{interacting=true; wake();});
  controls.addEventListener('end',()=>{interacting=false;idle=performance.now()+3800;wake();});
  canvas.addEventListener('dblclick',()=>{reset();wake();},opts);
  canvas.addEventListener('webglcontextlost',fail,opts);
  function draw(now){
    if(!started) started=now;
    const delta=Math.min(.05,(now-last)/1000);
    last=now;
    const s=state.current;
    const animated=s.motion && !s.paused;
    const t=animated?Math.min(1,(now-started)/1750):1;
    const ease=(1-t)**3;
    pivot.scale.setScalar(1-ease*.14);
    const active=animated && !interacting && now>idle;
    const a=now*.00045*s.speed;
    if(!interacting){
      pivot.rotation.y+=((active?.19*Math.sin(a)+s.x*.16:0)-pivot.rotation.y)*.075;
      pivot.rotation.x+=((active?.09*Math.cos(a)+s.y*.1:0)-pivot.rotation.x)*.075;
    }
    pivot.position.y=active?.024*Math.sin(a*1.5):0;
    pivot.rotation.z=-.17*ease;
    key.position.set(2.4+6*(t-1)+s.x*2,3+s.y,3);
    const changed=controls.update(delta);
    scene.environmentRotation.y=.9+.7*ease+s.x*.12;
    renderer.render(scene,camera);
    if(delta>.032 && quality>1 && ++slow>36){quality=1;resize();}
    if(animated || changed || interacting || Math.abs(pivot.rotation.y)+Math.abs(pivot.rotation.x)>.002) wake();
  }
  const manager=new T.LoadingManager();
  manager.setURLModifier(src=>{
    if(src===url || /^(data:|blob:)/.test(src)) return src;
    throw new Error('Use a self-contained model');
  });
  new GLTFLoader(manager).loadAsync(url).then(asset=>{
    if(disposed){release(asset.scene);return;}
    polishCrystals(asset.scene,/^\/assets\/crimson-study-[\w-]+\.glb$/.test(url));
    const box=new T.Box3().setFromObject(asset.scene);
    const size=box.getSize(new T.Vector3());
    const max=Math.max(size.x,size.y,size.z);
    if(!Number.isFinite(max)||!max) throw new Error('Empty model');
    const group=new T.Group();
    group.add(asset.scene);
    asset.scene.position.sub(box.getCenter(new T.Vector3()));
    group.scale.setScalar(2.64/max);
    pivot.add(group);
    const pmrem=new T.PMREMGenerator(renderer);
    const room=new RoomEnvironment();
    env=pmrem.fromScene(room,.015);
    scene.environment=env.texture;
    scene.environmentIntensity=.65;
    scene.environmentRotation.y=.9;
    room.dispose();pmrem.dispose();
    loaded=true;resize();wake();ready();
  }).catch(()=>{if(!disposed)fail();});
  return {
    reset(){reset();wake();},
    update(){
      controls.enabled=state.current.explore;
      canvas.style.touchAction=controls.enabled?'none':'pan-y';
      if(!controls.enabled && interacting) interacting=false;
      wake();
    },
    dispose(){
      disposed=true;
      cancelAnimationFrame(frame);
      abort.abort();controls.dispose();observer.disconnect();sizing.disconnect();
      release(scene);env?.dispose();renderer.dispose();
    }
  };
}
