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
  const [customCategory, setCustomCategory] = useState('');
  const [availableCategories, setAvailableCategories] = useState(PRODUCT_CATEGORIES);
  const [imageMode, setImageMode] = useState('url'); // 'url' | 'file'
  const [imageFile, setImageFile] = useState(null);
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
        setPreviewUrl(resolveImageUrl(product.image || ''));
        setImageMode('url');
      } else {
        setForm({ ...initialForm, brand: 'Cartora' });
        setCustomCategory('');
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
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      return;
    }
    setError('');
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.description.trim()) {
      setError('Product name and description are required.');
      return;
    }
    if (!imageFile && !form.imageUrl.trim()) {
      setError('Please upload a product image or provide an image URL.');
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
      fd.append('stock', form.stock);
      fd.append('featured', String(form.featured));

      if (imageMode === 'file' && imageFile) {
        fd.append('image', imageFile);
      } else {
        fd.append('imageUrl', form.imageUrl.trim());
      }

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
      <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-[#e7e4dc]">
        <div className="sticky top-0 bg-white px-6 py-4 border-b border-[#e7e4dc] flex items-center justify-between z-10">
          <div>
            <h2 className="text-xl font-serif text-[#111111]">
              {isEditing ? 'Edit Product' : 'Add New Product'}
            </h2>
            <p className="text-xs text-[#66635c]">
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
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                placeholder="25"
                className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
              />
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
                <input
                  type="text"
                  required
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Enter new category name (e.g. Gaming, Beauty)"
                  className="mt-2 w-full px-3.5 py-2 text-sm bg-white border border-[#111111]/40 rounded-xl focus:outline-none focus:border-[#111111]"
                />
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

          {/* Image Upload or URL */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c]">
                Product Image *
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
                  Image URL
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode('file')}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    imageMode === 'file' ? 'bg-[#111111] text-white' : 'text-[#66635c]'
                  }`}
                >
                  <Upload className="h-3 w-3" />
                  Upload File
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="flex-1 w-full">
                {imageMode === 'url' ? (
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
                  />
                ) : (
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#d8d3c8] rounded-xl p-5 bg-[#faf9f6] hover:border-[#111111] cursor-pointer transition-colors text-center">
                    <Upload className="h-5 w-5 text-[#66635c] mb-1.5" />
                    <span className="text-xs font-semibold text-[#111111]">
                      {imageFile ? imageFile.name : 'Click to upload JPG, PNG, or WEBP'}
                    </span>
                    <span className="text-[11px] text-[#8e8a80] mt-0.5">Maximum file size 5 MB</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <div className="h-24 w-24 rounded-xl border border-[#e7e4dc] bg-[#f2f0ea] overflow-hidden shrink-0 flex items-center justify-center">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Preview"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getFallbackImage('Preview');
                    }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-6 w-6 text-[#a8a49a]" />
                )}
              </div>
            </div>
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
