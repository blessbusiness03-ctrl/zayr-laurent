import {useState} from 'react';
import {api} from '../../api/client.js';
import {groupPhotos, importFolders} from './importFolders.mjs';

const historyKey = 'zl.folder.results.v1';
function history() {
  try { return JSON.parse(sessionStorage.getItem(historyKey)) || []; }
  catch { return []; }
}

export default function Importer({adminKey,reload}) {
  const [groups,select] = useState([]);
  const [results,show] = useState(history);
  const [busy,wait] = useState(false);
  const [message,setMessage] = useState('');
  function save(rows) {
    show(rows);
    try { sessionStorage.setItem(historyKey, JSON.stringify(rows)); } catch {}
  }
  async function run() {
    if (busy || !groups.length) return;
    wait(true);
    setMessage('');
    const previous = results.filter(row => !row.status.startsWith('Failed'));
    try {
      const rows = await importFolders(groups, ({name,photos}) => {
        const packet = new FormData();
        packet.set('name',name);
        photos.forEach(file => packet.append('images',file));
        return api.admin.importDraft(adminKey,packet);
      }, partial => save([...previous,...partial]));
      const failed = new Set(rows.filter(row => row.status.startsWith('Failed')).map(row => row.path));
      select(groups.filter(group => failed.has(group.path)));
      setMessage(failed.size ? failed.size+' failed. Retry or select corrected folders.' : 'Finished. Review private drafts in Approvals.');
      await reload();
    } catch { setMessage('Refresh Approvals to see the latest drafts.'); }
    finally { wait(false); }
  }
  return <details className="card"><summary>Import from a local or synced Google Drive folder</summary>
    <p>Choose a folder with one subfolder per product and up to eight photos each. Folder names become private working titles. No AI or Google API calls are made.</p>
    <input aria-label="Product photo folder" type="file" disabled={busy} multiple webkitdirectory="" accept="image/*" onChange={e=>{
      const next = groupPhotos(e.target.files);
      e.target.value='';
      select(next);
      save([]);
      setMessage(next.length ? next.length+' folders selected' : 'No photos found.');
    }}/>
    <button className="btn-sm" disabled={busy||!groups.length} onClick={run}>{busy?'Importing…':results.length && groups.length?'Retry failed folders':'Import private drafts'}</button>
    <p role="status">{message || (busy && results.length+' folders checked')}</p>
    {!!results.length && <><p>Last batch in this tab. Select the folder again after refreshing to retry.</p>
      <ul style={{overflowWrap:'anywhere'}}>{results.map(row=><li key={row.path}>{row.path} — {row.status}</li>)}</ul>
      <button disabled={busy} className="btn-sm" onClick={()=>{save([]);setMessage('');}}>Clear results</button></>}
  </details>;
}
