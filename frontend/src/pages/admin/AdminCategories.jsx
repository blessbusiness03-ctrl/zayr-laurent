import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useAdmin } from '../../context/AdminContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Loader, ErrorBox } from '../../components/States.jsx';
import ImageUploader from '../../components/admin/ImageUploader.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';

const EMPTY = { name: '', image: '', sortOrder: 0 };

export default function AdminCategories() {
  const { adminKey, handleError } = useAdmin();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | category id
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(() => {
    api.admin.categories(adminKey).then(setList).catch(e => setError(handleError(e)));
  }, [adminKey, handleError]);
  useEffect(() => { load(); }, [load]);

  const startNew = () => { setEditing('new'); setForm({ ...EMPTY, sortOrder: (list?.length || 0) + 1 }); };
  const startEdit = c => { setEditing(c.id); setForm({ name: c.name, image: c.image || '', sortOrder: c.sortOrder ?? 0 }); };
  const cancel = () => { setEditing(null); setForm(EMPTY); };

  const save = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing === 'new') {
        await api.admin.createCategory(adminKey, form);
        toast(`"${form.name}" category ban gayi`, 'success');
      } else {
        await api.admin.saveCategory(adminKey, editing, form);
        toast('Category update ho gayi', 'success');
      }
      cancel();
      load();
    } catch (err) {
      toast(handleError(err).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api.admin.deleteCategory(adminKey, toDelete.id);
      toast(`"${toDelete.name}" delete ho gayi`, 'success');
      load();
    } catch (err) {
      toast(handleError(err).message, 'error');
    } finally {
      setToDelete(null);
    }
  };

  if (error) return <ErrorBox error={error} onRetry={load} />;
  if (!list) return <Loader />;

  const editor = (
    <form className="card cat-editor" onSubmit={save}>
      <h3 className="card-title">{editing === 'new' ? 'Nayi category' : 'Category edit'}</h3>
      <div className="cat-editor-grid">
        <div>
          <label>Naam *
            <input className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="jaise: Nose Pins" maxLength={40} autoFocus required />
          </label>
          <label>Kram (chhota number pehle dikhega)
            <input className="input" type="number" value={form.sortOrder} onChange={e => setForm(f => ({ ...f, sortOrder: e.target.value }))} />
          </label>
          {editing !== 'new' && <p className="muted-sm">URL: /shop?category={editing} (ye nahi badalta)</p>}
        </div>
        <div>
          <span className="field-label">Cover photo (Home page par dikhegi)</span>
          <ImageUploader images={form.image ? [form.image] : []} onChange={imgs => setForm(f => ({ ...f, image: imgs[0] || '' }))} max={1} />
        </div>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn btn-outline" onClick={cancel}>Rehne dein</button>
        <button className="btn btn-gold" disabled={saving}>{saving ? 'Save ho raha hai…' : 'Save karein'}</button>
      </div>
    </form>
  );

  return (
    <>
      <div className="page-head">
        <div><h1>Categories</h1><p className="muted-sm">Shop ke filter aur Home page ki collections yahin se aati hain</p></div>
        {!editing && <button className="btn btn-gold btn-sm-pad" onClick={startNew}>+ Nayi Category</button>}
      </div>

      {editing === 'new' && editor}

      <div className="cat-grid">
        {list.map(c => (
          editing === c.id ? <div key={c.id} className="cat-span">{editor}</div> : (
            <div className="cat-card" key={c.id}>
              <div className="cat-img img-wrap">{c.image && <img src={c.image} alt="" />}</div>
              <div className="cat-body">
                <h3>{c.name}</h3>
                <p className="muted-sm">{c.liveCount} live · {c.productCount} kul products</p>
                <div className="row-actions">
                  <Link to={`/admin/products?category=${c.id}`} className="btn-sm">Products</Link>
                  <button className="btn-sm" onClick={() => startEdit(c)}>Edit</button>
                  <button className="btn-sm danger" onClick={() => setToDelete(c)} disabled={c.productCount > 0}
                    title={c.productCount > 0 ? 'Pehle is category ke products hatayein' : 'Delete'}>Delete</button>
                </div>
              </div>
            </div>
          )
        ))}
      </div>
      {list.length === 0 && !editing && <div className="state">Abhi koi category nahi hai. Pehle ek banayein.</div>}

      <ConfirmDialog
        open={!!toDelete}
        title={`"${toDelete?.name}" category delete karein?`}
        message="Ye shop ke filter aur Home page se hat jaayegi."
        confirmLabel="Haan, delete karein"
        danger
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
