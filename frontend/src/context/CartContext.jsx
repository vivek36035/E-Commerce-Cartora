import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Wallet, X } from 'lucide-react';
import { useAuth } from './AuthContext';
import api from '../api/axios';
import { formatPrice } from '../utils/format';

const CartContext = createContext(null);

const getTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const readTodayBudget = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      if (parsed.date !== getTodayKey()) {
        localStorage.removeItem(key);
        return 0;
      }
      return Number(parsed.amount) > 0 ? Number(parsed.amount) : 0;
    }
    // Old format (no date) — clear it so it doesn't stick forever
    localStorage.removeItem(key);
    return 0;
  } catch {
    return 0;
  }
};

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const cartKey = user?._id ? `cartora_cart_${user._id}` : 'cartora_cart_guest';
  const budgetKey = user?._id ? `cartora_budget_${user._id}` : 'cartora_budget_guest';

  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(cartKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [budget, setBudgetState] = useState(() => readTodayBudget(budgetKey));
  const [budgetAlert, setBudgetAlert] = useState(null);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(1999);
  const [baseShippingFee, setBaseShippingFee] = useState(99);
  const [storeSettings, setStoreSettings] = useState(null);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const budgetRef = useRef(budget);
  budgetRef.current = budget;

  const applyStoreSettings = useCallback((nextSettings) => {
    if (!nextSettings) return;
    setStoreSettings(nextSettings);
    setFreeShippingThreshold(Number(nextSettings.freeShippingThreshold ?? 1999));
    setBaseShippingFee(Number(nextSettings.shippingFee ?? 99));
    try {
      localStorage.setItem(
        'cartora_festival_settings',
        JSON.stringify({
          theme: nextSettings.festivalTheme || 'none',
          title: nextSettings.festivalTitle || '',
          coupon: nextSettings.festivalCoupon || '',
          discountPercent: Number(nextSettings.festivalDiscountPercent) || 0,
          customFestivals: Array.isArray(nextSettings.customFestivals)
            ? nextSettings.customFestivals
            : [],
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const refreshStoreSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/settings');
      if (data?.settings) {
        applyStoreSettings(data.settings);
      }
    } catch {
      // fallback to defaults
    }
  }, [applyStoreSettings]);

  // Fetch live delivery & festival settings once across the entire app
  useEffect(() => {
    refreshStoreSettings();
  }, [refreshStoreSettings]);

  // Switch cart & today's budget whenever logged-in user changes (auto-expires yesterday's budget!)
  useEffect(() => {
    localStorage.removeItem('cartora_cart');
    try {
      const raw = localStorage.getItem(cartKey);
      setItems(raw ? JSON.parse(raw) : []);
    } catch {
      setItems([]);
    }
    setBudgetState(readTodayBudget(budgetKey));
  }, [cartKey, budgetKey]);

  const setBudget = useCallback(
    (amount) => {
      const next = Number(amount) > 0 ? Math.round(Number(amount)) : 0;
      setBudgetState(next);
      try {
        if (next > 0) {
          localStorage.setItem(
            budgetKey,
            JSON.stringify({ amount: next, date: getTodayKey() })
          );
        } else {
          localStorage.removeItem(budgetKey);
        }
      } catch {
        // ignore storage errors
      }
    },
    [budgetKey]
  );

  const openBudgetModal = useCallback(() => {
    const current = readTodayBudget(budgetKey);
    setBudgetState(current);
    setBudgetDraft(current > 0 ? String(current) : '');
    setBudgetModalOpen(true);
  }, [budgetKey]);

  useEffect(() => {
    localStorage.setItem(cartKey, JSON.stringify(items));
  }, [cartKey, items]);

  const addToCart = useCallback((product, quantity = 1, selectedSize = '') => {
    const currentItems = itemsRef.current;
    const currentSubtotal = currentItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const activeBudget = readTodayBudget(budgetKey);
    if (activeBudget !== budgetRef.current) setBudgetState(activeBudget);
    const qtyToAdd = Math.max(1, quantity);
    const addedCost = Number(product.price || 0) * qtyToAdd;

    const maxStock = Number(product.stock ?? 0);
    const existingItem = currentItems.find(
      (i) => i._id === product._id && (i.selectedSize || '') === (selectedSize || '')
    );
    if (maxStock <= 0 || (existingItem && existingItem.quantity + qtyToAdd > maxStock)) {
      return false;
    }

    if (activeBudget > 0 && currentSubtotal + addedCost > activeBudget) {
      setBudgetAlert({
        budget: activeBudget,
        currentSubtotal,
        itemName: product.name,
        itemCost: addedCost,
        projectedTotal: currentSubtotal + addedCost,
      });
      return false;
    }

    setItems((prev) => {
      const existing = prev.find(
        (i) => i._id === product._id && (i.selectedSize || '') === (selectedSize || '')
      );
      if (existing) {
        const nextQty = Math.min(product.stock || 99, existing.quantity + qtyToAdd);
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
          quantity: Math.min(product.stock || 99, qtyToAdd),
        },
      ];
    });
    return true;
  }, []);

  const updateQuantity = useCallback((productId, quantity, selectedSize = undefined) => {
    const matches = (i) =>
      i._id === productId &&
      (selectedSize === undefined || (i.selectedSize || '') === (selectedSize || ''));
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => !matches(i)));
      return true;
    }

    const currentItems = itemsRef.current;
    const target = currentItems.find(matches);
    const activeBudget = readTodayBudget(budgetKey);
    if (activeBudget !== budgetRef.current) setBudgetState(activeBudget);
    if (target && quantity > target.quantity && activeBudget > 0) {
      const currentSubtotal = currentItems.reduce((s, i) => s + i.price * i.quantity, 0);
      const delta = (Math.min(target.stock || 99, quantity) - target.quantity) * target.price;
      if (currentSubtotal + delta > activeBudget) {
        setBudgetAlert({
          budget: activeBudget,
          currentSubtotal,
          itemName: target.name,
          itemCost: delta,
          projectedTotal: currentSubtotal + delta,
        });
        return false;
      }
    }

    setItems((prev) =>
      prev.map((i) =>
        matches(i)
          ? { ...i, quantity: Math.min(i.stock || 99, quantity) }
          : i
      )
    );
    return true;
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
        updateStoreSettings: applyStoreSettings,
        refreshStoreSettings,
        totalAmount,
        budget,
        setBudget,
        openBudgetModal,
        drawerOpen,
        setDrawerOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}

      {/* Center-of-screen Budget Limit Reached Popup Modal */}
      {budgetAlert && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setBudgetAlert(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden border border-rose-200"
          >
            <div className="px-6 py-4 bg-rose-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5" />
                <h3 className="text-base font-extrabold">Budget Limit Reached!</h3>
              </div>
              <button
                type="button"
                onClick={() => setBudgetAlert(null)}
                className="p-1 rounded-full hover:bg-white/20"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-[#1F2937]">
                This item was <strong>not added</strong> because it exceeds your set budget of{' '}
                <span className="text-rose-600 font-extrabold">{formatPrice(budgetAlert.budget)}</span>.
              </p>
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-[#1F2937] space-y-1">
                <p>
                  Current Cart: <strong>{formatPrice(budgetAlert.currentSubtotal)}</strong>
                </p>
                <p>
                  {budgetAlert.itemName}: <strong>+{formatPrice(budgetAlert.itemCost)}</strong>
                </p>
                <p className="text-rose-700 font-bold pt-1 border-t border-rose-200">
                  Would be: {formatPrice(budgetAlert.projectedTotal)} (Over by{' '}
                  {formatPrice(budgetAlert.projectedTotal - budgetAlert.budget)})
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setBudgetAlert(null)}
                  className="py-2.5 rounded-full border border-gray-300 text-xs font-bold text-[#1F2937] hover:bg-gray-100"
                >
                  OK
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBudgetAlert(null);
                    openBudgetModal();
                  }}
                  className="py-2.5 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] text-[#131921] text-xs font-extrabold"
                >
                  Change Budget
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Center-of-screen Today's Budget Coach Modal (auto-resets on a new day) */}
      {budgetModalOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setBudgetModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#ffd814] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-[#1F2937]" />
                <div>
                  <h3 className="text-base font-extrabold text-[#1F2937]">Today&apos;s Budget Coach</h3>
                  <p className="text-[11px] font-semibold text-[#1F2937]/80">
                    Active for {getTodayKey()} · resets tomorrow
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(false)}
                className="p-1 rounded-full hover:bg-black/10 text-[#1F2937]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setBudget(budgetDraft);
                setBudgetModalOpen(false);
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#565959] mb-1.5">
                  Max Spending Today (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 2500"
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-[#faf9f6] border border-gray-300 rounded-xl font-bold focus:outline-none focus:border-[#131921]"
                />
                <p className="text-[11px] text-[#66635c] mt-1.5">
                  If an item goes over today&apos;s budget, we&apos;ll block it and alert you right in the middle of your screen.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(false)}
                  className="px-4 py-2.5 rounded-full border border-gray-300 text-xs font-bold text-[#1F2937] hover:bg-gray-100"
                >
                  Cancel
                </button>
                {budget > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm("Remove today's budget limit?")) return;
                      setBudget(0);
                      setBudgetDraft('');
                      setBudgetModalOpen(false);
                    }}
                    className="px-3.5 py-2.5 rounded-full border border-rose-300 text-xs font-bold text-rose-600 hover:bg-rose-50"
                  >
                    Clear Budget
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
                >
                  Save Today&apos;s Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
