import {useEffect,useRef} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart, MAX_QTY } from '../context/CartContext.jsx';
import ProductImage from './ProductImage.jsx';
import QtyControl from './QtyControl.jsx';
import { rupee } from '../utils/format.js';

export default function CartDrawer() {
  const { items, subtotal, setQty, remove, drawerOpen, closeDrawer } = useCart();
  const navigate = useNavigate();

  const panel=useRef(null);
  useEffect(()=>{
    if(!drawerOpen)return;
    const previous=document.activeElement;
    panel.current?.querySelector('button')?.focus();
    function keyboard(e){
      if(e.key==='Escape')closeDrawer();
      if(e.key!=='Tab')return;
      const items=panel.current.querySelectorAll('button:not([disabled]),a[href]');
      const first=items[0],last=items[items.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
    document.addEventListener('keydown',keyboard);
    return ()=>{document.removeEventListener('keydown',keyboard);previous?.focus();};
  },[drawerOpen]);
  const go = path => { closeDrawer(); navigate(path); };

  return (
    <>
      <div className={`overlay ${drawerOpen ? 'show' : ''}`} onClick={closeDrawer} />
      <aside role="dialog" aria-modal="true" aria-label="Your cart" ref={panel} inert={drawerOpen?undefined:""} className={`cart ${drawerOpen ? 'open' : ''}`} aria-hidden={!drawerOpen}>
        <div className="cart-head">
          <h3>Your Cart</h3>
          <button className="icon-btn" onClick={closeDrawer} aria-label="Close">✕</button>
        </div>

        <div className="cart-items">
          {items.length === 0 ? (
            <div className="cart-empty">
              <p>Your cart is empty ✦</p>
              <button className="btn btn-outline" onClick={() => go('/shop')}>Start Shopping</button>
            </div>
          ) : (
            items.map(i => (
              <div className="cart-item" key={i.id}>
                <ProductImage product={i} src={i.image} alt={i.name} className="thumb" />
                <div>
                  <Link to={`/product/${i.slug}`} onClick={closeDrawer}><h6>{i.name}{i.size && " / " + i.size}</h6></Link>
                  <div className="muted-sm">{rupee(i.price)}</div>
                  <QtyControl value={i.qty} onChange={q => setQty(i.id, q)} max={Math.min(MAX_QTY, i.stock ?? MAX_QTY)} />
                </div>
                <button className="remove" onClick={() => remove(i.id)}>Remove</button>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="cart-foot">
            <div className="cart-total"><span>Subtotal</span><strong>{rupee(subtotal)}</strong></div>
            <p className="muted-sm">GST and shipping are calculated at checkout.</p>
            <button className="btn btn-gold btn-block" onClick={() => go('/checkout')}>Checkout</button>
            <button className="btn-link" onClick={() => go('/cart')}>View Cart</button>
          </div>
        )}
      </aside>
    </>
  );
}
