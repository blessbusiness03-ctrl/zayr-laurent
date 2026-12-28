import {sale} from '../analytics.js';
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import StatusTimeline from '../components/StatusTimeline.jsx';
import { Loader, ErrorBox } from '../components/States.jsx';
import { api } from '../api/client.js';
import { rupee, formatDate } from '../utils/format.js';
import { LAST_ORDER_KEY } from './Checkout.jsx';
import { useSEO } from '../seo/useSEO.js';

export default function OrderSuccess() {
  useSEO({ title: 'Order Status', noindex: true });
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
      setError(new Error('To view your order, please enter your Order ID and mobile number on the Track Order page.'));
      return;
    }
    api.trackOrder(id, saved.phone).then(result=>{setOrder(result);sale(result);}).catch(setError);
  }, [id, order]);

  useEffect(() => {
    if (order?.paymentStatus !== 'verification_pending' || order.status === 'cancelled') return;
    let active = true;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      try {
        const latest = await api.trackOrder(id, order.customer.phone);
        if(active)sale(latest);
        if (active && (latest.paymentStatus !== order.paymentStatus || latest.status !== order.status)) setOrder(latest);
      } catch { /* Keep the pending state if the service is unavailable. */ }
    }, 10000);
    return () => { active = false; clearInterval(timer); };
  }, [id, order]);

  useEffect(() => {
    if (!order || (order.paymentStatus !== 'paid' && order.status !== 'cancelled')) return;
    try {
      const session = JSON.parse(localStorage.getItem('zl-payment-session'));
      if (session?.id === order.id) {
        localStorage.removeItem('zl-payment-session');
        localStorage.removeItem('zl-checkout-token');
      }
    } catch { /* Storage disabled */ }
  }, [order]);

  if (error) return <section className="section page-top container"><ErrorBox error={error} /><div className="center"><Link to="/track" className="btn btn-gold">Track Order</Link></div></section>;
  if (!order) return <section className="section page-top"><Loader /></section>;

  return (
    <section className="section page-top">
      <div className="container narrow">
        <div className="success-head">
          {order.paymentStatus === 'paid' && order.status !== 'cancelled' && <div className="success-icon">&#10003;</div>}
          <h2 role="status">{order.status === 'cancelled' ? 'Order cancelled' : order.paymentStatus === 'paid' ? 'Payment successful' : order.paymentStatus === 'verification_pending' ? 'Payment verification pending' : 'Payment pending'}</h2>
          <p className="muted">{order.status === 'cancelled' ? 'Your order was cancelled.' : order.paymentStatus === 'paid' ? 'Your payment is verified and your order is confirmed.' : order.paymentStatus === 'verification_pending' ? 'Your payment reference was received. Your order will be confirmed after we verify the bank receipt. Do not pay again.' : 'Your order is awaiting prepaid payment. It is not confirmed yet.'}</p>
          {order.paymentStatus === 'refund_required' && <p className="alert">Payment was received for a cancelled order. Please contact the store for your refund.</p>}
          {order.paymentStatus === 'unpaid' && order.status !== 'cancelled' && <Link to="/checkout" className="btn btn-gold mt-20">Continue Payment</Link>}
          <p><Link to="/track" className="text-link">Track order</Link> &middot; <Link className="text-link" to="/policies#refunds">Cancellation and refund help</Link></p>
          <div className="order-id">Order ID: <strong>{order.id}</strong></div>
          <p className="muted-sm">Please keep this safe — you will need it to track your order.</p>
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
          <Link to="/shop" className="btn btn-gold">Continue Shopping</Link>
        </div>
      </div>
    </section>
  );
}
