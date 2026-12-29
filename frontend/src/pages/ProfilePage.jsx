import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  User,
  Package,
  MapPin,
  Landmark,
  Smartphone,
  Crown,
  Save,
  Shield,
  Plus,
  Trash2,
  Navigation,
  CheckCircle2,
  Sparkles,
  RotateCcw,
  Printer,
  X,
  Heart,
  ShoppingCart,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import ProductCard from '../components/ProductCard';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  formatDate,
  formatPrice,
  getFallbackImage,
  getInitials,
  ORDER_STATUS_STYLES,
  resolveImageUrl,
} from '../utils/format';

const RETURN_REASONS = [
  'Damaged or defective product',
  'Wrong item delivered',
  'Size or fit issue',
  'Quality not as expected',
  'Missing parts or accessories',
  'Changed my mind',
];

const RETURN_STATUS_STYLES = {
  Pending: 'bg-amber-100 text-amber-900 border-amber-300',
  Approved: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  Rejected: 'bg-rose-100 text-rose-800 border-rose-300',
};

const TABS = [
  { id: 'profile', label: 'Edit Profile', icon: User },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'returns', label: 'Returns', icon: RotateCcw },
  { id: 'favourites', label: 'Favourites', icon: Heart },
  { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
  { id: 'bank', label: 'Bank Details', icon: Landmark },
  { id: 'upi', label: 'UPI IDs', icon: Smartphone },
  { id: 'subscriptions', label: 'Subscriptions', icon: Crown },
];

