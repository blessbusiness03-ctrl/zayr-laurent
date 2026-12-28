import {theme} from '../utils/palette.js';
import {measure} from '../analytics.js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'zl-cart-v2';
export const MAX_QTY = 10;
const CartContext = createContext(null);

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// Cart item: { id, slug, name, price, image, material, stock, qty }
export function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* storage band ho to bhi chalta rahe */ }
  }, [items]);

  const limit = p => Math.min(MAX_QTY, p.stock ?? MAX_QTY);

  const add = useCallback((product, qty = 1) => {
    if(product.stock>0)measure('add_to_cart',[{id:product.id,price:product.price,qty}]);
    setItems(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) {
        return prev.map(i => (i.id === product.id ? { ...i, stock: product.stock, qty: Math.min(i.qty + qty, limit(product)) } : i));
      }
      const { id, slug, name, price, image, material, stock } = product;
      return [...prev, { id, slug, name, price, image, material, stock, palette:theme(product), shade:product.details?.hero?.theme?undefined:product.details?.colours?.[0], size: product.details?.size, qty: Math.min(qty, limit(product)) }];
    });
  }, []);

  const setQty = useCallback((id, qty) => {
    setItems(prev =>
      qty < 1 ? prev.filter(i => i.id !== id) : prev.map(i => (i.id === id ? { ...i, qty: Math.min(qty, limit(i)) } : i))
    );
  }, []);

  const remove = useCallback(id => {measure("remove_from_cart",items.filter(i=>i.id===id)); setItems(prev => prev.filter(i => i.id !== id));}, [items]);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => ({
    items,
    count: items.reduce((s, i) => s + i.qty, 0),
    subtotal: items.reduce((s, i) => s + i.qty * i.price, 0),
    add, setQty, remove, clear,
    drawerOpen,
    openDrawer: () => setDrawerOpen(true),
    closeDrawer: () => setDrawerOpen(false),
  }), [items, drawerOpen, add, setQty, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
