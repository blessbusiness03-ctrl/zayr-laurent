// Photo-based study only. Dimensions are relative to the catalogue photographs.
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { writeFileSync, mkdirSync } from 'node:fs';
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) { this.result=await blob.arrayBuffer(); this.onloadend(); }
};
const scene=new T.Scene();
const silver=new T.MeshStandardMaterial({name:'Silver',color:0xf4eee7,metalness:1,roughness:.21});
const antique=new T.MeshStandardMaterial({name:'Oxidised silver',color:0x50494b,metalness:.92,roughness:.44});
const ruby=new T.MeshPhysicalMaterial({name:'Red crystal',color:0xb60721,metalness:.13,roughness:.065,transmission:.10,ior:1.68,clearcoat:.72});
const clear=new T.MeshPhysicalMaterial({name:'Clear crystal',color:0xfff7f3,metalness:0,roughness:.045,transparent:true,opacity:.64,transmission:.28,ior:1.7,clearcoat:.6});
const ball=new T.SphereGeometry(1,10,7);
const jewel=new T.IcosahedronGeometry(1,1);
jewel.computeVertexNormals();
const loop=new T.TorusGeometry(1,.18,7,16);
const TAU=2*Math.PI;
const groups=new Map();
const transform=new T.Object3D();
function add(g,m,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){
  const key=g.uuid+m.uuid;
  if(!groups.has(key))groups.set(key,{g,m,matrices:[]});
  transform.position.set(x,y,z);
  transform.rotation.set(rx,ry,rz,'ZYX');
  transform.scale.set(w,h,d);
  transform.updateMatrix();
  groups.get(key).matrices.push(transform.matrix.clone());
}
function chain(x,y,z,dx,dy,n){
  const angle=Math.atan2(-dx,dy);
  for(let i=0;i<n;i++){
    const t=i/n;
    add(loop,silver,x+t*dx,y+t*dy,z,2.8,4.1,3,0,i%2?.96:0,angle);
  }
}
function flower(x,y,z,m){
  for(let i=0;i<5;i++){
    const a=i*TAU/5;
    add(jewel,m,x+Math.sin(a)*13,y+Math.cos(a)*13,z,7.6,9.6,7.6,.3*i,.2,-a);
    add(ball,silver,x+Math.sin(a)*23,y+Math.cos(a)*23,z,1.6);
  }
  add(ball,silver,x,y,z+3,3.1);
}
function bracelet(cx,cy,z,thick,m,side){
  const n=thick?43:52, r=thick?98:87;
  const tilt=thick?.73:.63;
  const point=(a,dr=0,dh=0)=>[cx+(r+dr)*Math.sin(a),cy-(r+dr)*Math.cos(a)*Math.cos(tilt)+dh*Math.sin(tilt),z+(r+dr)*Math.cos(a)*Math.sin(tilt)+dh*Math.cos(tilt)];
  for(let i=1;i<n;i++){
    const a=i*TAU/n;
    const material=thick? (Math.floor((i-1)/6)%2?ruby:clear):m;
    if(thick) {
      for(let j=0;j<5;j++){
        const b=j*TAU/5+i*.67;
        const pos=point(a,14*Math.sin(b),14*Math.cos(b));
        add(jewel,material,...pos,8.7,8.6,9,i*.4,b,a);
        add(ball,silver,...point(a,23*Math.sin(b),23*Math.cos(b)),1.55);
      }
    }else add(jewel,material,...point(a),5.85,5.85,5.85,a,i*.66,.23*i);
  }
  const [x,y,h]=point(0);
  add(loop,silver,x-7,y,h,5,4,4);
  add(loop,silver,x+4,y,h,8,4,6);
  add(ball,silver,x+10,y,h,4,3,2);
  add(ball,silver,x+6,y+4,h,3,1.6,2);
  if(thick){
    for(const [offset,length] of [[-8,98],[11,86]]){
      const vx=offset*2.8+side*7;
      chain(x+offset,y,h,vx,-length,Math.round(length/5));
      flower(x+offset+vx*.48,y-length*.48,h+3,ruby);
      flower(x+offset+vx,y-length,h,clear);
    }
  } else {
    chain(x,y,h,side*32,-24,9);
    add(jewel,m,x+side*32,y-27,h,6);
  }
}
function earring(x,y,z){
  const ring=(radius,tube,mat)=>add(new T.TorusGeometry(radius,tube,10,80),mat,x,y,z,1);
  ring(49,5.5,antique);ring(43,.95,silver);ring(55,1,silver);
  for(let i=0;i<28;i++){
    const a=i*TAU/28;
    add(ball,silver,x+49*Math.cos(a),y+49*Math.sin(a),z+5,3.5,3.5,1.6);
    for(const r of [43,55])for(let j=0;j<3;j++){
      const t=a+j*TAU/84;
      add(ball,silver,x+r*Math.cos(t),y+r*Math.sin(t),z+2,1.25);
    }
  }
  for(let i=0;i<9;i++){
    const a=(i-4)*.32, s=Math.sin(a), c=Math.cos(a);
    add(loop,silver,x+s*60,y-c*60,z,4,5,4,0,0,a);
    add(loop,silver,x+s*67,y-c*67,z,3,5,3,0,.95,a);
    add(jewel,i%2?clear:ruby,x+s*78,y-c*78,z,10,11,10,i,.42,a);
    add(ball,silver,x+s*90,y-c*90,z,1.9);
  }
  add(loop,silver,x,y+38,z,5);
  add(jewel,ruby,x,y+22,z,10);
  add(ball,silver,x,y+10,z,2);
  add(loop,silver,x,y+60,z,5);
  add(ball,silver,x,y+70,z,4.5);
  for(let i=0;i<5;i++)add(new T.TorusGeometry(3,.73,6,16),silver,x,y+76+i*1.65,z,1,1,1,1.57);
  const hook=[[0,83,0],[6,96,0],[0,106,-2],[-14,108,-3],[-42,90,-7],[-60,85,-11]].map(([dx,dy,dz])=>new T.Vector3(x+dx,y+dy,z+dz));
  add(new T.TubeGeometry(new T.CatmullRomCurve3(hook),40,1.2,8),silver,0,0,0,1);
}
const solo=process.argv.includes('--bracelet');
const earrings=process.argv.includes('--earrings');
const bangles=process.argv.includes('--bangles');
const beaded=process.argv.includes('--beaded');
if(beaded){
  const bead=new T.SphereGeometry(1,12,8).toNonIndexed();
  bead.computeVertexNormals();
  const clasp=new T.TorusGeometry(5,1.35,8,24,5.6);
  function strand(x,y,z,material,turn,dx,dy){
    const point=a=>[x+97*Math.sin(a),y+56*Math.cos(a),z-79*Math.cos(a)];
    const n=46;
    for(let i=1;i<n;i++){
      const a=turn+i*TAU/n;
      add(bead,material,...point(a),6.8,6.8,6.8,a,i*.53,0);
      add(ball,silver,...point(a+Math.PI/n),1.7);
    }
    const [cx,cy,cz]=point(turn);
    const tilt=Math.atan2(-56*Math.sin(turn),97*Math.cos(turn));
    for(const sign of [-1,1])add(loop,silver,...point(turn+sign*.075),3.9,3,3,.3,0,tilt);
    add(clasp,silver,cx,cy,cz,1.17,.84,1,0,0,tilt);
    add(ball,silver,cx+2,cy+3,cz+2,2.6,1.5,1.5,0,0,tilt);
    const links=Math.ceil(Math.hypot(dx,dy)/4.4);
    for(let j=0;j<links;j++){
      const t=j/links;
      add(loop,silver,cx+dx*t,cy+dy*t,cz+9*t,1.8,3,2,0,j%2?.98:0,Math.atan2(dx,-dy));
    }
    const fx=cx+dx,fy=cy+dy,fz=cz+9;
    for(let j=0;j<5;j++){
      const a=j*TAU/5;
      add(jewel,clear,fx+Math.sin(a)*7,fy+Math.cos(a)*7,fz,4.3,5.4,4.2,.3,j,-a);
    }
    add(ball,silver,fx,fy,fz+3,2.6);
  }
  strand(-77,69,-36,clear,.05,34,-32);
  strand(-86,-1,-12,ruby,-.1,-28,-28);
  strand(62,43,12,ruby,1.35,31,-34);
  strand(43,-48,36,clear,1.48,37,-74);
}else if(earrings){
  earring(-98,0,0);
  earring(98,0,0);
}else if(bangles){
  // Two solid, parallel bands with rounded edges and a fine raised border.
  const tilt=1.02, roll=-.26;
  const band=new T.TorusGeometry(100,5.2,22,128);
  const edge=new T.TorusGeometry(103.6,.78,8,128);
  function ring(g,offset,depth){
    const dy=-Math.sin(tilt)*offset;
    add(g,silver,-dy*Math.sin(roll),dy*Math.cos(roll),offset*Math.cos(tilt),1,1,depth,tilt,0,roll);
  }
  for(const offset of [-17,17]){
    ring(band,offset,1.42);
    for(const side of [-1,1])ring(edge,offset+side*5,1);
  }
}else if(solo) bracelet(0,0,0,true,null,-1);
else {
bracelet(-137,195,-18,true,null,-1);
bracelet(125,184,-18,true,null,1);
bracelet(-204,-92,-125,false,clear,-1);
bracelet(-78,-100,-95,false,ruby,1);
bracelet(-201,-174,-32,false,ruby,-1);
bracelet(-65,-205,12,false,clear,1);
earring(104,-128,22);
earring(271,-128,22);
}
for(const {g,m,matrices} of groups.values()){
  const mesh=new T.InstancedMesh(g,m,matrices.length);
  matrices.forEach((a,i)=>mesh.setMatrixAt(i,a));
  scene.add(mesh);
}
const glb=await new GLTFExporter().parseAsync(scene,{binary:true});
mkdirSync('preview-assets',{recursive:true});
writeFileSync(beaded?'preview-assets/beaded.glb':earrings?'preview-assets/earrings.glb':bangles?'preview-assets/bangles.glb':solo?'preview-assets/bracelet.glb':'preview-assets/crimson-study.glb',Buffer.from(glb));
console.log(glb.byteLength,'bytes');
