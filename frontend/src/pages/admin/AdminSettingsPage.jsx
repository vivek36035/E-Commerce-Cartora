import { useEffect, useState } from 'react';
import { Truck, Tag, Plus, Trash2, Save, ToggleLeft, ToggleRight, Sparkles, Upload, Link2, X } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { useCart } from '../../context/CartContext';
import { formatPrice } from '../../utils/format';

const AdminSettingsPage = () => {
  const { showToast } = useToast();
  const { updateStoreSettings, refreshStoreSettings } = useCart();
  const [loading, setLoading] = useState(true);

  // Delivery Settings
  const [freeThreshold, setFreeThreshold] = useState('1999');
  const [shippingFee, setShippingFee] = useState('99');
  const [savedDelivery, setSavedDelivery] = useState({
    freeThreshold: 1999,
    shippingFee: 99,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Festival Animation & Offer Settings
  const [festivalTheme, setFestivalTheme] = useState('none');
  const [festivalTitle, setFestivalTitle] = useState('');
  const [festivalCoupon, setFestivalCoupon] = useState('');
  const [festivalDiscountPercent, setFestivalDiscountPercent] = useState('0');
  const [savedFestival, setSavedFestival] = useState({
    theme: 'none',
    title: '',
    coupon: '',
    discountPercent: 0,
  });
  const [savingFestival, setSavingFestival] = useState(false);

  // Custom Festivals Manager
  const [customFestivals, setCustomFestivals] = useState([]);
  const [showAddFestival, setShowAddFestival] = useState(false);
  const [newFestivalName, setNewFestivalName] = useState('');
  const [newFestivalMedia, setNewFestivalMedia] = useState('');
  const [festivalMediaMode, setFestivalMediaMode] = useState('url');
  const [festivalMediaFile, setFestivalMediaFile] = useState(null);
  const [festivalMediaPreview, setFestivalMediaPreview] = useState('');
  const [addingFestival, setAddingFestival] = useState(false);

  // Coupons
  const [coupons, setCoupons] = useState([]);
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'percent',
    discountValue: '10',
    minOrderAmount: '0',
  });
  const [creatingCoupon, setCreatingCoupon] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [setRes, cpnRes] = await Promise.all([
          api.get('/settings'),
          api.get('/settings/coupons'),
        ]);
        const s = setRes.data.settings || {};
        setFreeThreshold(String(s.freeShippingThreshold ?? 1999));
        setShippingFee(String(s.shippingFee ?? 99));
        setSavedDelivery({
          freeThreshold: Number(s.freeShippingThreshold ?? 1999),
          shippingFee: Number(s.shippingFee ?? 99),
        });
        setFestivalTheme(s.festivalTheme || 'none');
        setFestivalTitle(s.festivalTitle || '');
        setFestivalCoupon(s.festivalCoupon || '');
        setFestivalDiscountPercent(String(s.festivalDiscountPercent ?? 0));
        setCustomFestivals(Array.isArray(s.customFestivals) ? s.customFestivals : []);
        setSavedFestival({
          theme: s.festivalTheme || 'none',
          title: s.festivalTitle || '',
          coupon: (s.festivalCoupon || '').toUpperCase(),
          discountPercent: Number(s.festivalDiscountPercent) || 0,
        });
        setCoupons(cpnRes.data.coupons || []);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [showToast]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const { data } = await api.put('/settings', {
        freeShippingThreshold: Number(freeThreshold),
        shippingFee: Number(shippingFee),
      });
      if (data?.settings) updateStoreSettings(data.settings);
      setSavedDelivery({
        freeThreshold: Number(freeThreshold),
        shippingFee: Number(shippingFee),
      });
      showToast('Delivery settings saved! Live across Cart & Checkout.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveFestival = async (e) => {
    e.preventDefault();
    setSavingFestival(true);
    try {
      const isSimpleTheme = festivalTheme === 'none';
      const payload = {
        festivalTheme,
        festivalTitle: isSimpleTheme ? '' : festivalTitle.trim(),
        festivalCoupon: isSimpleTheme ? '' : festivalCoupon.trim().toUpperCase(),
        festivalDiscountPercent: isSimpleTheme
          ? 0
          : Math.min(100, Math.max(0, Number(festivalDiscountPercent) || 0)),
      };
      const { data } = await api.put('/settings', payload);
      if (data?.settings) {
        updateStoreSettings(data.settings);
      } else {
        refreshStoreSettings();
      }
      setSavedFestival({
        theme: payload.festivalTheme,
        title: payload.festivalTitle,
        coupon: payload.festivalCoupon,
        discountPercent: payload.festivalDiscountPercent,
      });
      // Refresh coupons list so auto-synced festival coupon shows up immediately
      try {
        const cpnRes = await api.get('/settings/coupons');
        setCoupons(cpnRes.data.coupons || []);
      } catch {
        // ignore refresh error
      }
      showToast('Festival animation & offer updated on Home Page!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingFestival(false);
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    if (!couponForm.code.trim()) return;
    setCreatingCoupon(true);
    try {
      const { data } = await api.post('/settings/coupons', {
        code: couponForm.code.trim().toUpperCase(),
        discountType: couponForm.discountType,
        discountValue: Number(couponForm.discountValue),
        minOrderAmount: Number(couponForm.minOrderAmount) || 0,
      });
      setCoupons((prev) => [data.coupon, ...prev]);
      setCouponForm({ code: '', discountType: 'percent', discountValue: '10', minOrderAmount: '0' });
      showToast(data.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCreatingCoupon(false);
    }
  };

  const handleToggleCoupon = async (coupon) => {
    try {
      const { data } = await api.patch(`/settings/coupons/${coupon._id}`, {
        isActive: !coupon.isActive,
      });
      setCoupons((prev) => prev.map((c) => (c._id === coupon._id ? data.coupon : c)));
      showToast(`Coupon "${coupon.code}" ${data.coupon.isActive ? 'activated' : 'paused'}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const clearFestivalMediaFile = () => {
    if (festivalMediaPreview && festivalMediaPreview.startsWith('blob:')) {
      URL.revokeObjectURL(festivalMediaPreview);
    }
    setFestivalMediaFile(null);
    setFestivalMediaPreview('');
  };

  const handleFestivalFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (festivalMediaPreview && festivalMediaPreview.startsWith('blob:')) {
      URL.revokeObjectURL(festivalMediaPreview);
    }
    setFestivalMediaFile(file);
    setFestivalMediaPreview(URL.createObjectURL(file));
  };

  const isVideoMedia = (url = '', file = null) => {
    if (file && file.type) return file.type.startsWith('video/');
    return /\.(mp4|webm|mov)(\?.*)?$/i.test(url);
  };

  const handleAddCustomFestival = async (e) => {
    e.preventDefault();
    if (!newFestivalName.trim()) return;
    setAddingFestival(true);
    try {
      let response;
      if (festivalMediaMode === 'file' && festivalMediaFile) {
        const formData = new FormData();
        formData.append('name', newFestivalName.trim());
        formData.append('media', festivalMediaFile);
        response = await api.post('/settings/festivals', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        response = await api.post('/settings/festivals', {
          name: newFestivalName.trim(),
          mediaUrl: newFestivalMedia.trim(),
        });
      }
      const { data } = response;
      const updatedList = data.customFestivals || [];
      setCustomFestivals(updatedList);
      setFestivalTheme(data.festival.key);
      await refreshStoreSettings();
      setNewFestivalName('');
      setNewFestivalMedia('');
      clearFestivalMediaFile();
      setFestivalMediaMode('url');
      setShowAddFestival(false);
      showToast(data.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAddingFestival(false);
    }
  };

  const handleDeleteCustomFestival = async (fest) => {
    if (!window.confirm(`Delete custom festival "${fest.name}"?`)) return;
    try {
      const { data } = await api.delete(`/settings/festivals/${fest.key}`);
      const updatedList = data.customFestivals || [];
      setCustomFestivals(updatedList);
      if (festivalTheme === fest.key) {
        setFestivalTheme('none');
        setSavedFestival({ theme: 'none', title: '', coupon: '', discountPercent: 0 });
      }
      await refreshStoreSettings();
      showToast(data.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCoupon = async (coupon) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      await api.delete(`/settings/coupons/${coupon._id}`);
      setCoupons((prev) => prev.filter((c) => c._id !== coupon._id));
      showToast(`Coupon "${coupon.code}" deleted`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AdminLayout
      title="Offers & Delivery Settings"
      subtitle="Control free delivery rules, shipping fees, and coupon codes live — just like Amazon."
    >
      {loading ? (
        <LoadingSpinner label="Loading settings..." />
      ) : (
        <div className="space-y-6">
          {/* 0. Festival Theme & Offer Banner Control */}
          <section className="bg-amber-50/50 border border-gray-500 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 bg-[#232f3e] text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#febd69]" />
              <h2 className="text-sm font-bold">Main Dashboard Festival Animation &amp; Offer</h2>
            </div>
            <form onSubmit={handleSaveFestival} className="p-6 grid sm:grid-cols-12 gap-4 items-end">
              <div className="sm:col-span-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#565959] mb-1">
                  Animation Theme
                </label>
                <select
                  value={festivalTheme}
                  onChange={(e) => setFestivalTheme(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-gray-500 rounded-xl font-semibold focus:outline-none focus:border-[#131921]"
                >
                  <option value="none">Simple (No Festival)</option>
                  <option value="christmas">Christmas</option>
                  <option value="diwali">Diwali</option>
                  <option value="ganesh">Ganesh Chaturthi</option>
                  <option value="holi">Holi</option>
                  {customFestivals.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              {festivalTheme !== 'none' && (
                <>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#565959] mb-1">
                      Festival Offer Message
                    </label>
                    <input
                      type="text"
                      value={festivalTitle}
                      onChange={(e) => setFestivalTitle(e.target.value)}
                      placeholder="e.g. Christmas Mega Sale!"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-gray-500 rounded-xl focus:outline-none focus:border-[#131921]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#565959] mb-1">
                      Hot Deal % Off
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={festivalDiscountPercent}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === '') {
                          setFestivalDiscountPercent('');
                          return;
                        }
                        const num = Number(raw);
                        if (num > 100) {
                          setFestivalDiscountPercent('100');
                          showToast('Offer percentage cannot exceed 100%', 'error');
                        } else if (num < 0) {
                          setFestivalDiscountPercent('0');
                        } else {
                          setFestivalDiscountPercent(raw);
                        }
                      }}
                      placeholder="e.g. 50"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-gray-500 rounded-xl font-bold focus:outline-none focus:border-[#131921]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#565959] mb-1">
                      Coupon Code
                    </label>
                    <input
                      type="text"
                      value={festivalCoupon}
                      onChange={(e) => setFestivalCoupon(e.target.value.toUpperCase())}
                      placeholder="e.g. XMAS20"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-gray-500 rounded-xl uppercase font-bold focus:outline-none focus:border-[#131921]"
                    />
                  </div>
                </>
              )}
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingFestival}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-60 shadow-xs"
                >
                  <Save className="h-4 w-4" />
                  {savingFestival ? 'Saving...' : 'Save'}
                </button>
              </div>
              <div className="sm:col-span-12 pt-1 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold">
                  ● Currently Used:
                </span>
                <span className="font-bold text-[#131921] capitalize">
                  {savedFestival.theme === 'none' ? 'Simple (No Festival)' : savedFestival.theme}
                </span>
                {savedFestival.theme !== 'none' && (
                  <>
                    {savedFestival.coupon && (
                      <span className="px-2.5 py-0.5 rounded bg-[#ffd814] text-[#131921] font-extrabold tracking-wider">
                        {savedFestival.coupon}
                      </span>
                    )}
                    {savedFestival.discountPercent > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-red-600 text-white font-bold">
                        {savedFestival.discountPercent}% OFF
                      </span>
                    )}
                    {savedFestival.title && (
                      <span className="text-[#565959] truncate max-w-md">
                        “{savedFestival.title}”
                      </span>
                    )}
                  </>
                )}
              </div>
            </form>

            {/* Manual Custom Festival Creator */}
            <div className="px-6 pb-5 pt-3 border-t border-amber-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddFestival((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#232f3e] hover:bg-[#131921] text-[#ffd814] text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {showAddFestival ? 'Close' : 'Add Custom Festival'}
                </button>
                {customFestivals.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {customFestivals.map((f) => (
                      <span
                        key={f.key}
                        className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white border border-gray-300 text-xs font-bold text-[#131921]"
                      >
                        {f.name}
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomFestival(f)}
                          className="text-rose-600 hover:text-rose-800 p-0.5"
                          aria-label={`Delete ${f.name}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {showAddFestival && (
                <form
                  onSubmit={handleAddCustomFestival}
                  className="space-y-3 p-4 rounded-xl bg-white border border-gray-300"
                >
                  <div className="grid sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#565959] mb-1">
                        Festival Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={newFestivalName}
                        onChange={(e) => setNewFestivalName(e.target.value)}
                        placeholder="e.g. Gudi Padwa, Eid, Navratri"
                        className="w-full px-3 py-2 text-xs bg-[#faf9f6] border border-gray-300 rounded-lg focus:outline-none focus:border-[#131921]"
                      />
                    </div>
                    <div className="sm:col-span-6">
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#565959]">
                          Banner Image / Video (Optional)
                        </label>
                        <div className="inline-flex rounded-md border border-gray-300 overflow-hidden text-[11px] font-bold">
                          <button
                            type="button"
                            onClick={() => setFestivalMediaMode('url')}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 transition ${
                              festivalMediaMode === 'url'
                                ? 'bg-[#232f3e] text-[#ffd814]'
                                : 'bg-white text-[#565959] hover:bg-gray-50'
                            }`}
                          >
                            <Link2 className="h-3 w-3" />
                            Paste URL
                          </button>
                          <button
                            type="button"
                            onClick={() => setFestivalMediaMode('file')}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 transition ${
                              festivalMediaMode === 'file'
                                ? 'bg-[#232f3e] text-[#ffd814]'
                                : 'bg-white text-[#565959] hover:bg-gray-50'
                            }`}
                          >
                            <Upload className="h-3 w-3" />
                            Upload File
                          </button>
                        </div>
                      </div>

                      {festivalMediaMode === 'url' ? (
                        <input
                          type="text"
                          value={newFestivalMedia}
                          onChange={(e) => setNewFestivalMedia(e.target.value)}
                          placeholder="https://... (.mp4, .webm, .jpg, .png, or leave blank for festive lights)"
                          className="w-full px-3 py-2 text-xs bg-[#faf9f6] border border-gray-300 rounded-lg focus:outline-none focus:border-[#131921]"
                        />
                      ) : (
                        <label className="flex items-center justify-between gap-2 w-full px-3 py-2 text-xs bg-[#faf9f6] border border-dashed border-gray-400 hover:border-[#131921] rounded-lg cursor-pointer transition">
                          <span className="inline-flex items-center gap-2 text-[#131921] font-semibold truncate">
                            <Upload className="h-3.5 w-3.5 shrink-0 text-[#565959]" />
                            {festivalMediaFile
                              ? festivalMediaFile.name
                              : 'Choose Image (JPG/PNG/WEBP/GIF) or Video (MP4/WEBM/MOV) — max 25 MB'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                            onChange={handleFestivalFileChange}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        disabled={addingFestival}
                        className="w-full py-2 px-3 rounded-lg bg-[#ffd814] hover:bg-[#f7ca00] text-[#131921] text-xs font-extrabold disabled:opacity-60"
                      >
                        {addingFestival ? 'Uploading...' : '+ Add Festival'}
                      </button>
                    </div>
                  </div>

                  {/* Live Banner Preview */}
                  {((festivalMediaMode === 'file' && festivalMediaPreview) ||
                    (festivalMediaMode === 'url' && newFestivalMedia.trim())) && (
                    <div className="relative rounded-lg overflow-hidden border border-gray-300 bg-[#131921] max-w-md">
                      {isVideoMedia(
                        festivalMediaMode === 'file' ? festivalMediaPreview : newFestivalMedia.trim(),
                        festivalMediaMode === 'file' ? festivalMediaFile : null
                      ) ? (
                        <video
                          src={
                            festivalMediaMode === 'file'
                              ? festivalMediaPreview
                              : newFestivalMedia.trim()
                          }
                          controls
                          muted
                          className="w-full h-36 object-cover"
                        />
                      ) : (
                        <img
                          src={
                            festivalMediaMode === 'file'
                              ? festivalMediaPreview
                              : newFestivalMedia.trim()
                          }
                          alt="Festival banner preview"
                          className="w-full h-36 object-cover"
                        />
                      )}
                      {festivalMediaMode === 'file' && (
                        <button
                          type="button"
                          onClick={clearFestivalMediaFile}
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/70 text-white hover:bg-black"
                          aria-label="Remove selected file"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </form>
              )}
            </div>
          </section>

          {/* 1. Delivery Settings Card */}
          <section className="bg-amber-50/50 border border-gray-500 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 bg-[#232f3e] text-white flex items-center gap-2">
              <Truck className="h-5 w-5 text-[#febd69]" />
              <h2 className="text-sm font-bold">Free Delivery &amp; Shipping Fee Rules</h2>
            </div>
            <form onSubmit={handleSaveSettings} className="p-6 grid sm:grid-cols-12 gap-4 items-end">
              <div className="sm:col-span-5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#565959] mb-1">
                  Free Delivery Minimum Order (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={freeThreshold}
                  onChange={(e) => setFreeThreshold(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-gray-500 rounded-xl focus:outline-none focus:border-[#131921]"
                />
                <p className="text-[11px] text-[#565959] mt-1">
                  Set <strong>0</strong> to offer Free Delivery on all orders.
                </p>
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#565959] mb-1">
                  Standard Shipping Fee (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={shippingFee}
                  onChange={(e) => setShippingFee(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-gray-500 rounded-xl focus:outline-none focus:border-[#131921]"
                />
                <p className="text-[11px] text-[#565959] mt-1">
                  Charged when order is below the free delivery limit.
                </p>
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-60 shadow-xs"
                >
                  <Save className="h-4 w-4" />
                  {savingSettings ? 'Saving...' : 'Save Rules'}
                </button>
              </div>
              <div className="sm:col-span-12 pt-1 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold">
                  ● Currently Used:
                </span>
                <span className="px-2.5 py-0.5 rounded bg-[#ffd814] text-[#131921] font-extrabold">
                  {savedDelivery.freeThreshold <= 0
                    ? 'Free Delivery on ALL Orders'
                    : `Free Delivery over ${formatPrice(savedDelivery.freeThreshold)}`}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-gray-400 text-[#131921] font-bold">
                  Shipping Fee: {formatPrice(savedDelivery.shippingFee)}
                </span>
              </div>
            </form>
          </section>

          {/* 2. Coupons Manager */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-amber-50/50 border border-gray-500 rounded-2xl p-6 shadow-xs">
              <h2 className="text-base font-extrabold text-[#131921] mb-4 flex items-center gap-2">
                <Tag className="h-5 w-5 text-[#c45500]" />
                Create Coupon Code
              </h2>
              <form onSubmit={handleCreateCoupon} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#565959] mb-1">
                    Coupon Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={couponForm.code}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
                    }
                    placeholder="e.g. SAVE20, FESTIVE100"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-gray-500 rounded-xl uppercase font-bold"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#565959] mb-1">
                      Discount Type
                    </label>
                    <select
                      value={couponForm.discountType}
                      onChange={(e) =>
                        setCouponForm({ ...couponForm, discountType: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-gray-500 rounded-xl"
                    >
                      <option value="percent">% Percentage Off</option>
                      <option value="flat">₹ Flat Amount Off</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#565959] mb-1">
                      {couponForm.discountType === 'percent' ? 'Percent (%)' : 'Amount (₹)'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={couponForm.discountType === 'percent' ? '100' : undefined}
                      required
                      value={couponForm.discountValue}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (couponForm.discountType === 'percent' && Number(raw) > 100) {
                          setCouponForm({ ...couponForm, discountValue: '100' });
                          showToast('Coupon percentage cannot exceed 100%', 'error');
                          return;
                        }
                        setCouponForm({ ...couponForm, discountValue: raw });
                      }}
                      className="w-full px-3 py-2 text-sm bg-white border border-gray-500 rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#565959] mb-1">
                    Minimum Order Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={couponForm.minOrderAmount}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, minOrderAmount: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-gray-500 rounded-xl"
                  />
                </div>
                <button
                  type="submit"
                  disabled={creatingCoupon}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {creatingCoupon ? 'Creating...' : 'Create Coupon'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white border border-gray-500 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-4 bg-[#232f3e] text-white flex items-center justify-between">
                <h2 className="text-sm font-bold">Active &amp; Saved Coupons ({coupons.length})</h2>
              </div>
              {coupons.length === 0 ? (
                <div className="p-10 text-center text-[#565959]">
                  <Tag className="h-8 w-8 mx-auto mb-2 text-[#bdb8ad]" />
                  <p className="text-sm font-semibold">No coupon codes yet.</p>
                </div>
              ) : (
                <ul className="divide-y divide-[#eee]">
                  {coupons.map((c) => (
                    <li
                      key={c._id}
                      className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-amber-50/40"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded bg-[#ffd814] text-[#131921] text-xs font-extrabold tracking-wider">
                            {c.code}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              c.isActive
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            {c.isActive ? 'Active' : 'Paused'}
                          </span>
                          {savedFestival.coupon &&
                            savedFestival.coupon.toUpperCase() === c.code.toUpperCase() && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#232f3e] text-[#febd69]">
                                Currently Used in Animation
                              </span>
                            )}
                        </div>
                        <p className="text-xs text-[#565959] mt-1">
                          {c.discountType === 'percent'
                            ? `${c.discountValue}% off`
                            : `${formatPrice(c.discountValue)} flat off`}
                          {c.minOrderAmount > 0 ? ` on orders above ${formatPrice(c.minOrderAmount)}` : ' on any order'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleCoupon(c)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 text-[#232f3e]"
                          aria-label="Toggle coupon status"
                        >
                          {c.isActive ? (
                            <ToggleRight className="h-6 w-6 text-emerald-600" />
                          ) : (
                            <ToggleLeft className="h-6 w-6 text-gray-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(c)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          aria-label="Delete coupon"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminSettingsPage;
