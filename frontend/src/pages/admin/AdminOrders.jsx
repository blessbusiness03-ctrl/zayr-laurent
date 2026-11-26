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

export default function AdminOrders() {
  const { adminKey, handleError } = useAdmin();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || 'all';
  const [q, setQ] = useState('');
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);
  const [confirm, setConfirm] = useState(null); // { order, next }
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    api.admin.orders(adminKey, { status, q }).then(setOrders).catch(e => setError(handleError(e)));
  }, [adminKey, status, q, handleError]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const setStatusFilter = s => {
    const next = new URLSearchParams(params);
    s === 'all' ? next.delete('status') : next.set('status', s);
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
        <div><h1>Orders</h1><p className="muted-sm">Order par click karke poori detail dekhein</p></div>
        <button className="btn btn-outline btn-sm-pad" onClick={load}>↻ Refresh</button>
      </div>

      <div className="chips">
        {['all', ...Object.keys(STATUS_LABELS)].map(s => (
          <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
            {s === 'all' ? 'Sabhi' : STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="toolbar">
          <input className="input" placeholder="Order ID, naam ya phone se dhoondhein…" value={q} onChange={e => setQ(e.target.value)} />
        </div>

        {error ? <ErrorBox error={error} onRetry={load} /> : !orders ? <Loader /> : orders.length === 0 ? (
          <div className="state">Is filter mein koi order nahi hai.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Aage badhayein</th></tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <OrderRow key={o.id} o={o} expanded={open === o.id} onToggle={() => setOpen(open === o.id ? null : o.id)} onChange={change} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!confirm}
        title={`Order ${confirm?.order.id} cancel karein?`}
        message="Is order ka stock wapas jud jaayega. Ye wapas nahi hoga."
        confirmLabel="Haan, cancel karein"
        danger
        busy={busy}
        onConfirm={() => apply(confirm.order, confirm.next)}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}

function OrderRow({ o, expanded, onToggle, onChange }) {
  return (
    <>
      <tr className={expanded ? 'row-open' : ''}>
        <td><button className="link-btn" onClick={onToggle}>{expanded ? '▾' : '▸'} {o.id}</button><br /><small className="muted-sm">{formatDate(o.createdAt)}</small></td>
        <td>{o.customer.name}<br /><small className="muted-sm">{o.customer.phone}</small></td>
        <td>{o.items.reduce((s, i) => s + i.qty, 0)}</td>
        <td>{rupee(o.totals.total)}<br /><small className="muted-sm">{o.paymentMethod} · {o.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}</small></td>
        <td><span className={`status-badge s-${o.status}`}>{STATUS_LABELS[o.status]}</span></td>
        <td className="nowrap">
          {NEXT[o.status].map(n => (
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
                {o.notes && <><h5>Customer ke notes</h5><p>{o.notes}</p></>}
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
