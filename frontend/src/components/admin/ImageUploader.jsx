import { useRef, useState } from 'react';
import { api } from '../../api/client.js';
import { useAdmin } from '../../context/AdminContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { imgUrl } from '../../utils/format.js';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif';
const MAX_MB = 5;

// Photos: upload (click ya drag & drop), link se jodna, aage-peeche karna, cover banana, hatana.
export default function ImageUploader({ images, onChange, max = 8 }) {
  const { adminKey, handleError } = useAdmin();
  const toast = useToast();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [link, setLink] = useState('');
  const [broken, setBroken] = useState({});

  const room = max - images.length;

  async function handleFiles(fileList) {
    let files = [...fileList].filter(f => ACCEPT.split(',').includes(f.type));
    if (files.length < fileList.length) toast('Sirf JPG, PNG, WEBP ya AVIF photo chalegi', 'error');
    const big = files.filter(f => f.size > MAX_MB * 1024 * 1024);
    if (big.length) toast(`${big.length} photo ${MAX_MB} MB se badi thi, chhod di`, 'error');
    files = files.filter(f => f.size <= MAX_MB * 1024 * 1024);
    if (files.length > room) {
      toast(`Sirf ${room} aur photo laga sakte hain`, 'error');
      files = files.slice(0, room);
    }
    if (!files.length) return;

    setUploading(files.length);
    try {
      const { urls } = await api.admin.upload(adminKey, files);
      onChange([...images, ...urls]);
      toast(`${urls.length} photo upload ho gayi`, 'success');
    } catch (err) {
      toast(handleError(err).message, 'error');
    } finally {
      setUploading(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function addLink() {
    const url = link.trim();
    if (!/^https:\/\/\S+$/.test(url)) return toast('Link https:// se shuru hona chahiye', 'error');
    if (images.includes(url)) return toast('Ye photo pehle se lagi hai', 'error');
    if (room < 1) return toast(`Zyada se zyada ${max} photos`, 'error');
    onChange([...images, url]);
    setLink('');
  }

  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= images.length) return;
    const next = [...images];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const makeCover = i => onChange([images[i], ...images.filter((_, k) => k !== i)]);
  const removeAt = i => onChange(images.filter((_, k) => k !== i));

  return (
    <div className="uploader">
      {images.length > 0 && (
        <div className="thumb-grid">
          {images.map((src, i) => (
            <div className={`thumb-card ${i === 0 ? 'cover' : ''}`} key={src}>
              {broken[src] ? <div className="thumb-broken">Photo load nahi hui</div> : (
                <img src={imgUrl(src, 300)} alt={`Photo ${i + 1}`} onError={() => setBroken(b => ({ ...b, [src]: true }))} />
              )}
              {i === 0 && <span className="cover-badge">Cover</span>}
              <div className="thumb-tools">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} title="Pehle">←</button>
                {i !== 0 && <button type="button" onClick={() => makeCover(i)} title="Cover banayein">★</button>}
                <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} title="Baad mein">→</button>
                <button type="button" className="danger" onClick={() => removeAt(i)} title="Hatayein">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {room > 0 && (
        <div
          className={`dropzone ${dragging ? 'over' : ''}`}
          onClick={() => !uploading && inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); if (!uploading) handleFiles(e.dataTransfer.files); }}
          role="button"
          tabIndex={0}
          onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        >
          {uploading ? (
            <><span className="spinner" /> {uploading} photo upload ho rahi hai…</>
          ) : (
            <>
              <strong>Photo yahan kheench kar daalein</strong>
              <span>ya click karke chunein · JPG, PNG, WEBP · {MAX_MB} MB tak · {room} aur laga sakte hain</span>
            </>
          )}
          <input ref={inputRef} type="file" accept={ACCEPT} multiple={max > 1} hidden onChange={e => handleFiles(e.target.files)} />
        </div>
      )}

      {room > 0 && (
        <div className="link-row">
          <input className="input" placeholder="Ya photo ka link chipkayein (https://…)" value={link}
            onChange={e => setLink(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } }} />
          <button type="button" className="btn btn-outline btn-sm-pad" onClick={addLink}>Jodein</button>
        </div>
      )}
      {max > 1 && images.length > 1 && <p className="hint">Pehli photo "Cover" hai — wahi shop mein dikhegi. ★ dabakar kisi bhi photo ko cover banayein.</p>}
    </div>
  );
}
