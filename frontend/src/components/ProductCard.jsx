import {colours,artwork} from '../utils/palette.js';
import {measure} from '../analytics.js';
import { Rating } from './Reviews.jsx';
import { Heart } from './Saved.jsx';
import { Link } from 'react-router-dom';
import ProductImage from './ProductImage.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { rupee, discountPct } from '../utils/format.js';

export default function ProductCard({ product: p, index = 0 }) {
  const { add } = useCart();
  const toast = useToast();
  const off = p.details?.verifiedMrp && discountPct(p.price, p.mrp);
  const outOfStock = p.stock < 1;

  const handleAdd = () => {
    add(p, 1);
    toast(`${p.name} has been added to your cart`);
  };

  return (
    <article className="product" style={{ ...colours(p), animationDelay: `${index * 0.06}s` }}>
      <div className="product-card-photo">
      <Link onClick={()=>measure('select_item',[p])} to={`/product/${p.slug}`} className="product-img">
        {artwork(p)?<div className={'zl-artwork '+artwork(p)} role="img" aria-label={p.name+' styled showcase'} />:<ProductImage product={p} src={p.image} alt={p.material ? `${p.name} – ${p.material}` : p.name} width={600} />}
        {p.tag && <span className="product-tag">{p.tag}</span>}
        {off > 0 && <span className="product-off">-{off}%</span>}
        {outOfStock && <span className="sold-out">Sold Out</span>}
      </Link>
      <Heart product={p} />
      </div>
      <div className="product-body">
        <small>{[p.material,p.details?.colours?.join(' / '),p.details?.size].filter(Boolean).join(' · ')}</small>
        <h4><Link onClick={()=>measure('select_item',[p])} to={`/product/${p.slug}`}>{p.name}</Link></h4>
        <Rating product={p} />
        <div className="price">
          {rupee(p.price)}
          {p.details?.verifiedMrp && p.mrp > p.price && <del>{rupee(p.mrp)}</del>}
        </div>
        <Link className="btn btn-gold btn-block" to={`/product/${p.slug}#customise`} aria-label={`Customise ${p.name}`}>✧ Customise</Link>
        <button className="btn btn-outline add-btn" onClick={handleAdd} disabled={outOfStock}>
          {outOfStock ? 'Sold Out' : 'Add to Cart'}
        </button>
      </div>
    </article>
  );
}

