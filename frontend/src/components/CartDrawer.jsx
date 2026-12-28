import { Link } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice, getFallbackImage, resolveImageUrl } from '../utils/format';

const CartDrawer = () => {
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeFromCart,
    subtotal,
    shippingFee,
    totalAmount,
    freeShippingThreshold = 1999,
  } = useCart();

  const remainingForFreeShip = Math.max(0, freeShippingThreshold - subtotal);

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45"
        onClick={() => setDrawerOpen(false)}
      />

      {/* Drawer */}
      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        <div className="px-6 py-4 bg-[#ffd814] text-[#131921] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#131921]" />
            <h2 className="text-base font-extrabold text-[#131921]">Your Bag</h2>
            <span className="text-xs text-[#131921]/80 font-semibold">({items.length} items)</span>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-2 rounded-full hover:bg-black/10 text-[#131921] transition-colors"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="h-14 w-14 rounded-full bg-[#f2f0ea] flex items-center justify-center mb-4">
                <ShoppingBag className="h-6 w-6 text-[#66635c]" />
              </div>
              <p className="text-base font-semibold text-[#111111] mb-1">Your bag is empty</p>
              <p className="text-sm text-[#66635c] mb-6">
                Explore our curated collection to add your first item.
              </p>
              <Link
                to="/shop"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#2a2a2a] transition-colors"
              >
                Browse Shop
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div key={`${item._id}-${item.selectedSize || ''}`} className="flex gap-3.5 pb-4 border-b border-[#f0ede6] last:border-0">
                <img
                  src={resolveImageUrl(item.image)}
                  alt={item.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = getFallbackImage(item.category);
                  }}
                  className="h-20 w-20 rounded-xl object-cover bg-[#f2f0ea] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/products/${item._id}`}
                      onClick={() => setDrawerOpen(false)}
                      className="text-sm font-semibold text-[#111111] hover:text-[#b45309] line-clamp-2"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item._id, item.selectedSize)}
                      className="text-[#8e8a80] hover:text-rose-600 p-1"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#66635c] mt-0.5">
                    {formatPrice(item.price)} each · Variant:{' '}
                    <span className="font-semibold text-[#131921]">
                      {item.selectedSize || 'Standard'}
                    </span>
                  </p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#e7e4dc] rounded-full bg-[#faf9f6]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item._id, item.quantity - 1, item.selectedSize)}
                        className="h-7 w-7 flex items-center justify-center hover:bg-black/5 rounded-l-full"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item._id, item.quantity + 1, item.selectedSize)}
                        className="h-7 w-7 flex items-center justify-center hover:bg-black/5 rounded-r-full"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-[#111111]">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-gray-500 px-6 py-4 bg-amber-50 space-y-3">
            {/* Free Delivery Progress Bar */}
            {freeShippingThreshold > 0 && (
              <div className="rounded-xl bg-white border border-amber-200 px-3 py-2 text-[11px]">
                {remainingForFreeShip > 0 ? (
                  <p className="text-[#1F2937] font-semibold">
                    Add <span className="text-emerald-700 font-extrabold">{formatPrice(remainingForFreeShip)}</span> more for <strong>FREE Delivery</strong>
                  </p>
                ) : (
                  <p className="text-emerald-700 font-bold">
                    ✓ You unlocked FREE Delivery!
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-between text-sm text-[#565959]">
              <span>Subtotal</span>
              <span className="font-medium text-[#111111]">{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm text-[#565959]">
              <span>Shipping</span>
              <span className="font-medium text-[#111111]">
                {shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#111111] pt-2 border-t border-amber-200">
              <span>Total</span>
              <span>{formatPrice(totalAmount)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <Link
                to="/cart"
                onClick={() => setDrawerOpen(false)}
                className="text-center py-2.5 rounded-full border border-[#111111] text-sm font-semibold text-[#111111] hover:bg-black/5 transition-colors"
              >
                View Bag
              </Link>
              <Link
                to="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="text-center py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#2a2a2a] transition-colors"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};

export default CartDrawer;
