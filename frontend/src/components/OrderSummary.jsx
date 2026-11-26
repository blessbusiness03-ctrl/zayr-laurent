import { rupee } from '../utils/format.js';

export default function OrderSummary({ totals, children }) {
  return (
    <div className="summary">
      <h3>Order Summary</h3>
      <div className="summary-row"><span>Subtotal</span><span>{rupee(totals.subtotal)}</span></div>
      <div className="summary-row"><span>GST (3%)</span><span>{rupee(totals.gst)}</span></div>
      <div className="summary-row">
        <span>Shipping</span>
        <span>{totals.shipping === 0 ? <em className="free">Free</em> : rupee(totals.shipping)}</span>
      </div>
      <div className="summary-row total"><span>Total</span><span>{rupee(totals.total)}</span></div>
      {children}
    </div>
  );
}
