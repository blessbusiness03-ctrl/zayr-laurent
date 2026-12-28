import { useAdmin } from '../../context/AdminContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { api } from '../../api/client.js';
import { Loader, ErrorBox } from '../../components/States.jsx';

export default function AdminReviews(){
  const {adminKey, handleError}=useAdmin();
  const {data,error,loading,reload}=useFetch(()=>api.admin.reviews(adminKey),[adminKey]);
  async function change(r,reply){
    try {await api.admin.publish(adminKey,r.id,reply===undefined?!r.approved:r.approved,reply); reload();}
    catch(e) {window.alert(handleError(e).message);}
  }
  if(loading) return <Loader/>;
  if(error) return <ErrorBox error={error} onRetry={reload}/>;
  return <div className="reviews"><h1>Customer reviews</h1>
    <p>Check for private information or abuse. Only approved reviews count. Check consent and image metadata before approval.</p>
    {!data.length && <p>No reviews yet.</p>}
    {data.map(r=><article key={r.id} className="card"><strong>{r.name} &middot; {r.stars}/5</strong><p>{r.body}</p><p>Reports {r.reports}</p>{r.media&&r.permission&&<img width="180" src={r.media} alt="Permitted customer upload"/>}
      <form onSubmit={e=>{e.preventDefault();change(r,new FormData(e.currentTarget).get('reply'));}}><label>Public reply<textarea className="input" maxLength="500" name="reply" defaultValue={r.response}/></label><button className="btn-sm">Save reply</button></form>
      <button className="btn-sm" onClick={()=>change(r)}>{r.approved?'Hide review':'Publish review'}</button>
    </article>)}
  </div>;
}
