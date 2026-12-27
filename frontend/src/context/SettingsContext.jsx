import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';

// Pricing rules backend se aate hain; tab tak ye defaults.
const DEFAULTS = { freeShippingMin: 25000, shippingFee: 99, gstRate: 0.03 };
const SettingsContext = createContext(DEFAULTS);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    api.settings().then(data => {
      if (!data?.payments) throw new Error();
      if (active) setSettings(data);
    }).catch(() => {
      if (active) setSettings({ ...DEFAULTS, failed: true });
    });
    return () => { active = false; };
  }, [attempt]);
  const retry = () => { setSettings(DEFAULTS); setAttempt(n => n + 1); };

  return <SettingsContext.Provider value={{ ...settings, retry }}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
