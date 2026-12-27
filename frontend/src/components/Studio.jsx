import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

const stones = { Amethyst:'#9253ef', Emerald:'#048863', Ruby:'#ca1243', Sapphire:'#215fed' };
const finishes = { Gold:'#ffc364', Silver:'#dce7fa', 'Rose gold':'#fa9676' };
export default function Studio({ onChoose, selected }) {
  const [stone,setStone]=useState('Amethyst');
  const [metal,setMetal]=useState('Gold');
  const [paused,setPaused]=useState(false);
  const [fallback,setFallback]=useState(false);
  const canvas=useRef(null), engine=useRef(null), drag=useRef(null);
  const settings=useRef({ angle:.23, tilt:0, zoom:1, gem:stones.Amethyst, metal:finishes.Gold });
  function change(values) {
    Object.assign(settings.current,values);
    engine.current?.refresh();
  }
  useEffect(()=>{
    let active=true;
    import('./bracelet.js').then(({mountBracelet})=>{
      if(active) engine.current=mountBracelet(canvas.current,settings);
    }).catch(()=>{ if(active) setFallback(true); });
    return ()=>{ active=false; engine.current?.dispose(); };
  },[]);
  function rotate(dx,dy) {
    const s=settings.current;
    change({angle:s.angle+dx, tilt:Math.max(-.58,Math.min(.84,s.tilt+dy))});
  }
  return <section className="atelier">
    <div className="container atelier-grid">
      <div className="intro">
        <p className="kicker">Zayr Laurent / Design studio</p>
        <h1>Design your<br/><em>bracelet.</em></h1>
        <p>{fallback ? 'Pick a colour and finish for a custom quote.' : 'Turn the bracelet, change the stones and choose a finish.'}</p>
      </div>
      <div className="display-case">
        {fallback ? <img src="/golden-royale.webp" alt="Golden Royale bracelet example" /> :
        <canvas ref={canvas} tabIndex={0} aria-label="3D bracelet. Drag or use arrow keys to rotate."
          onPointerDown={e=>{ e.currentTarget.setPointerCapture(e.pointerId); drag.current=[e.clientX,e.clientY]; }}
          onLostPointerCapture={()=>{ drag.current=null; }}
          onPointerMove={e=>{
            if(!drag.current) return;
            rotate((e.clientX-drag.current[0])*.012,(e.clientY-drag.current[1])*.009);
            drag.current=[e.clientX,e.clientY];
          }}
          onKeyDown={e=>{
            const step={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key];
            if(step){ e.preventDefault(); rotate(...step); }
          }}/>}
        {!fallback && <div className="viewer-actions">
          <button onClick={()=>rotate(-.52,0)} aria-label="Rotate left">&larr;</button>
          <span>Drag to rotate</span>
          <button onClick={()=>rotate(.52,0)} aria-label="Rotate right">&rarr;</button>
          <button onClick={()=>change({angle:.23,tilt:0,zoom:1})}>Reset</button>
          <button className="motion-control" onClick={()=>{change({paused:!paused}); setPaused(!paused);}}>{paused?'Play':'Pause'}</button>
        </div>}
      </div>
      <div className="choices">
        {[[stones,stone,setStone,'Stone colour','gem'],[finishes,metal,setMetal,'Finish','metal']].map(([options,value,set,label,key])=>
          <fieldset key={key}><legend>{label} <strong>{value}</strong></legend>
          {Object.entries(options).map(([name,color])=><button key={name} style={{'--sample':color}} title={name} aria-label={name} aria-pressed={name===value} onClick={()=>{set(name);
            change({[key]:color});
            if(selected) onChoose((key==='gem'?name:stone) + ' colour / ' + (key==='metal'?name:metal) + ' finish');}} />)}
          </fieldset>)}
        <div className="hero-btns">
          <a href="#customise" className="btn" onClick={()=>onChoose(stone + ' colour / ' + metal + ' finish')}>Get a quote &rarr;</a>
          <Link to="/shop">Shop all designs</Link>
        </div>
        <small>Concept preview. We confirm materials and pricing with you.</small>
      </div>
    </div>
  </section>;
}
