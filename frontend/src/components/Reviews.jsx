import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

export function Rating({product}) {
  return <p className="rating">{product.ratingCount
    ? <><span aria-hidden="true">&#9733;</span> {product.rating.toFixed(1)} / 5 &middot; {product.ratingCount} {product.ratingCount===1?'rating':'ratings'}</>
    : 'No ratings yet'}</p>;
}

export default function Reviews({product}) {
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const [more,setMore]=useState(false);
  const reviews=product.reviews || [];
  useEffect(()=>{
    if (window.location.hash === '#reviews') document.getElementById('reviews')?.scrollIntoView();
  },[]);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const values=Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try {
      await api.rate(product.id,{...values, stars:Number(values.stars)});
      setSent(true);
      setMessage('Thank you. Your rating was recorded. Written reviews are checked before publication.');
    } catch(error) { setMessage(error.message); }
    finally {setBusy(false);}
  }
  return <section className="reviews" id="reviews">
    <h2>Ratings &amp; reviews</h2>
    {!sent && <Rating product={product} />}
    {reviews.slice(0,more?20:3).map(review=><article key={review.id}>
      <strong>{review.stars} / 5 &middot; Verified buyer</strong>
      <p>{review.body}</p>
    </article>)}
    {reviews.length>3 && <button className="btn btn-outline" onClick={()=>setMore(!more)}>{more?'Show fewer':'Read more reviews'}</button>}
    {!sent && <details><summary>Rate this product</summary>
      <form onSubmit={submit}>
        <p>Use the order ID and mobile number from your delivered order. These details stay private.</p>
        <label>Rating<select name="stars" className="input" required defaultValue="">
          <option value="" disabled>Select stars</option>
          {[5,4,3,2,1].map(n=><option key={n} value={n}>{n} / 5</option>)}
        </select></label>
        <label>Public review (optional)<textarea className="input" name="body" maxLength={500} placeholder="How did it fit? Please leave out personal details." /></label>
        <label>Order ID<input className="input" name="orderId" required maxLength={40} /></label>
        <label>Mobile number<input className="input" type="tel" name="phone" required maxLength={16} /></label>
        <button className="btn btn-gold" disabled={busy}>Submit rating</button>
      </form>
    </details>}
    <p role="status">{message}</p>
  </section>;
}
