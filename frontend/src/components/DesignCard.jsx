import {artwork,colours} from '../utils/palette.js';
import {useCart} from '../context/CartContext.jsx';
import {measure} from '../analytics.js';
import { Rating } from './Reviews.jsx';
import { useSlides } from '../hooks/useSlides.js';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductImage from './ProductImage.jsx';
import { Heart } from './Saved.jsx';
import { rupee } from '../utils/format.js';

export default function DesignCard({ product, order }) {
  const [index, setIndex] = useState(0);
  const {add,openDrawer}=useCart();
  const touch = useRef(null);
  const photos = product.images?.length ? product.images : [product.image];
  const path = '/product/' + product.slug;
  const current = index % photos.length;
  const slides = useSlides(photos.length > 1, () => setIndex(i => (i+1)%photos.length), 4600 + (order % 3)*850);
  function tilt(e) {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const style = e.currentTarget.style;
    style.setProperty('--rx', (0.5-y)*7+'deg');
    style.setProperty('--ry', (x-0.5)*8+'deg');
    style.setProperty('--spot', x*100+'% '+y*100+'%');
  }
  function swipe(e) {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.clientX;
    const dy = e.changedTouches[0].clientY - touch.current.clientY;
    touch.current = null;
    if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)) {
      setIndex((current + photos.length + (dx<0 ? 1 : -1)) % photos.length);
    }
  }
  const art=artwork(product);
  if(art)return <article className="campaign-card" style={colours(product)}>
    <Link to={path} onClick={()=>measure('select_item',[product])}>
      <div className={'zl-artwork '+art} role="img" aria-label={product.name+' styled showcase'} />
      <strong>{rupee(product.price)}</strong><h3>{product.name.split(/\s+(?=\d+-Piece)/i)[0]}</h3>
      <span>{product.stock?product.name.split(/\s+(?=\d+-Piece)/i)[1]:'Sold out'}</span>
    </Link><Heart product={product}/>{product.sku==="AL-CR-008"&&product.details?.hero?.enable3D!==false&&<Link className="studio-card" to="/custom-jewellery#studio">Try in 3D</Link>}
  </article>;
  return <article className="design-card" {...slides.region} onPointerMove={tilt}>
    <div className="design-shell">
      <div className="design-media">
        <div className="design-frame" onTouchStart={e=>{touch.current=e.touches[0];}} onTouchEnd={swipe}>
          <Link onClick={()=>measure('select_item',[product])} to={path}>
            <ProductImage product={product} key={photos[current]} src={photos[current]} alt={product.name + ', photo ' + (current+1)} width={1000} />
          </Link>
          <Heart product={product} />
          {photos.length>1 && <button className="frame-number" {...slides.controls} title={slides.paused?"Play photos":"Pause photos"}>
            <span aria-hidden="true">{slides.paused ? <>&#9654;</> : <>&#10074;&#10074;</>}</span> {current+1} / {photos.length}<span className="reader-only">{slides.paused?' Play photos':' Pause photos'}</span>
          </button>}
        </div>
        {photos.length>1 && <div className="design-reel" role="group" aria-label={product.name + ' photos'}>
          {photos.map((src,i)=><button key={src+i} aria-label={'Show photo '+(i+1)} aria-pressed={current===i} onClick={()=>setIndex(i)}>
            <ProductImage product={product} src={src} alt="" width={144} />
          </button>)}
        </div>}
      </div>
      <div className="design-info">
        <h3><Link onClick={()=>measure('select_item',[product])} to={path}>{product.name}</Link></h3>
        <small>{[product.material,product.details?.colours?.join(" / ")].filter(Boolean).join(" · ")}</small><Rating product={product} />
        <div className="design-actions">
          <div><small>{product.stock > 0 ? 'As shown' : 'Sold out'}</small><strong>{rupee(product.price)}</strong></div>
          <Link to={path+'#customise'}>Customise <span aria-hidden="true">&#8599;</span></Link>
        </div>
      </div>
    </div>
  </article>;
}

