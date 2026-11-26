import { config } from '../config.js';

// Order ki final keemat hamesha server par tay hoti hai — frontend ke bheje price par bharosa nahi.
export function calcTotals(lines) {
  const { freeShippingMin, shippingFee, gstRate } = config.pricing;
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const shipping = subtotal === 0 || subtotal >= freeShippingMin ? 0 : shippingFee;
  const gst = Math.round(subtotal * gstRate);
  return { subtotal, shipping, gst, total: subtotal + shipping + gst };
}
