import {useRef,useState} from 'react';

export default function Macro({src,name,close}){
  const [scale,setScale]=useState(2);
  const [pos,setPos]=useState([0,0]);
  const drag=useRef(null);
  const frame=useRef(null);
  function pan(x,y,z=scale){
    const bounds=frame.current.getBoundingClientRect();
    const limit=(n,size)=>Math.sign(n)*Math.min(Math.abs(n),size*(z-1)/2);
    setPos([limit(x,bounds.width),limit(y,bounds.height)]);
  }
  function zoom(z){
    setScale(z);
    pan(pos[0]*z/scale,pos[1]*z/scale,z);
  }
  return <dialog className="macro" aria-label={name+' close-up'} ref={el=>{if(el&&!el.open)el.showModal()}} onClose={close}>
    <header><strong>{name}</strong><button onClick={close}>Close &times;</button></header>
    <div className="macro-frame" ref={frame} tabIndex={0} aria-label="Drag or use arrow keys to move the photo"
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX-pos[0],e.clientY-pos[1]];}}
      onPointerMove={e=>{if(drag.current)pan(e.clientX-drag.current[0],e.clientY-drag.current[1]);}}
      onLostPointerCapture={()=>{drag.current=null}}
      onKeyDown={e=>{
        const delta={ArrowUp:[0,-40],ArrowDown:[0,40],ArrowRight:[40,0],ArrowLeft:[-40]}[e.key];
        if(delta){e.preventDefault();pan(pos[0]+delta[0],pos[1]+delta[1]);}
      }}>
      <img draggable={false} src={src} alt={name} style={{transform:'translate('+pos[0]+'px,'+pos[1]+'px) scale('+scale+')'}}/>
    </div>
    <div className="macro-tools"><button onClick={()=>zoom(1)}>Fit</button>
      <input aria-label="Magnification" type="range" min="1" max="4" step=".1" value={scale} onChange={e=>zoom(Number(e.target.value))}/>
      <output>{scale.toFixed(1)}&times;</output></div>
  </dialog>;
}
