import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import StatusTimeline from '../components/StatusTimeline.jsx';
import { Loader, ErrorBox } from '../components/States.jsx';
import { api } from '../api/client.js';
import { rupee, formatDate } from '../utils/format.js';
import { LAST_ORDER_KEY } from './Checkout.jsx';
import { useSEO } from '../seo/useSEO.js';

export default function OrderSuccess() {
  useSEO({ title: 'Order Confirmed', noindex: true });
  const { id } = useParams();
  const { state } = useLocation();
  const [order, setOrder] = useState(state?.order || null);
  const [error, setError] = useState(null);

  // Page refresh hone par order dobara laayein (phone localStorage se)
  useEffect(() => {
    if (order) return;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LAST_ORDER_KEY)); } catch { /* ignore */ }
    if (!saved || saved.id !== id) {
      setError(new Error('Order dekhne ke liye Track Order page par Order ID aur phone daalein.'));
      return;
    }
    api.trackOrder(id, saved.phone).then(setOrder).catch(setError);
  }, [id, order]);

  if (error) return <section className="section page-top container"><ErrorBox error={error} /><div className="center"><Link to="/track" className="btn btn-gold">Track Order</Link></div></section>;
  if (!order) return <section className="section page-top"><Loader /></section>;

  return (
    <section className="section page-top">
      <div className="container narrow">
        <div className="success-head">
          <div className="success-icon">✓</div>
          <h2>Shukriya, {order.customer.name}!</h2>
          <p className="muted">Aapka order mil gaya hai. Hum jaldi hi call karke confirm karenge.</p>
          <div className="order-id">Order ID: <strong>{order.id}</strong></div>
          <p className="muted-sm">Ise sambhal kar rakhein — order track karne ke liye kaam aayega.</p>
        </div>

        <div className="panel">
          <h3 className="panel-title">Order Status</h3>
          <StatusTimeline order={order} />
        </div>

        <div className="panel mt-20">
          <h3 className="panel-title">Items</h3>
          {order.items.map(i => (
            <div className="summary-row" key={i.productId}><span>{i.name} × {i.qty}</span><span>{rupee(i.lineTotal)}</span></div>
          ))}
          <hr />
          <div className="summary-row"><span>Subtotal</span><span>{rupee(order.totals.subtotal)}</span></div>
          <div className="summary-row"><span>GST</span><span>{rupee(order.totals.gst)}</span></div>
          <div className="summary-row"><span>Shipping</span><span>{order.totals.shipping ? rupee(order.totals.shipping) : 'Free'}</span></div>
          <div className="summary-row total"><span>Total ({order.paymentMethod})</span><span>{rupee(order.totals.total)}</span></div>
          <p className="muted-sm mt-10">Order date: {formatDate(order.createdAt)}</p>
        </div>

        <div className="center mt-40">
          <Link to="/shop" className="btn btn-gold">Shopping Jaari Rakhein</Link>
        </div>
      </div>
    </section>
  );
}
