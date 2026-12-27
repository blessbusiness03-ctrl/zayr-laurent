import { useAdmin } from '../../context/AdminContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { api } from '../../api/client.js';
import { Loader, ErrorBox } from '../../components/States.jsx';

export default function AdminReviews(){
  const {adminKey, handleError}=useAdmin();
  const {data,error,loading,reload}=useFetch(()=>api.admin.reviews(adminKey),[adminKey]);
  async function change(r){
    try {await api.admin.publish(adminKey,r.id,!r.approved); reload();}
    catch(e) {window.alert(handleError(e).message);}
  }
  if(loading) return <Loader/>;
  if(error) return <ErrorBox error={error} onRetry={reload}/>;
  return <div className="reviews"><h1>Customer reviews</h1>
    <p>Check for private information or abuse. All ratings count regardless of whether the text is published.</p>
    {!data.length && <p>No written reviews yet.</p>}
    {data.map(r=><article key={r.id} className="card"><strong>{r.name} &middot; {r.stars}/5</strong><p>{r.body}</p>
      <button className="btn-sm" onClick={()=>change(r)}>{r.approved?'Hide review':'Publish review'}</button>
    </article>)}
  </div>;
}
