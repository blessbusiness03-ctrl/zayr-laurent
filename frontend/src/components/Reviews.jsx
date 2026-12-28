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
  const [helpful,sort]=useState(false);
  const reviews=[...(product.reviews||[])];
  if(helpful)reviews.sort((a,b)=>b.helpful-a.helpful);
  async function feedback(id,action){
    try{const voter=localStorage.getItem('zl-vote')||crypto.randomUUID();
      localStorage.setItem('zl-vote',voter);
      await api.feedback(id,{voter,action});setMessage('Thank you for the feedback.');
    }catch{setMessage('Could not save feedback. Please try again.');}
  }
  useEffect(()=>{
    if (window.location.hash === '#reviews') document.getElementById('reviews')?.scrollIntoView();
  },[]);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const values=new FormData(e.currentTarget);
    setBusy(true);
    try {
      await api.rate(product.id,values);
      setSent(true);
      setMessage('Thank you. Your rating was recorded. Reviews are checked before publication.');
    } catch(error) { setMessage(error.message); }
    finally {setBusy(false);}
  }
  return <section className="reviews" id="reviews">
    <h2>Ratings &amp; reviews</h2>
    {!sent && <Rating product={product} />}
    {!reviews.length&&!sent&&<p>Be the first to review this design.</p>}
    {!!reviews.length&&<><p>{[5,4,3,2,1].map(n=><span key={n}>{n} stars · {product.distribution?.find(d=>d.stars===n)?.n||0} &nbsp; </span>)}</p>
    <button className="text-link" onClick={()=>sort(!helpful)}>{helpful?'Most recent':'Most helpful'}</button></>}
    {reviews.slice(0,more?20:3).map(review=><article key={review.id}>
      <strong>{review.stars} / 5 &middot; Verified buyer</strong>
      <time> · {new Date(review.created_at).toLocaleDateString('en-IN')}</time><p>{review.body}</p>
      {review.media&&<img width="200" loading="lazy" src={review.media} alt={'Customer photo of '+product.name}/>}
      {review.response&&<p><strong>Zayr Laurent</strong> {review.response}</p>}
      <button className="text-link" onClick={()=>feedback(review.id,'helpful')}>Helpful ({review.helpful})</button> · <button className="text-link" onClick={()=>feedback(review.id,'report')}>Report</button>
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
        <label>Optional photo (up to 5 MB)<input type="file" name="photo" accept="image/jpeg,image/webp,image/png"/></label>
        <label><input type="checkbox" name="permission"/> I own the photo and allow public display after moderation. I removed private details and location metadata.</label>
        <label>Order ID<input className="input" name="orderId" required maxLength={40} /></label>
        <label>Mobile number<input className="input" type="tel" name="phone" required maxLength={16} /></label>
        <button className="btn btn-gold" disabled={busy}>Submit rating</button>
      </form>
    </details>}
    <p role="status">{message}</p>
  </section>;
}
