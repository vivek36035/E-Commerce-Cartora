import { useEffect, useState } from 'react';
import { X, Upload, Link2, Image as ImageIcon } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { getFallbackImage, PRODUCT_CATEGORIES, resolveImageUrl } from '../utils/format';

const initialForm = {
  name: '',
  description: '',
  price: '',
  compareAtPrice: '',
  category: 'Electronics',
  brand: 'Cartora',
  sku: '',
  stock: '',
  imageUrl: '',
  featured: false,
};

const ProductFormModal = ({ isOpen, onClose, product, onSaved }) => {
  const { showToast } = useToast();
  const isEditing = Boolean(product);

  const [form, setForm] = useState(initialForm);
  const [sizes, setSizes] = useState([]);
  const [variantStock, setVariantStock] = useState([]);
  const [variantLabel, setVariantLabel] = useState('');
  const [activeVariantType, setActiveVariantType] = useState('');
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [variantQtyInput, setVariantQtyInput] = useState('1');
  const [customCategory, setCustomCategory] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [availableCategories, setAvailableCategories] = useState(PRODUCT_CATEGORIES);
  const [imageMode, setImageMode] = useState('url'); // 'url' | 'file'
  const [imageFile, setImageFile] = useState(null);
  const [imageFiles, setImageFiles] = useState([]);
  const [imageUrls, setImageUrls] = useState([]);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const loadCategories = async () => {
      try {
        const { data } = await api.get('/categories');
        const dbNames = (data.categories || []).map((c) => c.name);
        const merged = [...PRODUCT_CATEGORIES];
        dbNames.forEach((name) => {
          if (!merged.some((m) => m.toLowerCase() === name.toLowerCase())) {
            merged.push(name);
          }
        });
        if (active) setAvailableCategories(merged);
      } catch {
        if (active) setAvailableCategories(PRODUCT_CATEGORIES);
      }
    };
    loadCategories();
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      if (product) {
        const existingCat = product.category || 'Electronics';
        const isKnownCat = availableCategories.includes(existingCat);
        setForm({
          name: product.name || '',
          description: product.description || '',
          price: String(product.price ?? ''),
          compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : '',
          category: isKnownCat ? existingCat : '__custom__',
          brand: product.brand || 'Cartora',
          sku: product.sku || '',
          stock: String(product.stock ?? 0),
          imageUrl: product.image || '',
          featured: Boolean(product.featured),
        });
        setCustomCategory(isKnownCat ? '' : existingCat);
        const existingSizes = Array.isArray(product.sizes) ? product.sizes : [];
        const existingVS = Array.isArray(product.variantStock) ? product.variantStock : [];
        setSizes(existingSizes);
        setVariantStock(
          existingVS.length > 0
            ? existingVS
            : existingSizes.map((sz) => ({ label: sz, stock: 0 }))
        );
        setVariantLabel('');
        setActiveVariantType('');
        setCustomSizeInput('');
        setVariantQtyInput('1');
        const existingImgs =
          Array.isArray(product.images) && product.images.length > 0
            ? product.images
            : product.image
            ? [product.image]
            : [];
        setImageUrls(existingImgs);
        setImageFiles([]);
        setPreviewUrl(resolveImageUrl(existingImgs[0] || ''));
        setImageMode('url');
      } else {
        setForm({ ...initialForm, brand: 'Cartora' });
        setCustomCategory('');
        setSizes([]);
        setVariantStock([]);
        setVariantLabel('');
        setActiveVariantType('');
        setCustomSizeInput('');
        setVariantQtyInput('1');
        setImageUrls([]);
        setImageFiles([]);
        setPreviewUrl('');
        setImageMode('url');
      }
      setImageFile(null);
      setError('');
    }
  }, [isOpen, product]);

  useEffect(() => {
    if (imageMode === 'url') {
      setPreviewUrl(form.imageUrl.trim());
    }
  }, [form.imageUrl, imageMode]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const oversized = files.find((f) => f.size > 5 * 1024 * 1024);
    if (oversized) {
      setError(`"${oversized.name}" exceeds 5 MB limit.`);
      return;
    }
    setError('');
    setImageFile(files[0]);
    setImageFiles((prev) => [...prev, ...files]);
    e.target.value = '';
  };

  const handleAddUrl = () => {
    const url = form.imageUrl.trim();
    if (!url) return;
    if (!imageUrls.includes(url)) {
      setImageUrls((prev) => [...prev, url]);
    }
    setForm((prev) => ({ ...prev, imageUrl: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.description.trim()) {
      setError('Product name and description are required.');
      return;
    }
    const finalUrls = [...imageUrls];
    if (form.imageUrl.trim() && !finalUrls.includes(form.imageUrl.trim())) {
      finalUrls.push(form.imageUrl.trim());
    }
    if (imageFiles.length === 0 && finalUrls.length === 0) {
      setError('Please upload at least one product image or provide an image URL.');
      return;
    }

    const finalCategory =
      form.category === '__custom__' ? customCategory.trim() : form.category;
    if (!finalCategory) {
      setError('Please enter a category name.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('description', form.description.trim());
      fd.append('price', form.price);
      fd.append('compareAtPrice', form.compareAtPrice);
      fd.append('category', finalCategory);
      fd.append('brand', form.brand.trim());
      fd.append('sku', form.sku.trim());
      const activeVS = variantStock.filter((v) => sizes.includes(v.label));
      const hasVariantQty = activeVS.length > 0 && activeVS.some((v) => Number(v.stock) > 0);
      const totalStock = hasVariantQty
        ? activeVS.reduce((sum, v) => sum + Math.max(0, Math.floor(Number(v.stock) || 0)), 0)
        : form.stock;
      fd.append('stock', String(totalStock));
      fd.append('sizes', JSON.stringify(sizes));
      if (activeVS.length > 0) {
        fd.append('variantStock', JSON.stringify(activeVS));
      }
      fd.append('featured', String(form.featured));
      fd.append('imageUrls', JSON.stringify(finalUrls));

      imageFiles.forEach((f) => fd.append('images', f));

      if (isEditing) {
        const { data } = await api.put(`/products/${product._id}`, fd);
        showToast('Product updated successfully');
        onSaved(data.product);
      } else {
        const { data } = await api.post('/products', fd);
        showToast('New product added to catalog!');
        onSaved(data.product);
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/55" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto no-scrollbar bg-white rounded-3xl shadow-2xl border border-[#e7e4dc]">
        <div className="sticky top-0 bg-[#ffd814] px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-xl font-extrabold text-[#131921]">
              {isEditing ? 'Edit Product' : 'Add New Product'}
            </h2>
            <p className="text-xs font-medium text-[#131921]/80">
              {isEditing ? 'Update catalog details and stock' : 'Publish a new item directly to the storefront'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#f2f0ea] text-[#66635c]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          {/* Name & Brand */}
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Studio Wireless Headphones"
                className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                Brand
              </label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="Cartora"
                className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
              Description *
            </label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Write a concise, compelling description highlighting key materials and specs..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
            />
          </div>

          {/* Price, Compare Price, Stock */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                Price (₹) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="any"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="4999"
                className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                MRP / Compare Price (₹)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.compareAtPrice}
                onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                placeholder="Optional"
                className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                Stock Quantity *
              </label>
              <input
                type="number"
                required
                min="0"
                disabled={sizes.length > 0}
                readOnly={sizes.length > 0}
                value={form.stock}
                onChange={(e) => {
                  if (sizes.length > 0) return;
                  setForm({ ...form, stock: e.target.value });
                }}
                placeholder="25"
                className={`w-full px-3.5 py-2.5 text-sm border rounded-xl focus:outline-none ${
                  sizes.length > 0
                    ? 'bg-gray-100 border-gray-300 text-[#565959] cursor-not-allowed font-bold'
                    : 'bg-[#faf9f6] border-[#e7e4dc] focus:bg-white focus:border-[#111111]'
                }`}
              />
              {sizes.length > 0 && (
                <p className="text-[11px] text-[#565959] mt-1">
                  Auto-calculated from variant quantities — edit sizes below.
                </p>
              )}
            </div>
          </div>

          {/* Category & SKU */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm({ ...form, category: val });
                  if (val !== '__custom__') setCustomCategory('');
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__custom__">+ Add New Category...</option>
              </select>
              {form.category === '__custom__' && (
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    onKeyDown={async (e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const name = customCategory.trim();
                        if (!name || addingCategory) return;
                        setAddingCategory(true);
                        try {
                          await api.post('/categories', { name });
                        } catch {
                          // If it already exists, still select it in dropdown
                        } finally {
                          setAvailableCategories((prev) =>
                            prev.some((c) => c.toLowerCase() === name.toLowerCase())
                              ? prev
                              : [...prev, name]
                          );
                          setForm((prev) => ({ ...prev, category: name }));
                          setCustomCategory('');
                          setAddingCategory(false);
                          showToast(`Category "${name}" added to dropdown!`);
                        }
                      }
                    }}
                    placeholder="Enter new category name (e.g. Gaming, Beauty)"
                    className="flex-1 px-3.5 py-2 text-sm bg-white border border-[#111111]/40 rounded-xl focus:outline-none focus:border-[#111111]"
                  />
                  <button
                    type="button"
                    disabled={addingCategory || !customCategory.trim()}
                    onClick={async () => {
                      const name = customCategory.trim();
                      if (!name || addingCategory) return;
                      setAddingCategory(true);
                      try {
                        await api.post('/categories', { name });
                      } catch {
                        // If it already exists, still add/select locally
                      } finally {
                        setAvailableCategories((prev) =>
                          prev.some((c) => c.toLowerCase() === name.toLowerCase())
                            ? prev
                            : [...prev, name]
                        );
                        setForm((prev) => ({ ...prev, category: name }));
                        setCustomCategory('');
                        setAddingCategory(false);
                        showToast(`Category "${name}" added to dropdown!`);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-[#131921] text-xs font-bold shrink-0 disabled:opacity-50"
                  >
                    {addingCategory ? 'Adding...' : '+ Add'}
                  </button>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                SKU Code
              </label>
              <input
                type="text"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="e.g. NV-EL-104"
                className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
              />
            </div>
          </div>

          {/* Multiple Product Images (Upload files or add URLs) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c]">
                Product Images ({imageUrls.length + imageFiles.length}) *
              </label>
              <div className="inline-flex rounded-full border border-[#e7e4dc] p-0.5 bg-[#faf9f6]">
                <button
                  type="button"
                  onClick={() => setImageMode('url')}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    imageMode === 'url' ? 'bg-[#111111] text-white' : 'text-[#66635c]'
                  }`}
                >
                  <Link2 className="h-3 w-3" />
                  Image URLs
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode('file')}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    imageMode === 'file' ? 'bg-[#111111] text-white' : 'text-[#66635c]'
                  }`}
                >
                  <Upload className="h-3 w-3" />
                  Upload Files
                </button>
              </div>
            </div>

            {imageMode === 'url' ? (
              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddUrl();
                      }
                    }}
                    placeholder="Paste direct image URL and click + Add Image"
                    className="flex-1 px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
                  />
                  <button
                    type="button"
                    onClick={handleAddUrl}
                    className="px-4 py-2 rounded-xl bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-[#131921] text-xs font-bold shrink-0"
                  >
                    + Add Image
                  </button>
                </div>

                {/* Live instant preview as soon as a URL is pasted */}
                {/^https?:\/\//i.test(form.imageUrl.trim()) && (
                  <div className="flex items-center gap-3 p-2.5 rounded-xl bg-amber-50/60 border border-[#ffd814]">
                    <div className="h-20 w-20 rounded-xl overflow-hidden bg-white border border-gray-300 shrink-0">
                      <img
                        key={form.imageUrl.trim()}
                        src={resolveImageUrl(form.imageUrl.trim())}
                        alt="Live URL preview"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = getFallbackImage('Invalid URL');
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#131921]">Live Image Preview</p>
                      <p className="text-[11px] text-[#565959] mt-0.5">
                        Looks good? Click <strong>+ Add Image</strong> to add it to this product.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#d8d3c8] rounded-xl p-5 bg-[#faf9f6] hover:border-[#111111] cursor-pointer transition-colors text-center">
                <Upload className="h-5 w-5 text-[#66635c] mb-1.5" />
                <span className="text-xs font-semibold text-[#111111]">
                  Click to select 1 or more images (JPG, PNG, WEBP)
                </span>
                <span className="text-[11px] text-[#8e8a80] mt-0.5">
                  Upload 4–5+ photos for the gallery (max 5 MB each, saved to Cloudinary)
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            )}

            {/* Preview Grid */}
            {(imageUrls.length > 0 || imageFiles.length > 0) && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                {imageUrls.map((url, idx) => (
                  <div
                    key={`url-${idx}`}
                    className="relative aspect-square rounded-xl border border-[#d5d9d9] bg-[#f2f0ea] overflow-hidden group"
                  >
                    <img
                      src={resolveImageUrl(url)}
                      alt={`Product ${idx + 1}`}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getFallbackImage('Image');
                      }}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#131921]/85 text-[#febd69] text-[9px] font-bold">
                        Main
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 h-5 w-5 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center shadow-xs"
                      aria-label="Remove image"
                    >
                      ×
                    </button>
                  </div>
                ))}

                {imageFiles.map((file, idx) => {
                  const blobUrl = URL.createObjectURL(file);
                  return (
                    <div
                      key={`file-${idx}-${file.name}`}
                      className="relative aspect-square rounded-xl border border-[#d5d9d9] bg-[#f2f0ea] overflow-hidden"
                    >
                      <img
                        src={blobUrl}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-emerald-700/90 text-white text-[9px] font-bold">
                        New
                      </span>
                      <button
                        type="button"
                        onClick={() => setImageFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 h-5 w-5 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center shadow-xs"
                        aria-label="Remove file"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Manual Sizes Section (admin adds only the sizes needed) */}
          <div className="rounded-xl bg-[#faf9f6] border border-[#e7e4dc] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c]">
                Variant
              </label>
              {sizes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSizes([])}
                  className="text-[11px] font-semibold text-rose-600 hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>

            {/* Step 1: Variant Type / Unit (e.g. Liter, Size, Kg, GB) with its own Add button */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={variantLabel}
                  onChange={(e) => setVariantLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const unit = variantLabel.trim();
                      if (!unit) return;
                      setActiveVariantType(unit);
                      setVariantLabel('');
                    }
                  }}
                  placeholder="Variant type / unit (e.g. Liter, Size, Kg, GB)"
                  className="flex-1 px-3 py-2 text-xs bg-white border border-[#e7e4dc] rounded-lg focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const unit = variantLabel.trim();
                    if (!unit) return;
                    setActiveVariantType(unit);
                    setVariantLabel('');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#232f3e] hover:bg-[#131921] text-[#febd69] text-xs font-bold shrink-0"
                >
                  + Add Type
                </button>
              </div>
              {activeVariantType && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold">
                    Unit / Type: {activeVariantType}
                    <button
                      type="button"
                      onClick={() => setActiveVariantType('')}
                      className="text-emerald-900 hover:text-rose-700 font-black ml-0.5"
                      aria-label="Clear variant type"
                    >
                      ×
                    </button>
                  </span>
                  <span className="text-[11px] text-[#565959]">
                    Now add values below (e.g. 5, 7, 9 → saves as 5 {activeVariantType}, 7 {activeVariantType}...)
                  </span>
                </div>
              )}
            </div>

            {/* Step 2: Variant Values + Per-Variant Quantity (e.g. L: 3, XL: 5, XXL: 9 or 5 Litre: 4) */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={customSizeInput}
                onChange={(e) => setCustomSizeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const rawVal = customSizeInput.trim();
                    if (!rawVal) return;
                    const entry = activeVariantType
                      ? `${rawVal} ${activeVariantType}`
                      : rawVal;
                    const qty = Math.max(0, Math.floor(Number(variantQtyInput) || 0));
                    if (!sizes.some((s) => s.toLowerCase() === entry.toLowerCase())) {
                      const nextVS = [...variantStock, { label: entry, stock: qty }];
                      setSizes((prev) => [...prev, entry]);
                      setVariantStock(nextVS);
                      const sum = nextVS.reduce((a, b) => a + b.stock, 0);
                      setForm((prev) => ({ ...prev, stock: String(sum) }));
                    }
                    setCustomSizeInput('');
                    setVariantQtyInput('1');
                  }
                }}
                placeholder={
                  activeVariantType
                    ? `Value (e.g. 5, 7, 9 → 5 ${activeVariantType})`
                    : 'Value (e.g. L, XL, XXL, 500 ml)'
                }
                className="flex-1 px-3 py-2 text-xs bg-white border border-[#e7e4dc] rounded-lg focus:outline-none focus:border-[#111111]"
              />
              <input
                type="number"
                min="0"
                value={variantQtyInput}
                onChange={(e) => setVariantQtyInput(e.target.value)}
                placeholder="Qty"
                title="Stock quantity for this variant"
                className="sm:w-20 px-3 py-2 text-xs bg-white border border-[#e7e4dc] rounded-lg font-bold text-center focus:outline-none focus:border-[#111111]"
              />
              <button
                type="button"
                onClick={() => {
                  const rawVal = customSizeInput.trim();
                  if (!rawVal) return;
                  const entry = activeVariantType
                    ? `${rawVal} ${activeVariantType}`
                    : rawVal;
                  const qty = Math.max(0, Math.floor(Number(variantQtyInput) || 0));
                  if (!sizes.some((s) => s.toLowerCase() === entry.toLowerCase())) {
                    const nextVS = [...variantStock, { label: entry, stock: qty }];
                    setSizes((prev) => [...prev, entry]);
                    setVariantStock(nextVS);
                    const sum = nextVS.reduce((a, b) => a + b.stock, 0);
                    setForm((prev) => ({ ...prev, stock: String(sum) }));
                  }
                  setCustomSizeInput('');
                  setVariantQtyInput('1');
                }}
                className="px-4 py-2 rounded-lg bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-[#131921] text-xs font-bold shrink-0"
              >
                + Add Variant
              </button>
            </div>

            {sizes.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {sizes.map((sz) => {
                    const vs = variantStock.find((v) => v.label === sz);
                    const qty = vs ? vs.stock : 0;
                    const updateQty = (nextQty) => {
                      const clean = Math.max(0, Math.floor(Number(nextQty) || 0));
                      const nextVS = variantStock.some((v) => v.label === sz)
                        ? variantStock.map((v) => (v.label === sz ? { ...v, stock: clean } : v))
                        : [...variantStock, { label: sz, stock: clean }];
                      setVariantStock(nextVS);
                      const sum = nextVS
                        .filter((v) => sizes.includes(v.label))
                        .reduce((a, b) => a + b.stock, 0);
                      setForm((prev) => ({ ...prev, stock: String(sum) }));
                    };
                    return (
                      <div
                        key={sz}
                        className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-lg bg-[#232f3e] text-[#febd69] text-xs font-bold"
                      >
                        <span>{sz}</span>
                        <div className="inline-flex items-center gap-1 bg-white/15 rounded px-1 py-0.5 ml-1">
                          <button
                            type="button"
                            onClick={() => updateQty(qty - 1)}
                            className="px-1 text-white hover:text-[#ffd814] leading-none"
                            aria-label={`Decrease quantity for ${sz}`}
                          >
                            -
                          </button>
                          <span className="min-w-[18px] text-center text-white text-[11px]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(qty + 1)}
                            className="px-1 text-white hover:text-[#ffd814] leading-none"
                            aria-label={`Increase quantity for ${sz}`}
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const nextSizes = sizes.filter((x) => x !== sz);
                            const nextVS = variantStock.filter((v) => v.label !== sz);
                            setSizes(nextSizes);
                            setVariantStock(nextVS);
                            const sum = nextVS.reduce((a, b) => a + b.stock, 0);
                            setForm((prev) => ({ ...prev, stock: String(sum) }));
                          }}
                          className="text-white/80 hover:text-rose-300 leading-none ml-0.5"
                          aria-label={`Remove size ${sz}`}
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] text-[#565959]">
                  Total stock auto-calculated from variants:{' '}
                  <strong className="text-[#131921]">
                    {variantStock
                      .filter((v) => sizes.includes(v.label))
                      .reduce((a, b) => a + b.stock, 0)}
                  </strong>
                </p>
              </div>
            )}
          </div>

          {/* Featured checkbox */}
          <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#faf9f6] border border-[#e7e4dc] cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              className="h-4 w-4 accent-[#111111] rounded"
            />
            <div>
              <p className="text-sm font-semibold text-[#111111]">Feature on homepage</p>
              <p className="text-xs text-[#66635c]">Highlight this product in the Featured Essentials showcase</p>
            </div>
          </label>

          {/* Footer actions */}
          <div className="flex justify-end gap-3 pt-3 border-t border-[#e7e4dc]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[#e7e4dc] text-sm font-semibold text-[#111111] hover:bg-[#faf9f6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#b45309] disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Saving...'
                : isEditing
                ? 'Save Changes'
                : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductFormModal;
