import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, CreditCard, Smartphone, Banknote, ShieldCheck, MapPin, Printer, X } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatPrice, getFallbackImage, resolveImageUrl } from '../utils/format';

const CheckoutPage = () => {
  const { user } = useAuth();
  const { items, subtotal, shippingFee, totalAmount, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [shipping, setShipping] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    postalCode: user?.address?.postalCode || '',
    country: user?.address?.country || 'India',
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedUpi, setSelectedUpi] = useState('');
  const [verifyingUpi, setVerifyingUpi] = useState(false);
  const [upiVerifiedName, setUpiVerifiedName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const payableTotal = Math.max(0, totalAmount - discountAmount);

  const storagePrefix = `cartora_${user?._id || 'guest'}`;
  const savedAddresses = (() => {
    try {
      const raw = localStorage.getItem(`${storagePrefix}_addresses`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  })();
  const savedUpis = (() => {
    try {
      const raw = localStorage.getItem(`${storagePrefix}_upis`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  })();

  const handleSelectSavedAddress = (addr) => {
    setShipping((prev) => ({
      ...prev,
      street: addr.street || '',
      city: addr.city || '',
      state: addr.state || '',
      postalCode: addr.postalCode || '',
    }));
    showToast(`Selected "${addr.label}" address`);
  };

  const handleVerifyUpi = async () => {
    const vpa = selectedUpi.trim();
    if (!vpa.includes('@')) {
      showToast('Enter a valid UPI ID (e.g. name@okaxis)', 'error');
      return;
    }
    setVerifyingUpi(true);
    setUpiVerifiedName('');
    try {
      const { data } = await api.post('/payments/verify-upi', { vpa });
      setUpiVerifiedName(data.customerName || 'Verified Account');
      showToast(`Verified: ${data.customerName || vpa}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setVerifyingUpi(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div id="printable-bill" className="bg-white border border-[#e7e4dc] rounded-3xl p-8 sm:p-10 text-center shadow-sm">
          <div className="h-16 w-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          </div>
          <h1 className="text-3xl font-serif text-[#111111] mb-2">Order Confirmed!</h1>
          <p className="text-sm text-[#66635c] mb-4">
            Thank you for your purchase. Your order number is{' '}
            <span className="font-bold text-[#111111]">{confirmedOrder.orderNumber}</span>.
          </p>
          <div className="bg-[#faf9f6] border border-[#e7e4dc] rounded-2xl p-4 text-sm text-left space-y-1.5 mb-8">
            <div className="flex justify-between">
              <span className="text-[#66635c]">Total Amount</span>
              <span className="font-bold text-[#111111]">{formatPrice(confirmedOrder.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#66635c]">Payment Method</span>
              <span className="font-medium text-[#111111]">{confirmedOrder.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#66635c]">Status</span>
              <span className="font-semibold text-amber-700">{confirmedOrder.status}</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-[#131921] text-sm font-bold"
            >
              <Printer className="h-4 w-4" />
              Print Bill
            </button>
            <button
              type="button"
              onClick={() => navigate('/profile?tab=orders')}
              className="px-6 py-3 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#2a2a2a]"
            >
              View My Orders
            </button>
            <Link
              to="/shop"
              className="px-6 py-3 rounded-full border border-[#e7e4dc] text-sm font-semibold text-[#111111] hover:bg-[#faf9f6]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-serif text-[#111111] mb-2">Nothing to check out</h1>
        <p className="text-sm text-[#66635c] mb-6">Add items to your bag before placing an order.</p>
        <Link
          to="/shop"
          className="inline-flex px-6 py-3 rounded-full bg-[#111111] text-white text-sm font-semibold"
        >
          Browse Shop
        </Link>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone') {
      const digits = value.replace(/\D/g, '').slice(0, 10);
      setShipping((prev) => ({ ...prev, phone: digits }));
      return;
    }
    setShipping((prev) => ({ ...prev, [name]: value }));
  };

  const placeFinalOrder = async (extra = {}) => {
    const payload = {
      items: items.map((i) => ({
        productId: i._id,
        quantity: i.quantity,
        size: i.selectedSize || 'Free Size',
      })),
      shippingAddress: shipping,
      paymentMethod,
      couponCode: appliedCoupon?.code || '',
      ...extra,
    };
    const { data } = await api.post('/orders', payload);
    setConfirmedOrder(data.order);
    clearCart();
    showToast('Order placed successfully!');
  };

  const openRazorpayCheckout = async () => {
    if (!window.Razorpay) {
      throw new Error('Razorpay SDK failed to load. Please refresh the page and try again.');
    }

    const { data } = await api.post('/payments/create-order', {
      amount: payableTotal,
      items: items.map((i) => ({
        productId: i._id,
        quantity: i.quantity,
      })),
      couponCode: appliedCoupon?.code || '',
    });

    await new Promise((resolve, reject) => {
      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.order.amount,
        currency: data.order.currency,
        name: 'Cartora',
        description: 'Order Payment',
        order_id: data.order.id,
        prefill: {
          name: shipping.fullName,
          email: user?.email || '',
          contact: String(shipping.phone || '').replace(/[^\d+]/g, ''),
          method: 'upi',
          vpa: selectedUpi || undefined,
        },
        config: {
          display: {
            blocks: {
              upi: {
                name: 'Pay via UPI / QR / GPay / PhonePe / Paytm',
                instruments: [{ method: 'upi' }],
              },
            },
            sequence: ['block.upi'],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        theme: { color: '#232f3e' },
        handler: async (response) => {
          try {
            await api.post('/payments/verify-payment', response);
            await placeFinalOrder({
              paymentMethod: 'UPI',
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            resolve();
          } catch (err) {
            reject(err);
          }
        },
        modal: {
          ondismiss: () => reject(new Error('Payment cancelled. Order was not placed.')),
        },
      });
      rzp.on('payment.failed', (resp) => {
        reject(new Error(resp?.error?.description || 'Razorpay payment failed'));
      });
      rzp.open();
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = String(shipping.phone || '').replace(/\D/g, '');
    if (!/^\d{10}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setShowPaymentModal(true);
  };

  const handleChoosePayment = async (methodId) => {
    setPaymentMethod(methodId);
    setError('');
    setSubmitting(true);
    try {
      if (methodId === 'UPI') {
        setShowPaymentModal(false);
        await openRazorpayCheckout();
      } else {
        await placeFinalOrder({ paymentMethod: methodId });
        setShowPaymentModal(false);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-4xl font-serif text-[#111111] mb-8">Checkout</h1>

      {error && (
        <div className="mb-6 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Shipping Address */}
          <div className="bg-white border border-[#e7e4dc] rounded-3xl p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-bold text-[#111111]">Shipping Information</h2>

            {savedAddresses.length > 0 && (
              <div className="space-y-2 pb-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#66635c] flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#c45500]" />
                  Use a Saved Address
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => handleSelectSavedAddress(addr)}
                      className="text-left p-3 rounded-xl border border-gray-500 bg-amber-50/50 hover:bg-amber-50 transition-colors"
                    >
                      <span className="inline-block px-2 py-0.5 rounded bg-[#232f3e] text-[#febd69] text-[10px] font-bold mb-1">
                        {addr.label}
                      </span>
                      <p className="text-xs font-semibold text-[#0f1111] truncate">
                        {addr.street}
                      </p>
                      <p className="text-[11px] text-[#565959] truncate">
                        {[addr.city, addr.state, addr.postalCode].filter(Boolean).join(', ')}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="fullName"
                  required
                  value={shipping.fullName}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                  Phone Number (10 digits) *
                </label>
                <input
                  type="tel"
                  name="phone"
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  title="Please enter a valid 10-digit mobile number"
                  placeholder="10-digit mobile number"
                  required
                  value={shipping.phone}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                Street Address *
              </label>
              <input
                type="text"
                name="street"
                required
                value={shipping.street}
                onChange={handleChange}
                placeholder="House / Flat No., Building, Street"
                className="w-full px-4 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                  City *
                </label>
                <input
                  type="text"
                  name="city"
                  required
                  value={shipping.city}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                  State *
                </label>
                <input
                  type="text"
                  name="state"
                  required
                  value={shipping.state}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                  PIN Code *
                </label>
                <input
                  type="text"
                  name="postalCode"
                  required
                  value={shipping.postalCode}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5 bg-white border border-[#e7e4dc] rounded-3xl p-6 sm:p-8 sticky top-28 space-y-4">
          <h2 className="text-lg font-bold text-[#111111]">Order Summary</h2>
          <div className="divide-y divide-[#f0ede6] max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item._id} className="flex items-center gap-3 py-3">
                <img
                  src={resolveImageUrl(item.image)}
                  alt={item.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = getFallbackImage(item.category);
                  }}
                  className="h-14 w-14 rounded-xl object-cover bg-[#f2f0ea] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#111111] truncate">{item.name}</p>
                  <p className="text-xs text-[#66635c]">
                    Qty {item.quantity} · Variant:{' '}
                    <span className="font-semibold text-[#111111]">
                      {item.selectedSize || 'Standard'}
                    </span>
                  </p>
                </div>
                <p className="text-sm font-bold text-[#111111]">
                  {formatPrice(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          {/* Apply Coupon Code */}
          <div className="border-t border-[#e7e4dc] pt-4 space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#565959]">
              Coupon Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g. SAVE20)"
                className="flex-1 px-3 py-2 text-xs bg-[#faf9f6] border border-[#e7e4dc] rounded-lg uppercase font-semibold focus:outline-none focus:border-[#111111]"
              />
              <button
                type="button"
                disabled={applyingCoupon}
                onClick={async () => {
                  if (!couponInput.trim()) return;
                  setApplyingCoupon(true);
                  try {
                    const { data } = await api.post('/settings/coupons/apply', {
                      code: couponInput.trim(),
                      subtotal,
                    });
                    setAppliedCoupon(data.coupon);
                    setDiscountAmount(data.discountAmount);
                    showToast(`Coupon "${data.coupon.code}" applied! You saved ${formatPrice(data.discountAmount)}`);
                  } catch (err) {
                    setAppliedCoupon(null);
                    setDiscountAmount(0);
                    showToast(err.message, 'error');
                  } finally {
                    setApplyingCoupon(false);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#232f3e] hover:bg-[#131921] text-[#febd69] text-xs font-bold disabled:opacity-60"
              >
                {applyingCoupon ? '...' : 'Apply'}
              </button>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                <span>
                  {appliedCoupon.code} applied (-{formatPrice(discountAmount)})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setDiscountAmount(0);
                    setCouponInput('');
                  }}
                  className="text-rose-600 hover:underline font-bold"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="border-t border-[#e7e4dc] pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[#66635c]">
              <span>Subtotal</span>
              <span className="font-medium text-[#111111]">{formatPrice(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Coupon Discount</span>
                <span>-{formatPrice(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#66635c]">
              <span>Shipping</span>
              <span className="font-medium text-[#111111]">
                {shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-bold text-[#111111] pt-2 border-t border-[#e7e4dc]">
              <span>Total</span>
              <span>{formatPrice(payableTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#b45309] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Placing Order...' : `Place Order · ${formatPrice(payableTotal)}`}
          </button>
        </div>
      </form>

      {/* Payment Method Modal — appears after clicking Place Order */}
      {showPaymentModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => !submitting && setShowPaymentModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#ffd814] flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-[#1F2937]">Choose Payment Method</h2>
                <p className="text-xs font-semibold text-[#1F2937]/80">
                  Payable Total: {formatPrice(payableTotal)}
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowPaymentModal(false)}
                className="p-1.5 rounded-full hover:bg-black/10 text-[#1F2937]"
                aria-label="Close payment modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-3">
              {[
                {
                  id: 'COD',
                  label: 'Cash on Delivery',
                  desc: 'Pay with cash when your order arrives',
                  icon: Banknote,
                },
                {
                  id: 'UPI',
                  label: 'Online Payment (UPI / Cards / NetBanking)',
                  desc: 'Opens Razorpay Checkout securely',
                  icon: Smartphone,
                },
                {
                  id: 'Card',
                  label: 'Credit / Debit Card',
                  desc: 'Pay using your saved or bank card',
                  icon: CreditCard,
                },
              ].map((method) => (
                <button
                  key={method.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleChoosePayment(method.id)}
                  className="w-full flex items-center gap-3.5 p-4 rounded-2xl border border-gray-300 bg-[#faf9f6] hover:bg-amber-50 hover:border-[#111111] text-left transition-colors disabled:opacity-60"
                >
                  <div className="h-10 w-10 rounded-xl bg-[#131921] text-[#ffd814] flex items-center justify-center shrink-0">
                    <method.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#111111]">{method.label}</p>
                    <p className="text-xs text-[#66635c]">{method.desc}</p>
                  </div>
                </button>
              ))}

              <p className="pt-2 text-[11px] text-[#66635c] flex items-center justify-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Order totals are verified server-side against live inventory prices.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CheckoutPage;
