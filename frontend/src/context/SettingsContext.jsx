import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';

// Pricing rules backend se aate hain; tab tak ye defaults.
const DEFAULTS = { freeShippingMin: 25000, shippingFee: 500, gstRate: 0.03 };
const SettingsContext = createContext(DEFAULTS);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);

  useEffect(() => {
    api.settings().then(setSettings).catch(() => {});
  }, []);

  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
