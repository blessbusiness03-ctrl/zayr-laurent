import QRCode from 'qrcode';

export async function upiInstructions({ upiId, upiName }, order) {
  const amount = Number(order.totals.total);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Invalid order amount');
  const params = new URLSearchParams({
    pa: upiId, pn: upiName, am: amount.toFixed(2), cu: 'INR', tn: order.id
  });
  const uri = 'upi://pay?' + params.toString().replaceAll('+', '%20');
  const qrUrl = await QRCode.toDataURL(uri, { margin: 4, width: 420 });
  return { id: upiId, name: upiName, uri, qrUrl };
}
