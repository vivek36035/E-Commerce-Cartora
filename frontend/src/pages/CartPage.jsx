import { Link } from 'react-router-dom';
import {
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  ArrowRight,
  ArrowLeft,
  Truck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice, getFallbackImage, resolveImageUrl } from '../utils/format';

const CartPage = () => {
  const {
    items,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    shippingFee,
    freeShippingThreshold = 1999,
    totalAmount,
  } = useCart();

  const progress =
    freeShippingThreshold <= 0
      ? 100
      : Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const remaining = Math.max(0, freeShippingThreshold - subtotal);

  if (items.length === 0) {
    return (
      <div className="min-h-[75vh] bg-amber-50/40 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-[#ddd] p-10 text-center shadow-lg">
          <div className="h-20 w-20 rounded-full bg-gradient-to-br from-[#febd69] to-[#f08804] text-[#131921] flex items-center justify-center mx-auto mb-5 shadow-md">
            <ShoppingCart className="h-9 w-9" />
          </div>
          <h1 className="text-3xl font-extrabold text-[#131921] mb-2">
            Your Cartora Cart is empty
          </h1>
          <p className="text-sm text-[#565959] mb-7">
            Discover trending electronics, audio, fashion, and home essentials waiting for you.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] text-[#131921] text-sm font-bold shadow-md transition-all"
          >
            <Sparkles className="h-4 w-4" />
            Explore Deals
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[82vh] bg-amber-50/40 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Cart Header Banner — matching Cartora navy/slate/gold */}
        <div className="rounded-lg bg-[#131921] text-white px-6 py-5 shadow-xs border-b-4 border-[#f08804] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
              <ShoppingCart className="h-6 w-6 text-[#febd69]" />
              Shopping Cart
            </h1>
            <p className="text-xs text-[#ccc] mt-1">
              {items.length} unique {items.length === 1 ? 'item' : 'items'} ready for checkout
            </p>
          </div>
          <button
            type="button"
            onClick={clearCart}
            className="self-start sm:self-auto px-4 py-1.5 rounded bg-[#232f3e] hover:bg-rose-700 text-white text-xs font-semibold border border-white/20 transition-colors"
          >
            Clear Cart
          </button>
        </div>

        {/* Free Delivery Progress Bar */}
        <div className="bg-amber-50/60 rounded-lg border border-gray-500 p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold mb-2">
            <Truck className="h-4 w-4 text-emerald-600 shrink-0" />
            {remaining === 0 ? (
              <span className="text-emerald-700">
                Awesome! Your order qualifies for <strong>FREE Express Delivery</strong>.
              </span>
            ) : (
              <span className="text-[#0f1111]">
                Add <strong className="text-[#c45500]">{formatPrice(remaining)}</strong> more for{' '}
                <strong className="text-emerald-700">FREE Express Delivery</strong>!
              </span>
            )}
          </div>
          <div className="w-full h-2.5 bg-[#eee] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#eab308] transition-all duration-500 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Items & Summary */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={`${item._id}-${item.selectedSize || ''}`}
                className="flex flex-col sm:flex-row gap-4 sm:items-center bg-white border border-[#ddd] rounded-2xl p-4 shadow-xs hover:shadow-md transition-shadow"
              >
                <Link to={`/products/${item._id}`} className="shrink-0">
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getFallbackImage(item.category);
                    }}
                    className="h-24 w-24 object-contain bg-[#f7f7f7] rounded-xl p-2"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold mb-1">
                    {item.category}
                  </span>
                  <span className="ml-1.5 inline-block px-2 py-0.5 rounded bg-[#232f3e] text-[#febd69] text-[10px] font-bold mb-1">
                    Variant: {item.selectedSize || 'Standard'}
                  </span>
                  <Link
                    to={`/products/${item._id}`}
                    className="block text-sm sm:text-base font-bold text-[#0f1111] hover:text-[#c45500] truncate"
                  >
                    {item.name}
                  </Link>
                  <p className="text-base font-extrabold text-[#131921] mt-1">
                    {formatPrice(item.price)}
                  </p>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <div className="inline-flex items-center rounded-full border border-[#ccc] bg-[#f7f7f7]">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity - 1, item.selectedSize)}
                      className="p-2 text-[#131921] hover:bg-[#e6e6e6] rounded-l-full"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-3 text-sm font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity + 1, item.selectedSize)}
                      className="p-2 text-[#131921] hover:bg-[#e6e6e6] rounded-r-full"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item._id, item.selectedSize)}
                    className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#007185] hover:text-[#c45500] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Continue Shopping
            </Link>
          </div>

          {/* Order Summary — matching true dark yellow Cartora theme */}
          <div className="lg:col-span-4 bg-amber-50/50 rounded-lg border border-gray-500 shadow-xs overflow-hidden sticky top-28">
            <div className="bg-[#eab308] text-[#131921] px-5 py-3">
              <h2 className="text-base font-extrabold">Order Summary</h2>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#565959]">Subtotal</span>
                <span className="font-bold text-[#0f1111]">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#565959]">Delivery</span>
                <span className={`font-bold ${shippingFee === 0 ? 'text-emerald-700' : 'text-[#0f1111]'}`}>
                  {shippingFee === 0 ? 'FREE' : formatPrice(shippingFee)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#eee] flex justify-between text-base">
                <span className="font-extrabold text-[#131921]">Order Total</span>
                <span className="font-extrabold text-[#c45500]">{formatPrice(totalAmount)}</span>
              </div>

              <Link
                to="/checkout"
                className="mt-2 w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-[#131921] text-sm font-bold shadow-md transition-all"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>

              <p className="text-[11px] text-[#565959] flex items-center justify-center gap-1 pt-2">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                100% Secure &amp; Encrypted Checkout
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
