import { useRef, useState } from 'react';
import { api } from '../../api/client.js';
import { useAdmin } from '../../context/AdminContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { imgUrl } from '../../utils/format.js';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif';
const MAX_MB = 5;

// Photos: upload (click or drag & drop), add by link, reorder, set cover, remove.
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
    if (files.length < fileList.length) toast('Only JPG, PNG, WEBP or AVIF photos are supported', 'error');
    const big = files.filter(f => f.size > MAX_MB * 1024 * 1024);
    if (big.length) toast(`${big.length} ${big.length === 1 ? 'photo was' : 'photos were'} larger than ${MAX_MB} MB and skipped`, 'error');
    files = files.filter(f => f.size <= MAX_MB * 1024 * 1024);
    if (files.length > room) {
      toast(`You can add only ${room} more ${room === 1 ? 'photo' : 'photos'}`, 'error');
      files = files.slice(0, room);
    }
    if (!files.length) return;

    setUploading(files.length);
    try {
      const { urls } = await api.admin.upload(adminKey, files);
      onChange([...images, ...urls]);
      toast(`${urls.length} ${urls.length === 1 ? 'photo' : 'photos'} uploaded`, 'success');
    } catch (err) {
      toast(handleError(err).message, 'error');
    } finally {
      setUploading(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function addLink() {
    const url = link.trim();
    if (!/^https:\/\/\S+$/.test(url)) return toast('The link must start with https://', 'error');
    if (images.includes(url)) return toast('This photo has already been added', 'error');
    if (room < 1) return toast(`A maximum of ${max} photos is allowed`, 'error');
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
              {broken[src] ? <div className="thumb-broken">Photo failed to load</div> : (
                <img src={imgUrl(src, 300)} alt={`Photo ${i + 1}`} onError={() => setBroken(b => ({ ...b, [src]: true }))} />
              )}
              {i === 0 && <span className="cover-badge">Cover</span>}
              <div className="thumb-tools">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} title="Move left">←</button>
                {i !== 0 && <button type="button" onClick={() => makeCover(i)} title="Set as cover">★</button>}
                <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} title="Move right">→</button>
                <button type="button" className="danger" onClick={() => removeAt(i)} title="Remove">✕</button>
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
            <><span className="spinner" /> Uploading {uploading} {uploading === 1 ? 'photo' : 'photos'}…</>
          ) : (
            <>
              <strong>Drag photos here</strong>
              <span>or click to browse · JPG, PNG, WEBP · up to {MAX_MB} MB · {room} more allowed</span>
            </>
          )}
          <input ref={inputRef} type="file" accept={ACCEPT} multiple={max > 1} hidden onChange={e => handleFiles(e.target.files)} />
        </div>
      )}

      {room > 0 && (
        <div className="link-row">
          <input className="input" placeholder="Or paste a photo link (https://…)" value={link}
            onChange={e => setLink(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } }} />
          <button type="button" className="btn btn-outline btn-sm-pad" onClick={addLink}>Add</button>
        </div>
      )}
      {max > 1 && images.length > 1 && <p className="hint">The first photo is the cover — it is the one shown in the store. Tap ★ to make any photo the cover.</p>}
    </div>
  );
}
