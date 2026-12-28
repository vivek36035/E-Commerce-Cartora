import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import api from '../api/axios';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const cartKey = user?._id ? `cartora_cart_${user._id}` : 'cartora_cart_guest';

  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(cartKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(1999);
  const [baseShippingFee, setBaseShippingFee] = useState(99);
  const [storeSettings, setStoreSettings] = useState(null);

  // Fetch live delivery & festival settings once across the entire app
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await api.get('/settings');
        if (data?.settings) {
          setStoreSettings(data.settings);
          setFreeShippingThreshold(Number(data.settings.freeShippingThreshold ?? 1999));
          setBaseShippingFee(Number(data.settings.shippingFee ?? 99));
        }
      } catch {
        // fallback to defaults
      }
    };
    loadSettings();
  }, []);

  // Switch cart whenever logged-in user changes (and clear stale shared key)
  useEffect(() => {
    localStorage.removeItem('cartora_cart');
    try {
      const raw = localStorage.getItem(cartKey);
      setItems(raw ? JSON.parse(raw) : []);
    } catch {
      setItems([]);
    }
  }, [cartKey]);

  useEffect(() => {
    localStorage.setItem(cartKey, JSON.stringify(items));
  }, [cartKey, items]);

  const addToCart = useCallback((product, quantity = 1, selectedSize = '') => {
    setItems((prev) => {
      const existing = prev.find(
        (i) => i._id === product._id && (i.selectedSize || '') === (selectedSize || '')
      );
      if (existing) {
        const nextQty = Math.min(product.stock || 99, existing.quantity + quantity);
        return prev.map((i) =>
          i._id === product._id && (i.selectedSize || '') === (selectedSize || '')
            ? { ...i, quantity: nextQty, stock: product.stock }
            : i
        );
      }
      return [
        ...prev,
        {
          _id: product._id,
          name: product.name,
          price: product.price,
          image: product.image,
          category: product.category,
          stock: product.stock,
          selectedSize: selectedSize || '',
          quantity: Math.min(product.stock || 99, Math.max(1, quantity)),
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((productId, quantity, selectedSize = undefined) => {
    const matches = (i) =>
      i._id === productId &&
      (selectedSize === undefined || (i.selectedSize || '') === (selectedSize || ''));
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => !matches(i)));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        matches(i)
          ? { ...i, quantity: Math.min(i.stock || 99, quantity) }
          : i
      )
    );
  }, []);

  const removeFromCart = useCallback((productId, selectedSize = undefined) => {
    setItems((prev) =>
      prev.filter(
        (i) =>
          !(
            i._id === productId &&
            (selectedSize === undefined || (i.selectedSize || '') === (selectedSize || ''))
          )
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const shippingFee = useMemo(() => {
    if (items.length === 0) return 0;
    return subtotal >= freeShippingThreshold ? 0 : baseShippingFee;
  }, [items.length, subtotal, freeShippingThreshold, baseShippingFee]);

  const totalAmount = subtotal + shippingFee;

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        shippingFee,
        freeShippingThreshold,
        storeSettings,
        totalAmount,
        drawerOpen,
        setDrawerOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
