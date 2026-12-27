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

export default function Studio({ products, selected, onChoose }) {
  const [concept,setConcept] = useState(false);
  const [id,setId] = useState(null);
  const [index,setIndex] = useState(0);
  const origin = useRef(null);
  const strip = useRef(null);
  const item = products.find(p=>p.id===id) || products.find(p=>p.featured && p.stock>0) || products.find(p=>p.stock>0) || products[0];
  const position = products.indexOf(item);
  useEffect(()=>{
    const row = strip.current;
    const button = row?.children[position];
    if (button) row.scrollLeft = button.offsetLeft - (row.clientWidth-button.offsetWidth)/2;
  },[position,concept]);
  function selectProduct(i) {
    setId(products[(i+products.length)%products.length].id);
    setIndex(0);
  }
  const multiple = products.length > 1;
  const autoplay = multiple || item?.images?.length > 1;
  const slides = useSlides(!concept && autoplay, () => {
    if (multiple) selectProduct(position + 1);
    else setIndex(i => (i + 1) % item.images.length);
  }, 5500);
  if (concept) return <>
    <button className="return-gallery" onClick={()=>setConcept(false)}> &larr; Back to our jewellery</button>
    <Concept selected={selected} onChoose={onChoose} />
  </>;
  if (!item) return <section className="atelier gallery-wait"><h1>Custom jewellery</h1>
    <a href="#customise">Request a design</a></section>;
  const photos = item.images?.length ? item.images : [item.image];
  const current = index % photos.length;
  const move = step => setIndex((current + step + photos.length) % photos.length);
  const path = '/product/' + item.slug;
  const playback = <button {...slides.controls} aria-label={slides.paused ? 'Play slideshow' : 'Pause slideshow'}>{slides.paused ? 'Play' : 'Pause'}</button>;
  return <section className="atelier real-studio" {...slides.region}>
    <div className="container atelier-grid">
      <div className="intro">
        <p className="kicker">Zayr Laurent / Custom jewellery</p>
        <h1 aria-live={slides.paused ? "polite" : "off"}>{item.name}</h1>
        <p>{item.stock < 1 && <strong>Sold out. </strong>}Choose a piece and tell us which colours, details or sizes you would like to change.</p>
      </div>
      <div className="display-case">
        <div className="photo-stage" tabIndex={0} role="group" aria-label="Product photos. Swipe or use arrow keys."
          onPointerDown={e=>{origin.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId);}}
          onPointerCancel={()=>{origin.current=null;}}
          onPointerUp={e=>{
            if (!origin.current) return;
            const dx=e.clientX-origin.current[0], dy=e.clientY-origin.current[1];
            if (Math.abs(dx)>35 && Math.abs(dx)>Math.abs(dy)) move(dx<0?1:-1);
            origin.current=null;
          }}
          onKeyDown={e=>{
            if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}
          }}>
          {photos.length>1 && [-1,1].map(side=><div className={side===1?'wing right':'wing left'} key={side} aria-hidden="true">
            <ProductImage src={photos[(current+side+photos.length)%photos.length]} alt="" width={420} />
          </div>)}
          <ProductImage key={photos[current]} className="main-shot" src={photos[current]} alt={item.name+' photo '+(current+1)} width={1080} priority />
        </div>
        {photos.length>1 && <div className="viewer-actions">
          <button onClick={()=>move(-1)} aria-label="Previous photo">&larr;</button>
          <span aria-live={slides.paused ? "polite" : "off"}>Photo {current+1} of {photos.length}</span>
          <button onClick={()=>move(1)} aria-label="Next photo">&rarr;</button>
          {!multiple && playback}
        </div>}
      </div>
      <div className="choices">
        {products.length>1 && <div className="product-picker">
          <div className="viewer-actions">
            <button aria-label="Previous product" onClick={()=>selectProduct(position-1)}>&larr;</button>
            <span aria-live={slides.paused ? "polite" : "off"}>Product {position+1} of {products.length}</span>
            <button aria-label="Next product" onClick={()=>selectProduct(position+1)}>&rarr;</button>
            {playback}
          </div>
          <div className="pick-set" ref={strip}>{products.map((p,i)=>
          <button key={p.id} aria-label={p.name} title={p.name} aria-pressed={item.id===p.id}
            onClick={()=>selectProduct(i)}>
            <ProductImage src={p.image} width={140} alt="" />
          </button>)}</div></div>}
        <div className="hero-btns">
          <Link className="btn" to={path+'#customise'}>Customise this design</Link>
          <Link to={path}>View details &rarr;</Link>
        </div>
        <button className="concept-link" onClick={()=>setConcept(true)}>Try a sample bracelet in 3D &#8599;</button>
      </div>
    </div>
  </section>;
}
