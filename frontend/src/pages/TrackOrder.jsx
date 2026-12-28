import {sale} from '../analytics.js';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import StatusTimeline from '../components/StatusTimeline.jsx';
import { api } from '../api/client.js';
import { rupee, formatDate, STATUS_LABELS } from '../utils/format.js';
import { LAST_ORDER_KEY } from './Checkout.jsx';
import { useSEO } from '../seo/useSEO.js';

function lastOrder() {
  try { return JSON.parse(localStorage.getItem(LAST_ORDER_KEY)) || {}; } catch { return {}; }
}

export default function TrackOrder() {
  useSEO({ title: 'Track Your Order', noindex: true });
  const saved = lastOrder();
  const [id, setId] = useState(saved.id || '');
  const [phone, setPhone] = useState(saved.phone || '');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setError(''); setOrder(null); setLoading(true);
    try {
      const result=await api.trackOrder(id.trim(),phone.trim()); setOrder(result); sale(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section page-top">
      <div className="container narrow">
        <div className="section-head">
          <p className="eyebrow">Order Status</p>
          <h2>Track Your Order</h2>
        </div>

        <form className="panel track-form" onSubmit={submit}>
          <label>Order ID<input className="input" value={id} onChange={e => setId(e.target.value)} placeholder="ZL261125-XXXX" required /></label>
          <label>Mobile number<input className="input" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Number used for the order" required /></label>
          <button className="btn btn-gold" disabled={loading}>{loading ? 'Searching…' : 'Track Order'}</button>
        </form>

        {error && <div className="alert mt-20">{error}</div>}

        {order && (
          <div className="panel mt-20">
            <div className="track-head">
              <div><small className="muted-sm">Order</small><h3>{order.id}</h3></div>
              <span className={`status-badge s-${order.status}`}>{STATUS_LABELS[order.status]}</span>
            </div>
            <StatusTimeline order={order} />
            <p className="mt-20"><strong>Payment:</strong> {order.paymentStatus === 'paid' ? 'Verified' : order.paymentStatus === 'verification_pending' ? 'UPI reference awaiting seller verification. Do not pay again.' : order.paymentStatus === 'refund_required' ? 'Refund required. Please contact the store.' : 'Awaiting payment'}</p>
            <hr />
            {order.items.map(i => (
              <div className="summary-row" key={i.productId}><span>{i.name}{order.status === 'delivered' && i.slug && <><br/><Link className="text-link" to={'/product/'+i.slug+'#reviews'}>Rate this product</Link></>} × {i.qty}</span><span>{rupee(i.lineTotal)}</span></div>
            ))}
            <div className="summary-row total"><span>Total</span><span>{rupee(order.totals.total)}</span></div>
            <p className="muted-sm mt-10">Order date: {formatDate(order.createdAt)}</p>
          </div>
        )}
      </div>
    </section>
  );
}
