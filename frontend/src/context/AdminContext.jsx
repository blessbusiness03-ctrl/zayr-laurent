import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';

const KEY_STORE = 'zl-admin-key';
const AdminContext = createContext(null);

const readKey = () => { try { return sessionStorage.getItem(KEY_STORE) || ''; } catch { return ''; } };
const writeKey = k => { try { k ? sessionStorage.setItem(KEY_STORE, k) : sessionStorage.removeItem(KEY_STORE); } catch { /* ignore */ } };

// Admin key sirf is browser tab ke session tak yaad rehti hai (tab band = logout).
export function AdminProvider({ children }) {
  const [adminKey, setAdminKey] = useState(readKey);
  const [status, setStatus] = useState(() => (readKey() ? 'checking' : 'out')); // checking | in | out

  useEffect(() => {
    if (!adminKey || status !== 'checking') return;
    api.admin.stats(adminKey)
      .then(() => setStatus('in'))
      .catch(() => { writeKey(''); setAdminKey(''); setStatus('out'); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async key => {
    await api.admin.stats(key); // galat key par error throw hoga
    writeKey(key);
    setAdminKey(key);
    setStatus('in');
  }, []);

  const logout = useCallback(() => {
    writeKey('');
    setAdminKey('');
    setStatus('out');
  }, []);

  // Kisi bhi admin call par 401 aaye to logout
  const handleError = useCallback(err => {
    if (err?.status === 401) logout();
    return err;
  }, [logout]);

  return (
    <AdminContext.Provider value={{ adminKey, status, login, logout, handleError }}>
      {children}
    </AdminContext.Provider>
  );
}

export const useAdmin = () => useContext(AdminContext);
