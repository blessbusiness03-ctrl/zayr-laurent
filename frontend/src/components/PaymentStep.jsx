import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { rupee } from '../utils/format.js';

let checkoutScript;
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  if (!checkoutScript) checkoutScript = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => window.Razorpay ? resolve() : reject(new Error('Payment window could not load. Please retry.'));
    script.onerror = () => { script.remove(); reject(new Error('Payment window could not load. Check your connection and retry.')); };
    document.head.appendChild(script);
  }).catch(error => { checkoutScript = null; throw error; });
  return checkoutScript;
}

export default function PaymentStep({ session, onComplete, onReset }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [mustCheck, setMustCheck] = useState(false);
  const [reference, setReference] = useState('');
  async function refresh() {
    setBusy(true); setError('');
    try {
      const result = await api.payment(session.id, session.token);
      setData(result);
      setMustCheck(false);
      if (result.order.paymentStatus === 'paid' && result.order.status !== 'cancelled') onComplete(result.order);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  useEffect(() => { refresh(); }, [session.id]);

  async function pay() {
    setBusy(true); setError('');
    try {
      await loadRazorpay();
      const current = await api.payment(session.id, session.token);
      setData(current);
      if (!current.razorpay) { setBusy(false); return; }
      const checkout = new window.Razorpay({
        ...current.razorpay,
        description: `Jewellery order ${session.id}`,
        theme: { color: '#852d48' },
        handler: async response => {
          try { onComplete(await api.verifyPayment(session.id, session.token, response)); }
          catch (e) { setMustCheck(true); setError(e.message + ' If money was debited, check payment status before retrying.'); }
          finally { setBusy(false); }
        },
        modal: { ondismiss: () => { setMustCheck(true); setBusy(false); setError('Payment window closed. If money was debited, check status before paying again.'); } },
      });
      checkout.on('payment.failed', () => { setBusy(false); setError('Payment was not completed. You can retry on this order.'); });
      checkout.open();
    } catch (e) { setBusy(false); setError(e.message); }
  }
  async function submitReference(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const order = await api.submitUpi(session.id, session.token, reference);
      setData({ order });
      onComplete(order);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  const order = data?.order;
  return <section className="section page-top"><div className="container narrow panel payment-step">
    <p className="eyebrow">Prepaid checkout</p><h2>Complete your payment</h2>
    <p>Order ID: <strong>{session.id}</strong></p>
    {order && <p className="payment-amount">{rupee(order.totals.total)}</p>}
    {error && <p className="alert" role="alert">{error}</p>}
    {order?.status === 'cancelled' ? <><p>This order was cancelled. Do not pay for it.{order.paymentStatus === 'refund_required' && ' Payment was received; contact the store for a refund.'}</p><button className="btn btn-outline" onClick={onReset}>Return to cart</button></> : <>
      {data?.razorpay && <><p>Choose from the available methods in Razorpay.</p><button className="btn btn-gold mt-20" disabled={busy || mustCheck} onClick={pay}>Pay {rupee(order.totals.total)}</button></>}
      {data?.upi && <div className="manual-upi">
        <p>Pay exactly <strong>{rupee(order.totals.total)}</strong> to <strong>{data.upi.name}</strong>.</p>
        <p className="upi-id">{data.upi.id}</p>
        {data.upi.qrUrl && <img className="upi-qr" src={data.upi.qrUrl} alt={`UPI payment QR for ${data.upi.name}`} />}
        <p className="muted-sm">Check the payee name and amount in your UPI app before paying. Use this order ID as your payment note.</p>
        <a className="btn btn-gold mt-20" href={data.upi.uri}>Open UPI App</a>
        <form onSubmit={submitReference} className="mt-20"><label>12-digit UPI reference / UTR<input className="input" value={reference} onChange={e => setReference(e.target.value)} inputMode="numeric" pattern="[0-9]{12}" maxLength={12} required /></label><button className="btn btn-outline mt-20" disabled={busy}>Submit for Verification</button></form>
        <p className="muted-sm mt-10">Submitting a reference does not confirm payment. We verify the bank receipt before confirming your order.</p>
      </div>}
      {order?.paymentStatus === 'verification_pending' && <p>Your UPI reference is awaiting seller verification. Do not pay again.</p>}
      <button className="btn btn-outline mt-20" disabled={busy} onClick={refresh}>{busy ? 'Please wait...' : 'Check Payment Status'}</button>
      <p className="mt-20"><Link to="/track">Track your order</Link> &middot; <Link to="/#contact">Contact the store</Link></p>
    </>}
  </div></section>;
}
