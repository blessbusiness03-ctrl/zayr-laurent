import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useAdmin } from '../../context/AdminContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Loader, ErrorBox } from '../../components/States.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { rupee, formatDate, STATUS_LABELS } from '../../utils/format.js';

const NEXT = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const PAYMENT_LABELS = { verification_pending: 'Awaiting UPI verification', unpaid: 'Unpaid', paid: 'Paid', refund_required: 'Refund required' };

export default function AdminOrders({ payments = false }) {
  const { adminKey, handleError } = useAdmin();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const filterKey = payments ? 'paymentStatus' : 'status';
  const status = params.get(filterKey) || 'all';
  const labels = payments ? PAYMENT_LABELS : STATUS_LABELS;
  const [methods, setMethods] = useState(null);
  const [q, setQ] = useState('');
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);
  const [confirm, setConfirm] = useState(null); // { order, next }
  const [busy, setBusy] = useState(false);
  const [paymentReview, setPaymentReview] = useState(null);

  useEffect(() => {
    if (!payments || busy || paymentReview) return;
    let active = true;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      try {
        const list = await api.admin.orders(adminKey, { paymentStatus: status, q });
        if (active) setOrders(list);
      } catch { /* Manual refresh still reports errors. */ }
    }, 15000);
    return () => { active = false; clearInterval(timer); };
  }, [payments, busy, paymentReview, adminKey, status, q]);

  const review = async () => {
    setBusy(true);
    try {
      const updated = await api.admin.reviewPayment(adminKey, paymentReview.order.id, paymentReview.action);
      setOrders(list => list.map(o => o.id === updated.id ? updated : o));
      setPaymentReview(null);
      load();
      toast('Payment review saved', 'success');
    } catch (err) { toast(handleError(err).message, 'error'); }
    finally { setBusy(false); }
  };

  const load = useCallback(() => {
    setError(null);
    api.admin.orders(adminKey, { [filterKey]: status, q }).then(setOrders).catch(e => setError(handleError(e)));
    if (payments) api.settings().then(s => setMethods(s.payments)).catch(() => setMethods(null));
  }, [adminKey, status, q, handleError, filterKey, payments]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const setStatusFilter = s => {
    const next = new URLSearchParams(params);
    s === 'all' ? next.delete(filterKey) : next.set(filterKey, s);
    setParams(next, { replace: true });
  };

  const apply = async (order, next) => {
    setBusy(true);
    try {
      const updated = await api.admin.updateStatus(adminKey, order.id, next, '');
      setOrders(list => list.map(o => (o.id === updated.id ? updated : o)));
      toast(`${order.id} → ${STATUS_LABELS[next]}`, 'success');
      setConfirm(null);
    } catch (err) {
      toast(handleError(err).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const change = (order, next) => (next === 'cancelled' ? setConfirm({ order, next }) : apply(order, next));

  return (
    <>
      <div className="page-head">
        <div><h1>{payments ? 'Payment tracking' : 'Orders'}</h1><p className="muted-sm">{payments ? 'Review bank credits, UPI references and payments that need a refund.' : 'Select an order to view its full details'}</p></div>
        <button className="btn btn-outline btn-sm-pad" onClick={load}>↻ Refresh</button>
      </div>

      {payments && <div className="card"><h3>Checkout payment methods</h3>
        {['razorpay', 'manualUpi'].map(key => <p key={key}><strong>{key === 'razorpay' ? 'Razorpay (UPI / cards)' : 'Direct UPI / QR'}</strong> · {methods ? methods[key] ? 'Enabled' : 'Setup required' : 'Status unavailable'}</p>)}
        <p className="muted-sm">Configure merchant details on the backend host. Submitted UPI references appear below for verification.</p>
      </div>}
      <div className="chips">
        {['all', ...Object.keys(labels)].map(s => (
          <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
            {s === 'all' ? 'All' : labels[s]}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="toolbar">
          <input className="input" placeholder="Search by order ID, name or phone…" value={q} onChange={e => setQ(e.target.value)} />
        </div>

        {error ? <ErrorBox error={error} onRetry={load} /> : !orders ? <Loader /> : orders.length === 0 ? (
          <div className="state">No orders match this filter.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Next Step</th></tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <OrderRow key={o.id} o={o} expanded={open === o.id} onToggle={() => setOpen(open === o.id ? null : o.id)} onChange={change} onReview={action => setPaymentReview({ order: o, action })} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!paymentReview}
        title={paymentReview?.action === 'approve' ? 'Verify bank receipt and confirm payment?' : 'Reject this UPI reference?'}
        message={paymentReview?.action === 'approve' ? `Confirm only after checking that ${rupee(paymentReview.order.totals.total)} was credited to your account with UTR ${paymentReview.order.paymentReference}. A screenshot or UTR alone is not proof of payment.` : 'The order will remain unpaid. The customer can submit a corrected reference. Do not ask them to pay twice.'}
        confirmLabel={paymentReview?.action === 'approve' ? 'Bank credit verified - approve' : 'Reject reference'}
        busy={busy}
        onConfirm={review}
        onCancel={() => setPaymentReview(null)}
      />
      <ConfirmDialog
        open={!!confirm}
        title={`Cancel order ${confirm?.order.id}?`}
        message="The items in this order will be returned to stock. This cannot be undone."
        confirmLabel="Yes, cancel order"
        danger
        busy={busy}
        onConfirm={() => apply(confirm.order, confirm.next)}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}

function OrderRow({ o, expanded, onToggle, onChange, onReview }) {
  return (
    <>
      <tr className={expanded ? 'row-open' : ''}>
        <td><button className="link-btn" onClick={onToggle}>{expanded ? '▾' : '▸'} {o.id}</button><br /><small className="muted-sm">{formatDate(o.createdAt)}</small></td>
        <td>{o.customer.name}<br /><small className="muted-sm">{o.customer.phone}</small></td>
        <td>{o.items.reduce((s, i) => s + i.qty, 0)}</td>
        <td>{rupee(o.totals.total)}<br /><small className="muted-sm">{o.paymentMethod} · {o.paymentStatus.replaceAll('_', ' ')}</small>{o.paymentReference && <p className="muted-sm">Reference: {o.paymentReference}</p>}{o.paymentStatus === 'refund_required' && <p className="alert">Refund manually through the payment provider/bank. Cancelling does not refund automatically.</p>}</td>
        <td><span className={`status-badge s-${o.status}`}>{STATUS_LABELS[o.status]}</span></td>
        <td className="nowrap">
          {o.paymentMethod === 'UPI_MANUAL' && o.paymentStatus === 'verification_pending' && o.status === 'pending' && <><button className="btn-sm" onClick={() => onReview('approve')}>Verify UPI</button><button className="btn-sm danger" onClick={() => onReview('reject')}>Reject UTR</button></>}
          {NEXT[o.status].filter(n => n === 'cancelled' || o.paymentMethod === 'COD' || o.paymentStatus === 'paid').map(n => (
            <button key={n} className={`btn-sm ${n === 'cancelled' ? 'danger' : ''}`} onClick={() => onChange(o, n)}>
              {n === 'cancelled' ? 'Cancel' : `→ ${STATUS_LABELS[n]}`}
            </button>
          ))}
          {NEXT[o.status].length === 0 && <span className="muted-sm">—</span>}
        </td>
      </tr>
      {expanded && (
        <tr className="detail-row">
          <td colSpan={6}>
            <div className="order-detail">
              <div>
                <h5>Delivery Address</h5>
                <p>{o.customer.name}<br />{o.customer.address}<br />{o.customer.city}, {o.customer.state} – {o.customer.pincode}</p>
                <p>📞 <a href={`tel:${o.customer.phone}`}>{o.customer.phone}</a>{o.customer.email && <><br />✉ {o.customer.email}</>}</p>
                {o.notes && <><h5>Customer Notes</h5><p>{o.notes}</p></>}
              </div>
              <div>
                <h5>Items</h5>
                {o.items.map(i => (
                  <div className="od-item" key={i.productId}>
                    <span className="mini-thumb">{i.image && <img src={i.image} alt="" />}</span>
                    <span>{i.name} × {i.qty}</span>
                    <b>{rupee(i.lineTotal)}</b>
                  </div>
                ))}
                <p className="muted-sm">Subtotal {rupee(o.totals.subtotal)} · GST {rupee(o.totals.gst)} · Shipping {rupee(o.totals.shipping)}</p>
              </div>
              <div>
                <h5>History</h5>
                {o.statusHistory.map((h, idx) => <p key={idx}><span className={`status-badge s-${h.status}`}>{STATUS_LABELS[h.status]}</span> <small className="muted-sm">{formatDate(h.at)}</small></p>)}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
