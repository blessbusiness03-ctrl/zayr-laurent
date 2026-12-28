import {measure} from '../analytics.js';
import { updateAddress } from '../utils/address.js';
import { delivery } from '../components/Delivery.jsx';
import { useState,useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import OrderSummary from '../components/OrderSummary.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { api } from '../api/client.js';
import { rupee, estimateTotals } from '../utils/format.js';
import { useSEO } from '../seo/useSEO.js';
import PaymentStep from '../components/PaymentStep.jsx';

export const LAST_ORDER_KEY = 'zl-last-order';
const PAYMENT_SESSION = 'zl-payment-session';
const CHECKOUT_TOKEN = 'zl-checkout-token';

const STATES = [
  'Andaman and Nicobar Islands', 'Arunachal Pradesh', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Ladakh', 'Lakshadweep', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Puducherry', 'Sikkim', 'Tripura',
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab',
  'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
].sort().concat('Other');

const EMPTY = { name: '', phone: '', email: '', address: '', city: '', state: '', pincode: '' };

export default function Checkout() {
  useSEO({ title: 'Checkout', noindex: true });
  const { items, subtotal, clear } = useCart();
  const settings = useSettings();
  useEffect(()=>{if(items.length)measure('begin_checkout',items);},[]);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [method, setMethod] = useState('');
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem(PAYMENT_SESSION)) || null; } catch { return null; }
  });
  const [requested, setRequested] = useState(false);
  const options = settings.payments || {};
  const requestOnly = settings.payments && !options.razorpay && !options.manualUpi;
  const selectedMethod = method || (options.razorpay ? 'RAZORPAY' : options.manualUpi ? 'UPI_MANUAL' : '');
  const available = selectedMethod === 'RAZORPAY' ? options.razorpay : options.manualUpi;

  function complete(order) {
    try {
      localStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ id: order.id, phone: order.customer.phone }));
      if (order.paymentStatus === 'paid' || order.status === 'cancelled') {
        localStorage.removeItem(PAYMENT_SESSION);
        localStorage.removeItem(CHECKOUT_TOKEN);
      }
    } catch { /* Keep the visible order ID usable even if storage is unavailable. */ }
    clear();
    navigate(`/order/${order.id}`, { state: { order }, replace: true });
  }

  if (session) return <PaymentStep session={session} onComplete={complete} onReset={() => {
    localStorage.removeItem(PAYMENT_SESSION); localStorage.removeItem(CHECKOUT_TOKEN); setSession(null);
  }} />;

  const set = k => e => {
    const value = e.target.value;
    setForm(f => updateAddress(f, k, value, delivery));
  };
  const totals = estimateTotals(subtotal, settings);

  if (requested) return <section className="section page-top container center" role="status">
    <h2>Booking request received</h2>
    <p>We will contact you on {form.phone} to confirm availability, delivery and payment. No stock has been reserved yet.</p>
    <Link className="btn btn-gold mt-20" to="/shop">Continue shopping</Link>
  </section>;

  if (items.length === 0) {
    return (
      <section className="section page-top container center">
        <h2>Your cart is empty</h2>
        <Link to="/shop" className="btn btn-gold mt-20">Explore the Collection</Link>
      </section>
    );
  }

  if (!settings.payments) return <div className="section container center" role="status">{settings.failed
    ? <><p>Checkout settings could not load.</p><button className="btn btn-outline" onClick={settings.retry}>Try Again</button></>
    : 'Loading checkout...'}</div>;
  const submit = async e => {
    e.preventDefault();
    setError('');
    if (delivery(form.pincode).unsupported) { window.scrollTo(0, 0); return setError('Delivery is unavailable for this PIN code.'); }
    if ((!requestOnly && !available) || submitting) return;
    setSubmitting(true);
    try {
      if (requestOnly) {
        const message = [
          ...items.map(i => i.qty + ' x ' + i.name + (i.size ? ' / ' + i.size : '') + ' (' + i.slug + ')'),
          'Delivery: ' + form.city + ', ' + form.state + ' ' + form.pincode,
          notes.trim()
        ].join('\n');
        if (message.length > 1000) throw new Error('Please shorten your notes or split this request into smaller bookings.');
        await api.sendEnquiry({ name: form.name, phone: form.phone, interest: 'Booking request', message });
        measure('add_shipping_info',items);measure('booking_request_success',items);
        setRequested(true);
        clear();
        window.scrollTo(0, 0);
        return;
      }
      let token = localStorage.getItem(CHECKOUT_TOKEN);
      if (!token) { token = crypto.randomUUID(); localStorage.setItem(CHECKOUT_TOKEN, token); }
      const order = await api.createOrder({
        customer: form,
        items: items.map(i => ({ productId: i.id, qty: i.qty })),
        paymentMethod: selectedMethod,
        checkoutToken: token,
        notes,
      });
      try { localStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ id: order.id, phone: order.customer.phone })); } catch { /* ignore */ }
      const pending = { id: order.id, token };
      measure('add_shipping_info',items);measure('add_payment_info',items);
      localStorage.setItem(PAYMENT_SESSION, JSON.stringify(pending));
      setSession(pending);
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

        {error && <div role="alert" className="alert">{error}</div>}

        <p className="trust-note">{requestOnly?'Review your bag and contact details. This request does not reserve stock or take payment.':'Check your address and total before continuing to payment.'} <Link className="text-link" to="/cart">Edit bag</Link></p>
        <form className="checkout-grid" onSubmit={submit}>
          <div className="panel">
            <h3 className="panel-title">Delivery Details</h3>
            <div className="form-grid">
              <label>Full name*<input className="input" value={form.name} onChange={set('name')} required minLength={2} autoComplete="name" /></label>
              <label>Mobile number*<input className="input" type="tel" value={form.phone} onChange={set('phone')} required placeholder="10-digit mobile number" autoComplete="tel" /></label>
              {!requestOnly && <>
              <label className="span-2">Email (for order updates)<input className="input" type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
              <label className="span-2">Address*<textarea className="input" rows="3" value={form.address} onChange={set('address')} required minLength={8} autoComplete="street-address" /></label>
              </>}
              <label>PIN code*<input className="input" value={form.pincode} onChange={set('pincode')} required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" /></label>
              <label>City*<input className="input" value={form.city} onChange={set('city')} required autoComplete="address-level2" /></label>
              <label>State*
                <select className="input" autoComplete="address-level1" value={form.state} onChange={set('state')} required>
                  <option value="">Select</option>
                  {STATES.map(s => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className="span-2">Order notes or gift message (optional)<textarea className="input" rows="2" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional gift message or size request" /></label>
            </div>

            {requestOnly ? <p className="mt-20">Send a booking request. We will call to confirm stock, address and payment before placing your order.</p> : <>
            <h3 className="panel-title mt-40">Payment</h3>
            {options.razorpay && <label className={`pay-option ${selectedMethod === 'RAZORPAY' ? 'active' : ''}`}>
              <input type="radio" name="payment" value="RAZORPAY" checked={selectedMethod === 'RAZORPAY'} onChange={() => setMethod('RAZORPAY')} disabled={!options.razorpay} />
              <div><strong>Razorpay - UPI / Cards</strong><small>{options.razorpay ? 'Secure online payment with automatic verification.' : 'Currently unavailable'}</small></div>
            </label>}
            {options.manualUpi && <label className={`pay-option ${selectedMethod === 'UPI_MANUAL' ? 'active' : ''}`}>
              <input type="radio" name="payment" value="UPI_MANUAL" checked={selectedMethod === 'UPI_MANUAL'} onChange={() => setMethod('UPI_MANUAL')} disabled={!options.manualUpi} />
              <div><strong>Direct UPI / QR</strong><small>{options.manualUpi ? 'Pay to our UPI account and submit your UTR for manual verification.' : 'Currently unavailable'}</small></div>
            </label>}
            <p className="muted-sm">Prepaid orders only. Orders are confirmed after payment verification.</p>
            </>}
          </div>

          <OrderSummary totals={totals}>
            <div className="mini-items">
              {items.map(i => (
                <div className="mini-item" key={i.id}>
                  <ProductImage product={i} src={i.image} alt={i.name} className="thumb" />
                  <span>{i.name}{i.size && " / " + i.size} × {i.qty}</span>
                  <span>{rupee(i.price * i.qty)}</span>
                </div>
              ))}
            </div>
            <Link className="text-link" to="/policies" target="_blank">Shipping, returns and terms</Link>
            <button className="btn btn-gold btn-block mt-20" disabled={submitting || (!requestOnly && !available)}>
              {requestOnly ? (submitting ? 'Sending...' : 'Request booking') : submitting ? 'Preparing payment...' : 'Continue to Payment'}
            </button>
            <p className="muted-sm center mt-10">{requestOnly ? 'Estimated total. No payment is taken now.' : 'Review the final total on the payment screen before paying.'}</p>
          </OrderSummary>
        </form>
      </div>
    </section>
  );
}
