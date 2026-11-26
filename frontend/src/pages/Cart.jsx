import { Link } from 'react-router-dom';
import { useCart, MAX_QTY } from '../context/CartContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import ProductImage from '../components/ProductImage.jsx';
import QtyControl from '../components/QtyControl.jsx';
import OrderSummary from '../components/OrderSummary.jsx';
import { rupee, estimateTotals } from '../utils/format.js';
import { useSEO } from '../seo/useSEO.js';

export default function Cart() {
  useSEO({ title: 'Shopping Cart', noindex: true });
  const { items, subtotal, setQty, remove } = useCart();
  const settings = useSettings();
  const totals = estimateTotals(subtotal, settings);
  const toFree = settings.freeShippingMin - subtotal;

  if (items.length === 0) {
    return (
      <section className="section page-top container center">
        <h2>Aapka cart khaali hai</h2>
        <p className="muted mt-20 mb-20">Hamari collection mein kuch khaas zaroor milega.</p>
        <Link to="/shop" className="btn btn-gold">Shopping Shuru Karein</Link>
      </section>
    );
  }

  return (
    <section className="section page-top">
      <div className="container">
        <div className="section-head"><h2>Shopping Cart</h2></div>
        <div className="checkout-grid">
          <div className="panel">
            {toFree > 0 && (
              <p className="notice">Sirf <strong>{rupee(toFree)}</strong> aur ka saamaan jodein aur paayein <strong>Free Shipping</strong>.</p>
            )}
            {items.map(i => (
              <div className="line" key={i.id}>
                <ProductImage src={i.image} alt={i.name} className="thumb lg" />
                <div className="line-info">
                  <Link to={`/product/${i.slug}`}><h4>{i.name}</h4></Link>
                  <small className="muted-sm">{i.material}</small>
                  <QtyControl value={i.qty} onChange={q => setQty(i.id, q)} max={Math.min(MAX_QTY, i.stock ?? MAX_QTY)} />
                </div>
                <div className="line-price">
                  <strong>{rupee(i.price * i.qty)}</strong>
                  <button className="remove" onClick={() => remove(i.id)}>Hatayein</button>
                </div>
              </div>
            ))}
          </div>
          <OrderSummary totals={totals}>
            <Link to="/checkout" className="btn btn-gold btn-block mt-20">Checkout Karein</Link>
            <Link to="/shop" className="btn-link">← Shopping jaari rakhein</Link>
          </OrderSummary>
        </div>
      </div>
    </section>
  );
}
