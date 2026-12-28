// Local data layer only. No tag, cookies or external requests.
export function consent(){
  try{return localStorage.getItem('zl-measure')==='yes';}catch{return false;}
}
export function measure(event,products=[],transaction){
  if(!consent())return;
  try{
    const items=products.map(p=>({item_id:p.productId||p.id,quantity:p.qty||1,price:p.price})).filter(p=>p.item_id);
    const ecommerce={currency:'INR',items};
    if(transaction){
      if(transaction.paymentStatus!=='paid'||transaction.status!=='delivered'||!transaction.id)return;
      const key='zl-measured-'+transaction.id;
      if(localStorage.getItem(key))return;
      ecommerce.transaction_id=transaction.id;
      ecommerce.value=transaction.totals.subtotal;
      ecommerce.tax=transaction.totals.gst;
      ecommerce.shipping=transaction.totals.shipping;
      localStorage.setItem(key,'yes');
    }else if(event==='purchase')return;
    const layer=window.dataLayer ||= [];
    layer.push({ecommerce:null});
    const page=typeof location==='undefined'?'':location.pathname;
    const cleanPath=/^\/(shop|about|contact|custom-jewellery|cart|checkout|track|policies|guides|product\/[a-z0-9-]+)?$/.test(page)?page:'/other';
    layer.push({event,ecommerce,page_path:cleanPath});
  }catch{/* Analytics must never interrupt checkout. */}
}
export function sale(order){
  if(order)measure('purchase',order.items,order);
}