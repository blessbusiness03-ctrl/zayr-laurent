import { STATUS_LABELS, formatDate } from '../utils/format.js';

const FLOW = ['pending', 'confirmed', 'shipped', 'delivered'];

export default function StatusTimeline({ order }) {
  if (order.status === 'cancelled') {
    const c = order.statusHistory.find(h => h.status === 'cancelled');
    return (
      <div className="timeline cancelled">
        <p><strong>This order has been cancelled.</strong></p>
        {c && <p className="muted-sm">{formatDate(c.at)}{c.note ? ` — ${c.note}` : ''}</p>}
      </div>
    );
  }

  const reached = FLOW.indexOf(order.status);
  return (
    <ol className="timeline">
      {FLOW.map((s, i) => {
        const h = order.statusHistory.find(x => x.status === s);
        return (
          <li key={s} className={i <= reached ? 'done' : ''}>
            <span className="dot" />
            <div>
              <strong>{STATUS_LABELS[s]}</strong>
              {h && <small>{formatDate(h.at)}</small>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
