import { Link, useNavigate } from 'react-router-dom';
import { useCart, MAX_QTY } from '../context/CartContext.jsx';
import ProductImage from './ProductImage.jsx';
import QtyControl from './QtyControl.jsx';
import { rupee } from '../utils/format.js';

export default function CartDrawer() {
  const { items, subtotal, setQty, remove, drawerOpen, closeDrawer } = useCart();
  const navigate = useNavigate();

  const go = path => { closeDrawer(); navigate(path); };

  return (
    <>
      <div className={`overlay ${drawerOpen ? 'show' : ''}`} onClick={closeDrawer} />
      <aside className={`cart ${drawerOpen ? 'open' : ''}`} aria-hidden={!drawerOpen}>
        <div className="cart-head">
          <h3>Aapka Cart</h3>
          <button className="icon-btn" onClick={closeDrawer} aria-label="Band karein">✕</button>
        </div>

        <div className="cart-items">
          {items.length === 0 ? (
            <div className="cart-empty">
              <p>Aapka cart khaali hai ✦</p>
              <button className="btn btn-outline" onClick={() => go('/shop')}>Shopping Karein</button>
            </div>
          ) : (
            items.map(i => (
              <div className="cart-item" key={i.id}>
                <ProductImage src={i.image} alt={i.name} className="thumb" />
                <div>
                  <Link to={`/product/${i.slug}`} onClick={closeDrawer}><h6>{i.name}</h6></Link>
                  <div className="muted-sm">{rupee(i.price)}</div>
                  <QtyControl value={i.qty} onChange={q => setQty(i.id, q)} max={Math.min(MAX_QTY, i.stock ?? MAX_QTY)} />
                </div>
                <button className="remove" onClick={() => remove(i.id)}>Hatayein</button>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="cart-foot">
            <div className="cart-total"><span>Subtotal</span><strong>{rupee(subtotal)}</strong></div>
            <p className="muted-sm">GST aur shipping checkout par jodi jaayegi.</p>
            <button className="btn btn-gold btn-block" onClick={() => go('/checkout')}>Checkout</button>
            <button className="btn-link" onClick={() => go('/cart')}>Poora cart dekhein</button>
          </div>
        )}
      </aside>
    </>
  );
}
