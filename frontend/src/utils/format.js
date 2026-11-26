export const rupee = n => '₹' + Number(n || 0).toLocaleString('en-IN');

export const formatDate = iso =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export const STATUS_LABELS = {
  pending: 'Order Mila',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const discountPct = (price, mrp) => (mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0);

// Server ke jaisa hi hisaab — sirf dikhane ke liye. Asli total server tay karta hai.
export function estimateTotals(subtotal, s) {
  const shipping = subtotal === 0 || subtotal >= s.freeShippingMin ? 0 : s.shippingFee;
  const gst = Math.round(subtotal * s.gstRate);
  return { subtotal, shipping, gst, total: subtotal + shipping + gst };
}
