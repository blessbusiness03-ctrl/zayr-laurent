import { rupee, imgUrl } from '../utils/format.js';
import { useSlides } from '../hooks/useSlides.js';
import { useState, useEffect, useRef } from 'react';
import ProductImage from './ProductImage.jsx';
import { Link } from 'react-router-dom';

const stones = { Amethyst:'#9253ef', Emerald:'#048863', Ruby:'#ca1243', Sapphire:'#215fed' };
const finishes = { Gold:'#ffc364', Silver:'#dce7fa', 'Rose gold':'#fa9676' };
function Concept({ onChoose, selected }) {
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
        <p className="kicker">Sample bracelet / 3D concept</p>
        <h2>Design your<br/><em>bracelet.</em></h2>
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

export default function Studio({ products, selected, onChoose }) {
  const [concept,setConcept] = useState(false);
  const [id,setId] = useState(null);
  const [index,setIndex] = useState(0);
  const origin = useRef(null);
  const [direction,setDirection]=useState(1);
  const seen = useRef(new Map());
  const item = products.find(p=>p.id===id) || products.find(p=>p.featured && p.stock>0) || products.find(p=>p.stock>0) || products[0];
  const position = products.indexOf(item);
  const photos = item?.images?.length ? item.images : [item?.image];
  const current = index % photos.length;
  const multiple = products.length > 1;
  const autoplay = multiple || photos.length > 1;
  const next = products[(position+1)%products.length];
  function nextPhoto(p) {
    return ((seen.current.get(p.id) ?? -1)+1) % (p.images?.length || 1);
  }
  function movePhoto(step) {
    setDirection(step);
    setIndex((current+step+photos.length)%photos.length);
  }
  function changeDesign(step, automatic=false) {
    if (!multiple) return movePhoto(step);
    const target=products[(position+step+products.length)%products.length];
    seen.current.set(item.id,current);
    setDirection(step);
    setId(target.id);
    setIndex(automatic ? nextPhoto(target) : 0);
  }
  const slides = useSlides(!concept && autoplay, () => changeDesign(1,true), 5500);
  useEffect(()=>{
    if (!next || concept || !autoplay || slides.paused) return;
    const n = multiple ? nextPhoto(next) : (current+1)%photos.length;
    const image = new Image();
    image.src = imgUrl(next.images?.[n] || next.image,1200);
  }, [next,concept,autoplay,current,multiple,photos.length,slides.paused]);
  if (concept) return <>
    <button className="return-gallery" onClick={()=>setConcept(false)}> &larr; Back to our jewellery</button>
    <Concept selected={selected} onChoose={onChoose} />
  </>;
  if (!item) return <section className="atelier gallery-wait"><h2>Custom jewellery</h2>
    <a href="#customise">Request a design</a></section>;
  const path = '/product/' + item.slug;
  const title = item.name.split(/\s+(?=\d+[- ]piece\b)/i);
  return <section className="real-studio" aria-label="Featured jewellery" aria-roledescription="carousel"
    {...slides.region} style={{'--from':direction*100+'%'}}>
    <div className="ambient" aria-hidden="true">
      <ProductImage src={photos[current]} width={1200} alt="" />
    </div>
    <div className="container hero-layout">
      <div className="hero-story">
        <p className="hero-label">Custom jewellery</p>
        <div className="hero-description" key={item.id} aria-live={slides.paused?'polite':'off'}>
          <h2>{title[0]}{title[1] && <em>{title[1]}</em>}</h2>
          <p><strong>{rupee(item.price)}</strong> {item.stock < 1 ? 'Sold out' : 'As shown'}</p>
        </div>
        <p className="hero-note">Choose your colours, size and finish for a personalised quote.</p>
        <div className="hero-links">
          <Link className="btn" to={path+'#customise'}>Customise this design</Link>
          <Link to={path}>View details &#8599;</Link>
        </div>
        <button className="concept-link" onClick={()=>setConcept(true)}>Explore the 3D bracelet studio &rarr;</button>
      </div>
      <div className="hero-showcase">
        <div className="hero-photo" tabIndex={0} role="group" aria-label="Swipe or use arrow keys to change designs"
          onPointerDown={e=>{origin.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId);}}
          onPointerCancel={()=>{origin.current=null;}}
          onPointerUp={e=>{
            if (!origin.current) return;
            const dx=e.clientX-origin.current[0],dy=e.clientY-origin.current[1];
            if(Math.abs(dx)>35 && Math.abs(dx)>Math.abs(dy)) changeDesign(dx<0?1:-1);
            origin.current=null;
          }}
          onKeyDown={e=>{
            if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();changeDesign(e.key==='ArrowLeft'?-1:1);}
          }}>
          <ProductImage key={item.id+'-'+current} src={photos[current]} alt={item.name+' photo '+(current+1)} width={1200} priority />
        </div>
        {photos.length>1 && <div className="hero-dots" role="group" aria-label="Product photos">
          {photos.map((src,i)=><button key={i} aria-pressed={i===current} aria-label={'Show photo '+(i+1)} onClick={()=>movePhoto(i-current)} />)}
        </div>}
      </div>
      {autoplay && <div className="slide-nav">
        <button aria-label="Previous slide" onClick={()=>changeDesign(-1)}>&larr;</button>
        <button aria-label="Next slide" onClick={()=>changeDesign(1)}>&rarr;</button>
        <span>{String((multiple?position:current)+1).padStart(2,'0')}</span>
        <div className="slide-meter" aria-hidden="true"><i key={item.id+'-'+current+'-'+slides.running} className={slides.running?'running':''} /></div>
        <span>{String(multiple?products.length:photos.length).padStart(2,'0')}</span>
        <button {...slides.controls} aria-label={slides.paused?'Play slideshow':'Pause slideshow'}>{slides.paused?'Play':'Pause'}</button>
      </div>}
    </div>
  </section>;
}
