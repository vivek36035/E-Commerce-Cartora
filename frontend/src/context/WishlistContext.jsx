import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const storageKey = user?._id ? `cartora_wishlist_${user._id}` : 'cartora_wishlist_guest';

  const [wishlist, setWishlist] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setWishlist(raw ? JSON.parse(raw) : []);
    } catch {
      setWishlist([]);
    }
  }, [storageKey]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(wishlist));
  }, [storageKey, wishlist]);

  const isWishlisted = useCallback(
    (productId) => wishlist.some((item) => item._id === productId),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    (product) => {
      if (!isAuthenticated) {
        showToast('Please login first to save favourites', 'error');
        return false;
      }
      setWishlist((prev) => {
        const exists = prev.some((item) => item._id === product._id);
        if (exists) {
          showToast(`Removed "${product.name}" from Favourites`);
          return prev.filter((item) => item._id !== product._id);
        }
        showToast(`Added "${product.name}" to Favourites`);
        return [
          {
            _id: product._id,
            name: product.name,
            price: product.price,
            compareAtPrice: product.compareAtPrice,
            image: product.image,
            category: product.category,
            stock: product.stock,
          },
          ...prev,
        ];
      });
      return true;
    },
    [isAuthenticated, showToast]
  );

  const removeFromWishlist = useCallback(
    (productId) => {
      setWishlist((prev) => prev.filter((item) => item._id !== productId));
      showToast('Removed from Favourites');
    },
    [showToast]
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistCount: wishlist.length,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
};
