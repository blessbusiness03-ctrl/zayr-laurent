import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import OrderSummary from '../components/OrderSummary.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { api } from '../api/client.js';
import { rupee, estimateTotals } from '../utils/format.js';
import { useSEO } from '../seo/useSEO.js';

export const LAST_ORDER_KEY = 'zl-last-order';

const STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab',
  'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Other',
];

const EMPTY = { name: '', phone: '', email: '', address: '', city: '', state: '', pincode: '' };

export default function Checkout() {
  useSEO({ title: 'Checkout', noindex: true });
  const { items, subtotal, clear } = useCart();
  const settings = useSettings();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const totals = estimateTotals(subtotal, settings);

  if (items.length === 0) {
    return (
      <section className="section page-top container center">
        <h2>Checkout ke liye cart mein kuch nahi hai</h2>
        <Link to="/shop" className="btn btn-gold mt-20">Shop Karein</Link>
      </section>
    );
  }

  const submit = async e => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const order = await api.createOrder({
        customer: form,
        items: items.map(i => ({ productId: i.id, qty: i.qty })),
        paymentMethod: 'COD',
        notes,
      });
      try { localStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ id: order.id, phone: order.customer.phone })); } catch { /* ignore */ }
      clear();
      toast('Order place ho gaya! 🎉', 'success');
      navigate(`/order/${order.id}`, { state: { order }, replace: true });
    } catch (err) {
      setError(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section page-top">
      <div className="container">
        <div className="section-head"><h2>Checkout</h2></div>

        {error && <div className="alert">{error}</div>}

        <form className="checkout-grid" onSubmit={submit}>
          <div className="panel">
            <h3 className="panel-title">Delivery Details</h3>
            <div className="form-grid">
              <label>Poora naam*<input className="input" value={form.name} onChange={set('name')} required minLength={2} autoComplete="name" /></label>
              <label>Mobile number*<input className="input" type="tel" value={form.phone} onChange={set('phone')} required placeholder="10 digit" autoComplete="tel" /></label>
              <label className="span-2">Email (order update ke liye)<input className="input" type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
              <label className="span-2">Address*<textarea className="input" rows="3" value={form.address} onChange={set('address')} required minLength={8} autoComplete="street-address" /></label>
              <label>City*<input className="input" value={form.city} onChange={set('city')} required autoComplete="address-level2" /></label>
              <label>State*
                <select className="input" value={form.state} onChange={set('state')} required>
                  <option value="">Chunein</option>
                  {STATES.map(s => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label>Pincode*<input className="input" value={form.pincode} onChange={set('pincode')} required inputMode="numeric" maxLength={6} autoComplete="postal-code" /></label>
              <label className="span-2">Order notes (optional)<textarea className="input" rows="2" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Gift wrap, ring size, etc." /></label>
            </div>

            <h3 className="panel-title mt-40">Payment</h3>
            <label className="pay-option active">
              <input type="radio" checked readOnly />
              <div><strong>Cash on Delivery</strong><small>Delivery par cash ya UPI se payment</small></div>
            </label>
            <p className="muted-sm">Online payment (UPI / Card) jaldi aa raha hai.</p>
          </div>

          <OrderSummary totals={totals}>
            <div className="mini-items">
              {items.map(i => (
                <div className="mini-item" key={i.id}>
                  <ProductImage src={i.image} alt={i.name} className="thumb" />
                  <span>{i.name} × {i.qty}</span>
                  <span>{rupee(i.price * i.qty)}</span>
                </div>
              ))}
            </div>
            <button className="btn btn-gold btn-block mt-20" disabled={submitting}>
              {submitting ? 'Order place ho raha hai…' : `Order Place Karein · ${rupee(totals.total)}`}
            </button>
            <p className="muted-sm center mt-10">Final amount server confirm karega.</p>
          </OrderSummary>
        </form>
      </div>
    </section>
  );
}