const readLocal = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const ProfilePage = () => {
  const { user, updateProfile, isAdmin } = useAuth();
  const { addToCart, setDrawerOpen } = useCart();
  const { wishlist, removeFromWishlist } = useWishlist();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') || 'profile';
  const activeTab = TABS.some((t) => t.id === tabParam) ? tabParam : 'profile';

  const setTab = (id) => setSearchParams({ tab: id });

  // Edit Profile
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    postalCode: user?.address?.postalCode || '',
    country: user?.address?.country || 'India',
  });
  const [saving, setSaving] = useState(false);

  // Orders
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [reviewStatusByProduct, setReviewStatusByProduct] = useState({});
  const [returnModalOrder, setReturnModalOrder] = useState(null);
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [returnComment, setReturnComment] = useState('');
  const [returnBusy, setReturnBusy] = useState(false);

  // Saved Addresses
  const storagePrefix = `cartora_${user?._id || 'guest'}`;
  const [addresses, setAddresses] = useState(() =>
    readLocal(`${storagePrefix}_addresses`, [])
  );
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    street: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const [customAddrLabel, setCustomAddrLabel] = useState('');
  const [locating, setLocating] = useState(false);

  // Bank Details
  const [banks, setBanks] = useState(() =>
    readLocal(`${storagePrefix}_banks`, [])
  );
  const [bankForm, setBankForm] = useState({
    holderName: user?.name || '',
    bankName: '',
    accountNumber: '',
    ifsc: '',
  });

  // UPI IDs
  const [upis, setUpis] = useState(() =>
    readLocal(`${storagePrefix}_upis`, [])
  );
  const [upiInput, setUpiInput] = useState('');

  // Subscriptions
  const [subs, setSubs] = useState(() =>
    readLocal(`${storagePrefix}_subs`, {
      prime: true,
      dealAlerts: true,
      orderSms: true,
      newsletter: false,
    })
  );

  useEffect(() => {
    localStorage.setItem(`${storagePrefix}_addresses`, JSON.stringify(addresses));
  }, [addresses, storagePrefix]);

  useEffect(() => {
    localStorage.setItem(`${storagePrefix}_banks`, JSON.stringify(banks));
  }, [banks, storagePrefix]);

  useEffect(() => {
    localStorage.setItem(`${storagePrefix}_upis`, JSON.stringify(upis));
  }, [upis, storagePrefix]);

  useEffect(() => {
    localStorage.setItem(`${storagePrefix}_subs`, JSON.stringify(subs));
  }, [subs, storagePrefix]);

  useEffect(() => {
    if (activeTab === 'orders' || activeTab === 'returns') {
      const fetchOrders = async () => {
        setOrdersLoading(true);
        try {
          const { data } = await api.get('/orders/mine');
          const fetchedOrders = data.orders || [];
          setOrders(fetchedOrders);

          // Check review eligibility for each unique product in Delivered orders
          const deliveredIds = [
            ...new Set(
              fetchedOrders
                .filter((o) => o.status === 'Delivered')
                .flatMap((o) => (o.items || []).map((it) => it.product?._id || it.product))
                .filter(Boolean)
                .map(String)
            ),
          ];
          if (deliveredIds.length > 0) {
            const entries = await Promise.all(
              deliveredIds.map(async (pid) => {
                try {
                  const res = await api.get(`/products/${pid}/can-review`);
                  return [pid, res.data];
                } catch {
                  return [pid, { canReview: true, hasReviewed: false }];
                }
              })
            );
            setReviewStatusByProduct(Object.fromEntries(entries));
          }
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          setOrdersLoading(false);
        }
      };
      fetchOrders();
    }
  }, [activeTab, showToast]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        name: form.name,
        phone: form.phone,
        address: {
          street: form.street,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
          country: form.country,
        },
      });
      showToast('Profile updated successfully!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();
          const a = data.address || {};
          const next = {
            street: [a.road, a.suburb, a.neighbourhood].filter(Boolean).join(', ') || `Lat ${latitude.toFixed(4)}, Lng ${longitude.toFixed(4)}`,
            city: a.city || a.town || a.village || '',
            state: a.state || '',
            postalCode: a.postcode || '',
          };
          setAddrForm((prev) => ({ ...prev, ...next }));
          showToast('Current location detected!');
        } catch {
          setAddrForm((prev) => ({
            ...prev,
            street: `Lat ${latitude.toFixed(4)}, Lng ${longitude.toFixed(4)}`,
          }));
          showToast('Coordinates captured!');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        showToast('Location permission denied. Please enter address manually.', 'error');
      },
      { timeout: 10000 }
    );
  };

  const handleAddAddress = (e) => {
    e.preventDefault();
    if (!addrForm.street.trim() || !addrForm.city.trim()) {
      showToast('Street and city are required.', 'error');
      return;
    }
    const finalLabel =
      addrForm.label === 'Other' ? customAddrLabel.trim() : addrForm.label;
    if (!finalLabel) {
      showToast('Please enter a custom address label.', 'error');
      return;
    }
    setAddresses((prev) => [{ id: Date.now(), ...addrForm, label: finalLabel }, ...prev]);
    setAddrForm({ label: 'Home', street: '', city: '', state: '', postalCode: '' });
    setCustomAddrLabel('');
    showToast('Address saved!');
  };

  const handleClearAddress = () => {
    setAddrForm({ label: 'Home', street: '', city: '', state: '', postalCode: '' });
    setCustomAddrLabel('');
  };

  const handleAddBank = (e) => {
    e.preventDefault();
    if (!bankForm.bankName.trim() || !bankForm.accountNumber.trim() || !bankForm.ifsc.trim()) {
      showToast('Please complete all bank details.', 'error');
      return;
    }
    const cleanAcc = bankForm.accountNumber.replace(/\s+/g, '');
    const masked = `•••• •••• ${cleanAcc.slice(-4)}`;
    setBanks((prev) => [
      {
        id: Date.now(),
        holderName: bankForm.holderName.trim() || user?.name || 'Account Holder',
        bankName: bankForm.bankName.trim(),
        maskedAccount: masked,
        ifsc: bankForm.ifsc.trim().toUpperCase(),
      },
      ...prev,
    ]);
    setBankForm({ holderName: user?.name || '', bankName: '', accountNumber: '', ifsc: '' });
    showToast('Bank account added!');
  };

  const handleAddUpi = async (e) => {
    e.preventDefault();
    const val = upiInput.trim();
    if (!val.includes('@')) {
      showToast('Enter a valid UPI ID (e.g. name@okaxis).', 'error');
      return;
    }
    if (upis.some((u) => u.value.toLowerCase() === val.toLowerCase())) {
      showToast('This UPI ID is already saved.', 'error');
      return;
    }
    try {
      const { data } = await api.post('/payments/verify-upi', { vpa: val });
      setUpis((prev) => [
        { id: Date.now(), value: data.vpa || val, holder: data.customerName },
        ...prev,
      ]);
      setUpiInput('');
      showToast(`Verified: ${data.customerName}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const activeMeta = TABS.find((t) => t.id === activeTab) || TABS[0];

  return (
    <div className="min-h-[82vh] bg-gradient-to-b from-[#e0f2fe] via-[#d2eefc] to-[#e0f2fe] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Banner — matching Cartora navbar navy/slate/gold */}
        <div className="rounded-lg bg-[#131921] text-white p-6 shadow-sm border-b-4 border-[#f08804]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-[#febd69] text-[#131921] flex items-center justify-center text-xl font-extrabold">
                {getInitials(user?.name)}
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                  {user?.name}
                </h1>
                <p className="text-xs text-[#ccc]">{user?.email}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#232f3e] text-[#febd69] text-[11px] font-semibold border border-[#febd69]/30">
                    <Crown className="h-3 w-3" />
                    {subs.prime ? 'Cartora Prime' : 'Standard Member'}
                  </span>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#ffd814] text-[#131921] text-[11px] font-bold"
                    >
                      <Shield className="h-3 w-3" />
                      Admin Console
                    </Link>
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="px-3 py-2 rounded bg-[#232f3e] border border-white/10">
                <p className="text-lg font-bold text-[#febd69]">{addresses.length}</p>
                <p className="text-[10px] uppercase tracking-wider text-[#ccc]">Addresses</p>
              </div>
              <div className="px-3 py-2 rounded bg-[#232f3e] border border-white/10">
                <p className="text-lg font-bold text-[#febd69]">{banks.length + upis.length}</p>
                <p className="text-[10px] uppercase tracking-wider text-[#ccc]">Payments</p>
              </div>
              <div className="px-3 py-2 rounded bg-[#232f3e] border border-white/10">
                <p className="text-lg font-bold text-[#febd69]">
                  {Object.values(subs).filter(Boolean).length}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-[#ccc]">Active Subs</p>
              </div>
            </div>
          </div>
        </div>

        {/* Layout: Sidebar + Active Section */}
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Clean Sidebar Navigation */}
          <aside className="lg:col-span-3 bg-white rounded-xl p-2.5 shadow-md">
            <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
              {TABS.map((t) => {
                const active = activeTab === t.id;
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#232f3e] text-white font-semibold'
                        : 'text-[#0f1111] hover:bg-[#f0f2f2]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#febd69]' : 'text-[#565959]'}`} />
                    {t.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Active Content Panel */}
          <section className="lg:col-span-9 bg-amber-50/50 rounded-xl shadow-md overflow-hidden">
            {/* Panel Header — Cartora yellow */}
            <div className="px-6 py-4 bg-[#ffd814] text-[#1F2937] flex items-center gap-2.5">
              <activeMeta.icon className="h-5 w-5 text-[#1F2937]" />
              <h2 className="text-lg font-extrabold">{activeMeta.label}</h2>
            </div>

            <div className="p-6">
              {/* 1. EDIT PROFILE */}
              {activeTab === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase text-[#565959] mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#ccc] rounded-xl focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-[#565959] mb-1">
                        Mobile Number
                      </label>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 text-sm border border-[#ccc] rounded-xl focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase text-[#565959] mb-1">
                        Primary Street Address
                      </label>
                      <input
                        type="text"
                        value={form.street}
                        onChange={(e) => setForm({ ...form, street: e.target.value })}
                        placeholder="House / Street / Area"
                        className="w-full px-3.5 py-2.5 text-sm border border-[#ccc] rounded-xl focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-[#565959] mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        placeholder="Mumbai"
                        className="w-full px-3.5 py-2.5 text-sm border border-[#ccc] rounded-xl focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase text-[#565959] mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#ccc] rounded-xl focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-[#565959] mb-1">
                        PIN Code
                      </label>
                      <input
                        type="text"
                        value={form.postalCode}
                        onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#ccc] rounded-xl focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-[#565959] mb-1">
                        Country
                      </label>
                      <input
                        type="text"
                        value={form.country}
                        onChange={(e) => setForm({ ...form, country: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#ccc] rounded-xl focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-white text-sm font-bold shadow-xs disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Profile Changes'}
                  </button>
                </form>
              )}

              {/* 2. RETURNS & ORDERS */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  {ordersLoading ? (
                    <LoadingSpinner label="Loading your orders..." />
                  ) : orders.length === 0 ? (
                    <div className="text-center py-12 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-200">
                      <Package className="h-12 w-12 text-amber-500 mx-auto mb-3" />
                      <h3 className="text-lg font-bold text-[#131921]">No orders yet</h3>
                      <p className="text-sm text-[#565959] mb-5">
                        Explore great deals and place your first order!
                      </p>
                      <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm"
                      >
                        <Sparkles className="h-4 w-4" />
                        Start Shopping
                      </Link>
                    </div>
                  ) : (
                    orders.map((order) => {
                      const statusCls = ORDER_STATUS_STYLES[order.status] || 'bg-gray-100 text-gray-800';
                      return (
                        <div
                          key={order._id}
                          onClick={() => setSelectedOrder(order)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === 'Enter' && setSelectedOrder(order)}
                          className="cursor-pointer rounded-2xl border border-black bg-gradient-to-br from-white to-amber-50/40 p-5 shadow-xs hover:shadow-md transition-all"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-100">
                            <div>
                              <p className="text-xs font-bold text-[#565959]">
                                Order #{order.orderNumber || order._id.slice(-8).toUpperCase()}
                              </p>
                              <p className="text-[11px] text-[#767676]">
                                Placed on {formatDate(order.createdAt)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusCls}`}>
                                {order.status}
                              </span>
                              <span className="text-base font-extrabold text-[#131921]">
                                {formatPrice(order.totalAmount)}
                              </span>
                            </div>
                          </div>
                          <div className="mt-3 space-y-2">
                            {(order.items || []).map((item, idx) => (
                              <div key={idx} className="flex items-center justify-between text-sm">
                                <span className="text-[#0f1111] font-medium">
                                  {item.name} × {item.quantity}
                                  <span className="ml-2 px-1.5 py-0.5 rounded bg-[#232f3e] text-[#febd69] text-[10px] font-bold">
                                    {item.size || 'Free Size'}
                                  </span>
                                </span>
                                <span className="text-[#565959] font-semibold">
                                  {formatPrice(item.price * item.quantity)}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="mt-4 pt-3 border-t border-amber-100 flex flex-wrap items-center justify-between gap-2">
                            {(() => {
                              const retStatus = order.returnRequest?.status || 'None';
                              const deliveredRef = order.deliveredAt || order.updatedAt || order.createdAt;
                              const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
                              const elapsedMs = deliveredRef
                                ? Date.now() - new Date(deliveredRef).getTime()
                                : 0;
                              const withinReturnWindow =
                                order.status === 'Delivered' && elapsedMs <= sevenDaysMs;
                              const daysLeft = withinReturnWindow
                                ? Math.max(0, Math.ceil((sevenDaysMs - elapsedMs) / (24 * 60 * 60 * 1000)))
                                : 0;
                              const canRequestReturn =
                                withinReturnWindow && retStatus === 'None';

                              return (
                                <>
                                  <span
                                    className={`text-xs font-semibold flex items-center gap-1 ${
                                      order.status === 'Delivered' && !withinReturnWindow && retStatus === 'None'
                                        ? 'text-[#767676]'
                                        : 'text-emerald-700'
                                    }`}
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    {retStatus !== 'None'
                                      ? `Return ${retStatus}`
                                      : order.status === 'Delivered'
                                      ? withinReturnWindow
                                        ? `Return eligible (${daysLeft} day${daysLeft === 1 ? '' : 's'} left)`
                                        : 'Return window closed (7 days passed)'
                                      : '7-day easy return after delivery'}
                                  </span>
                                  <div className="flex flex-wrap items-center gap-2">
                                    {canRequestReturn && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setReturnModalOrder(order);
                                          setReturnReason(RETURN_REASONS[0]);
                                          setReturnComment('');
                                        }}
                                        className="px-3.5 py-1.5 rounded-lg border border-amber-400 bg-amber-50 hover:bg-[#ffd814] text-[#131921] text-xs font-bold shadow-xs"
                                      >
                                        Return Order
                                      </button>
                                    )}
                                    {order.status === 'Delivered' &&
                                      (retStatus === 'Pending' || retStatus === 'Approved') && (
                                        <span
                                          className={`px-3 py-1 rounded-full text-[11px] font-bold border ${RETURN_STATUS_STYLES[retStatus]}`}
                                        >
                                          Return {retStatus}
                                        </span>
                                      )}
                                    {order.status === 'Delivered' && order.items?.[0] && (() => {
                                      const pid = String(
                                        order.items[0].product?._id ||
                                          order.items[0].product ||
                                          order.items[0]._id
                                      );
                                      const revStatus = reviewStatusByProduct[pid];
                                      const showEdit = revStatus?.hasReviewed && !revStatus?.canReview;
                                      return (
                                        <Link
                                          to={`/products/${pid}#reviews`}
                                          onClick={(e) => e.stopPropagation()}
                                          className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                                        >
                                          {showEdit ? 'Edit Review' : 'Write a Review'}
                                        </Link>
                                      );
                                    })()}
                                  </div>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })
                  )}

                  {!ordersLoading && orders.length > 0 && (
                    <div className="pt-2 flex justify-end">
                      <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-white text-sm font-bold shadow-xs"
                      >
                        <Sparkles className="h-4 w-4" />
                        Buy Again →
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* 2b. CUSTOMER RETURNS PANEL */}
              {activeTab === 'returns' && (
                <div className="space-y-4">
                  {ordersLoading ? (
                    <LoadingSpinner label="Loading your returns..." />
                  ) : orders.filter((o) => o.returnRequest?.status && o.returnRequest.status !== 'None').length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-2xl border border-gray-300">
                      <RotateCcw className="h-10 w-10 text-amber-500 mx-auto mb-3" />
                      <h3 className="text-base font-bold text-[#131921]">No return requests yet</h3>
                      <p className="text-xs text-[#565959] mt-1 mb-5">
                        Open any delivered order in the Orders tab and click &ldquo;Return Order&rdquo; to request a return.
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab('orders')}
                        className="inline-flex px-5 py-2 rounded-lg bg-[#232f3e] text-[#ffd814] text-xs font-bold"
                      >
                        Go to Orders
                      </button>
                    </div>
                  ) : (
                    orders
                      .filter((o) => o.returnRequest?.status && o.returnRequest.status !== 'None')
                      .map((order) => {
                        const req = order.returnRequest;
                        return (
                          <div
                            key={order._id}
                            className={`rounded-2xl border bg-white p-5 shadow-xs space-y-3 ${
                              req.status === 'Approved'
                                ? 'border-emerald-400'
                                : req.status === 'Rejected'
                                ? 'border-rose-300'
                                : 'border-amber-400'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-200">
                              <div>
                                <p className="text-sm font-extrabold text-[#131921]">
                                  Order #{order.orderNumber || order._id.slice(-8).toUpperCase()}
                                </p>
                                <p className="text-[11px] text-[#565959]">
                                  Requested on {formatDate(req.requestedAt)}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                                    RETURN_STATUS_STYLES[req.status] || RETURN_STATUS_STYLES.Pending
                                  }`}
                                >
                                  Return {req.status}
                                </span>
                                <span className="text-sm font-extrabold text-[#131921]">
                                  {formatPrice(order.totalAmount)}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2.5">
                              {(order.items || []).map((it, idx) => (
                                <div
                                  key={`${it.product}-${idx}`}
                                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#faf9f6] border border-gray-200"
                                >
                                  <img
                                    src={resolveImageUrl(it.image)}
                                    alt={it.name}
                                    onError={(e) => {
                                      e.currentTarget.onerror = null;
                                      e.currentTarget.src = getFallbackImage(it.name);
                                    }}
                                    className="h-10 w-10 rounded-lg object-cover bg-white"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-[#131921] truncate max-w-[180px]">
                                      {it.name}
                                    </p>
                                    <p className="text-[11px] text-[#565959]">
                                      Qty {it.quantity} · {it.size || 'Free Size'}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 text-xs space-y-1">
                              <p className="font-bold text-[#131921]">
                                Reason: <span className="text-[#c45500]">{req.reason}</span>
                              </p>
                              {req.comment && <p className="text-[#374151]">Note: “{req.comment}”</p>}
                              {req.status === 'Approved' && (
                                <p className="text-emerald-800 font-bold pt-1 border-t border-amber-200">
                                  Return Approved! {req.adminNote || 'Pickup & refund will be processed shortly.'}
                                </p>
                              )}
                              {req.status === 'Rejected' && (
                                <p className="text-rose-700 font-bold pt-1 border-t border-amber-200">
                                  Return Rejected. {req.adminNote || 'Contact support if you need help.'}
                                </p>
                              )}
                              {req.status === 'Pending' && (
                                <p className="text-amber-800 font-semibold pt-1 border-t border-amber-200">
                                  Waiting for Admin verification. We&apos;ll notify you once approved.
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              )}

              {/* 3. FAVOURITES / WISHLIST — full product cards matching main dashboard */}
              {activeTab === 'favourites' && (
                <div className="-m-6 p-6 bg-gradient-to-b from-[#e0f2fe] via-[#d2eefc] to-[#e0f2fe] min-h-[260px]">
                  {wishlist.length === 0 ? (
                    <div className="text-center py-12">
                      <Heart className="h-10 w-10 text-rose-500 mx-auto mb-3" />
                      <h3 className="text-base font-bold text-[#131921]">No favourites yet</h3>
                      <p className="text-xs text-[#374151] mt-1 mb-5">
                        Tap the heart icon on any product to save it here.
                      </p>
                      <Link
                        to="/shop"
                        className="inline-flex px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        Explore Products
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                      {wishlist.map((item) => (
                        <ProductCard key={item._id} product={item} />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 4. SAVED ADDRESSES + CURRENT LOCATION */}
              {activeTab === 'addresses' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddAddress}
                    className="rounded-lg bg-amber-50/70 border border-gray-500 p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#131921]">Add New Address</h3>
                      <button
                        type="button"
                        onClick={handleUseCurrentLocation}
                        disabled={locating}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#232f3e] hover:bg-[#131921] text-[#febd69] text-xs font-bold shadow-xs disabled:opacity-60"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        {locating ? 'Detecting...' : 'Use Current Location'}
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <select
                          value={addrForm.label}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAddrForm({ ...addrForm, label: val });
                            if (val !== 'Other') setCustomAddrLabel('');
                          }}
                          className="w-full px-3 py-2 text-sm bg-white border border-[#a6a6a6] rounded-md"
                        >
                          <option value="Home">Home</option>
                          <option value="Work">Work</option>
                          <option value="Other">Other</option>
                        </select>
                        {addrForm.label === 'Other' && (
                          <input
                            type="text"
                            required
                            value={customAddrLabel}
                            onChange={(e) => setCustomAddrLabel(e.target.value)}
                            placeholder="Enter custom label (e.g. Hostel, College)"
                            className="mt-2 w-full px-3 py-2 text-sm bg-white border border-gray-500 rounded-md focus:outline-none focus:border-[#131921]"
                          />
                        )}
                      </div>
                      <input
                        type="text"
                        value={addrForm.postalCode}
                        onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                        placeholder="PIN Code"
                        className="px-3 py-2 text-sm bg-white border border-[#a6a6a6] rounded-md self-start"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={addrForm.street}
                      onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                      placeholder="House / Flat / Street / Area *"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#a6a6a6] rounded-md"
                    />
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={addrForm.city}
                        onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                        placeholder="City *"
                        className="px-3 py-2 text-sm bg-white border border-[#a6a6a6] rounded-md"
                      />
                      <input
                        type="text"
                        value={addrForm.state}
                        onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                        placeholder="State"
                        className="px-3 py-2 text-sm bg-white border border-[#a6a6a6] rounded-md"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-white text-xs font-bold shadow-xs"
                      >
                        <Plus className="h-4 w-4" />
                        Save Address
                      </button>
                      <button
                        type="button"
                        onClick={handleClearAddress}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-white hover:bg-gray-100 border border-gray-500 text-[#131921] text-xs font-bold shadow-xs"
                      >
                        Clear Address
                      </button>
                    </div>
                  </form>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {addresses.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-lg border border-[#d5d9d9] p-4 bg-white hover:shadow-md transition-shadow flex flex-col justify-between"
                      >
                        <div>
                          <span className="inline-block px-2.5 py-0.5 rounded bg-[#232f3e] text-[#febd69] text-[11px] font-bold mb-2">
                            {a.label}
                          </span>
                          <p className="text-sm font-semibold text-[#0f1111]">{a.street}</p>
                          <p className="text-xs text-[#565959] mt-0.5">
                            {[a.city, a.state, a.postalCode].filter(Boolean).join(', ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAddresses((prev) => prev.filter((x) => x.id !== a.id))}
                          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline self-start"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. BANK DETAILS */}
              {activeTab === 'bank' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddBank}
                    className="rounded-lg bg-amber-50/70 border border-gray-500 p-5 space-y-3"
                  >
                    <h3 className="text-sm font-bold text-[#131921]">Add Bank Account</h3>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={bankForm.holderName}
                        onChange={(e) => setBankForm({ ...bankForm, holderName: e.target.value })}
                        placeholder="Account Holder Name *"
                        className="px-3 py-2 text-sm bg-white border border-[#a6a6a6] rounded-md"
                      />
                      <input
                        type="text"
                        required
                        value={bankForm.bankName}
                        onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                        placeholder="Bank Name (e.g. HDFC, SBI) *"
                        className="px-3 py-2 text-sm bg-white border border-[#a6a6a6] rounded-md"
                      />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={bankForm.accountNumber}
                        onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                        placeholder="Account Number *"
                        className="px-3 py-2 text-sm bg-white border border-[#a6a6a6] rounded-md"
                      />
                      <input
                        type="text"
                        required
                        value={bankForm.ifsc}
                        onChange={(e) => setBankForm({ ...bankForm, ifsc: e.target.value })}
                        placeholder="IFSC Code (e.g. HDFC0001234) *"
                        className="px-3 py-2 text-sm bg-white border border-[#a6a6a6] rounded-md uppercase"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-white text-xs font-bold shadow-xs"
                    >
                      <Plus className="h-4 w-4" />
                      Save Bank Account
                    </button>
                  </form>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {banks.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-lg p-5 text-white bg-gradient-to-br from-[#131921] to-[#232f3e] border-b-4 border-[#f08804] shadow-sm flex flex-col justify-between"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-xs uppercase tracking-wider text-[#febd69] font-semibold">
                              {b.bankName}
                            </p>
                            <p className="text-lg font-extrabold tracking-widest mt-1">
                              {b.maskedAccount}
                            </p>
                          </div>
                          <Landmark className="h-5 w-5 text-[#febd69]" />
                        </div>
                        <div className="mt-4 flex items-center justify-between text-xs text-[#ddd]">
                          <span>{b.holderName} · {b.ifsc}</span>
                          <button
                            type="button"
                            onClick={() => setBanks((prev) => prev.filter((x) => x.id !== b.id))}
                            className="text-rose-300 hover:text-white font-bold"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. UPI IDs */}
              {activeTab === 'upi' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleAddUpi}
                    className="flex flex-col sm:flex-row gap-3 rounded-lg bg-amber-50/70 border border-gray-500 p-5"
                  >
                    <input
                      type="text"
                      required
                      value={upiInput}
                      onChange={(e) => setUpiInput(e.target.value)}
                      placeholder="Enter UPI ID (e.g. yourname@okaxis)"
                      className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#a6a6a6] rounded-md focus:outline-none focus:border-[#e77600]"
                    />
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-white text-sm font-bold shadow-xs"
                    >
                      Verify &amp; Save
                    </button>
                  </form>

                  <div className="space-y-3">
                    {upis.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between rounded-lg border border-[#d5d9d9] bg-white px-4 py-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-[#232f3e] text-[#febd69] flex items-center justify-center">
                            <Smartphone className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#0f1111]">{u.value}</p>
                            <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              {u.holder ? `Verified · ${u.holder}` : 'Verified UPI Handle'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setUpis((prev) => prev.filter((x) => x.id !== u.id))}
                          className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 6. SUBSCRIPTIONS */}
              {activeTab === 'subscriptions' && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    {
                      key: 'prime',
                      title: 'Cartora Prime Membership',
                      desc: 'Free express delivery, early access to deals & priority support.',
                      gradient: 'from-amber-500 to-orange-600',
                    },
                    {
                      key: 'dealAlerts',
                      title: 'Flash Deal Alerts',
                      desc: 'Instant notifications when top electronics & fashion go on sale.',
                      gradient: 'from-rose-500 to-pink-600',
                    },
                    {
                      key: 'orderSms',
                      title: 'Order Tracking SMS',
                      desc: 'Real-time dispatch, out-for-delivery & return status updates.',
                      gradient: 'from-emerald-500 to-teal-600',
                    },
                    {
                      key: 'newsletter',
                      title: 'Weekly Curated Picks',
                      desc: 'Hand-picked new arrivals and seasonal offers in your inbox.',
                      gradient: 'from-indigo-500 to-purple-600',
                    },
                  ].map((item) => {
                    const enabled = Boolean(subs[item.key]);
                    return (
                      <div
                        key={item.key}
                        className={`rounded-lg p-5 border transition-all ${
                          enabled
                            ? 'bg-[#232f3e] text-white border-[#232f3e] border-b-4 border-b-[#f08804] shadow-sm'
                            : 'bg-amber-50/70 text-[#0f1111] border-gray-500'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-bold">{item.title}</h3>
                            <p className={`text-xs mt-1 ${enabled ? 'text-[#ddd]' : 'text-[#565959]'}`}>
                              {item.desc}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setSubs((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                            }
                            className={`px-3 py-1 rounded-md text-xs font-bold shrink-0 ${
                              enabled
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#232f3e] text-white'
                            }`}
                          >
                            {enabled ? 'Active' : 'Enable'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Clickable Order Details & Printable Bill Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            id="printable-bill"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl border border-gray-500 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="px-6 py-4 bg-[#232f3e] text-white border-b-2 border-[#f08804] flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">
                  Order #{selectedOrder.orderNumber || selectedOrder._id.slice(-8).toUpperCase()}
                </h3>
                <p className="text-xs text-[#ccc]">
                  Placed on {formatDate(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="no-print p-1.5 rounded-lg hover:bg-white/10 text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm">
              {/* Brand header for print */}
              <div className="hidden print:block pb-3 border-b border-gray-300">
                <p className="text-xl font-extrabold text-[#131921]">
                  cartora<span className="text-[#c45500]">.in</span> — Tax Invoice
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 bg-amber-50/50 border border-gray-500 rounded-lg p-4">
                <div>
                  <p className="text-[11px] font-bold uppercase text-[#565959]">Status</p>
                  <p className="font-bold text-[#131921] mt-0.5">{selectedOrder.status}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-[#565959]">Payment Method</p>
                  <p className="font-bold text-[#131921] mt-0.5">{selectedOrder.paymentMethod || 'COD'}</p>
                </div>
                {selectedOrder.shippingAddress && (
                  <div className="sm:col-span-2 pt-2 border-t border-amber-200/80">
                    <p className="text-[11px] font-bold uppercase text-[#565959]">Shipping Address</p>
                    <p className="text-xs text-[#0f1111] mt-0.5">
                      {selectedOrder.shippingAddress.fullName}
                      {selectedOrder.shippingAddress.phone ? ` · ${selectedOrder.shippingAddress.phone}` : ''}
                    </p>
                    <p className="text-xs text-[#565959]">
                      {[
                        selectedOrder.shippingAddress.street,
                        selectedOrder.shippingAddress.city,
                        selectedOrder.shippingAddress.state,
                        selectedOrder.shippingAddress.postalCode,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <p className="text-xs font-bold uppercase text-[#565959] mb-2">Items Ordered</p>
                <div className="divide-y divide-[#eee] border border-[#ddd] rounded-lg overflow-hidden">
                  {(selectedOrder.items || []).map((item, idx) => {
                    const productId = item.product?._id || item.product || item.productId || item._id;
                    return (
                      <Link
                        key={idx}
                        to={`/products/${productId}`}
                        onClick={() => setSelectedOrder(null)}
                        className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-amber-50/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="shrink-0 rounded-lg overflow-hidden border border-[#ddd] bg-[#f7f7f7]">
                            <img
                              src={resolveImageUrl(item.image)}
                              alt={item.name}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = getFallbackImage(item.category);
                              }}
                              className="h-14 w-14 object-contain p-1"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0f1111] hover:text-[#c45500] truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-[#565959]">
                              Qty: {item.quantity} × {formatPrice(item.price)} · Variant:{' '}
                              <span className="font-bold text-[#131921]">
                                {item.size || 'Standard'}
                              </span>
                            </p>
                            {selectedOrder.status === 'Delivered' && (
                              <span className="inline-block mt-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                Tap to Rate &amp; Upload Photos →
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="font-bold text-[#131921] shrink-0">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-500 text-base">
                <span className="font-extrabold text-[#131921]">Total Amount</span>
                <span className="font-extrabold text-[#c45500]">
                  {formatPrice(selectedOrder.totalAmount)}
                </span>
              </div>

              <div className="no-print flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-white text-sm font-bold"
                >
                  <Printer className="h-4 w-4" />
                  Print Bill
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-5 py-2.5 rounded-lg bg-[#232f3e] text-white text-sm font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Request Return Modal */}
      {returnModalOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => !returnBusy && setReturnModalOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-gray-500 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#ffd814] text-[#131921] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RotateCcw className="h-5 w-5" />
                <div>
                  <h3 className="text-base font-extrabold">Request a Return</h3>
                  <p className="text-[11px] font-semibold text-[#131921]/80">
                    Order #{returnModalOrder.orderNumber || returnModalOrder._id.slice(-8).toUpperCase()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReturnModalOrder(null)}
                className="p-1 rounded-full hover:bg-black/10"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setReturnBusy(true);
                try {
                  const { data } = await api.post(`/orders/${returnModalOrder._id}/return`, {
                    reason: returnReason,
                    comment: returnComment.trim(),
                  });
                  setOrders((prev) =>
                    prev.map((o) => (o._id === returnModalOrder._id ? data.order : o))
                  );
                  showToast(data.message);
                  setReturnModalOrder(null);
                  setTab('returns');
                } catch (err) {
                  showToast(err.message, 'error');
                } finally {
                  setReturnBusy(false);
                }
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#565959] mb-1.5">
                  Why are you returning this item? *
                </label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-gray-300 rounded-xl font-semibold focus:outline-none focus:border-[#131921]"
                >
                  {RETURN_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#565959] mb-1.5">
                  Additional Details (Optional)
                </label>
                <textarea
                  rows={3}
                  value={returnComment}
                  onChange={(e) => setReturnComment(e.target.value)}
                  placeholder="Describe the issue (e.g. packaging damaged, wrong size received)..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-gray-300 rounded-xl focus:outline-none focus:border-[#131921]"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={returnBusy}
                  onClick={() => setReturnModalOrder(null)}
                  className="px-4 py-2 rounded-full border border-gray-300 text-xs font-bold text-[#1F2937] hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={returnBusy}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold disabled:opacity-60"
                >
                  {returnBusy ? 'Submitting...' : 'Submit Return Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
