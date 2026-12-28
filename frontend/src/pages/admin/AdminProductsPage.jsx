import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Star } from 'lucide-react';
import api from '../../api/axios';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import ProductFormModal from '../../components/ProductFormModal';
import { useToast } from '../../context/ToastContext';
import {
  formatPrice,
  getFallbackImage,
  PRODUCT_CATEGORIES,
  resolveImageUrl,
} from '../../utils/format';

const AdminProductsPage = () => {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '100', sort: 'newest' });
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'All') params.set('category', category);
      const { data } = await api.get(`/products?${params.toString()}`);
      setProducts(data.products || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, category, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadProducts, 200);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  const openCreate = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This action cannot be undone.`)) {
      return;
    }
    setDeletingId(product._id);
    try {
      await api.delete(`/products/${product._id}`);
      showToast('Product deleted');
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminLayout
      title="Products Catalog"
      subtitle={`${products.length} product(s) shown · Add, edit, upload images, and manage inventory.`}
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#b45309] transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      }
    >
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#66635c] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name or brand..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#e7e4dc] rounded-full focus:outline-none focus:border-[#111111]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-4 py-2.5 text-sm bg-white border border-[#e7e4dc] rounded-full focus:outline-none focus:border-[#111111] font-medium"
        >
          <option value="All">All Categories</option>
          {PRODUCT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#e7e4dc] rounded-3xl overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading catalog..." />
        ) : products.length === 0 ? (
          <div className="p-14 text-center">
            <p className="text-base font-semibold text-[#111111] mb-1">No products found</p>
            <p className="text-sm text-[#66635c] mb-5">
              Start building your store by adding your first product.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#faf9f6] border-b border-[#e7e4dc] text-[11px] uppercase tracking-wider text-[#66635c]">
                <tr>
                  <th className="px-6 py-3.5 font-semibold">Product</th>
                  <th className="px-4 py-3.5 font-semibold">Category</th>
                  <th className="px-4 py-3.5 font-semibold">Price</th>
                  <th className="px-4 py-3.5 font-semibold">Stock</th>
                  <th className="px-4 py-3.5 font-semibold">Featured</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ede6]">
                {products.map((product) => (
                  <tr key={product._id} className="hover:bg-[#faf9f6]/60 transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3.5 min-w-[240px]">
                        <img
                          src={resolveImageUrl(product.image)}
                          alt={product.name}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = getFallbackImage(product.category);
                          }}
                          className="h-12 w-12 rounded-xl object-cover bg-[#f2f0ea] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#111111] truncate max-w-[260px]">
                            {product.name}
                          </p>
                          <p className="text-xs text-[#66635c] truncate">
                            {product.brand || 'Cartora'}
                            {product.sku ? ` · ${product.sku}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-[#f2f0ea] text-[#111111] text-xs font-medium whitespace-nowrap">
                        {product.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-[#111111] whitespace-nowrap">
                      {formatPrice(product.price)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                            product.stock === 0
                              ? 'bg-rose-50 text-rose-700'
                              : product.stock <= 5
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {product.stock === 0 ? 'Out of stock' : `${product.stock} units`}
                        </span>
                        {Array.isArray(product.variantStock) && product.variantStock.length > 0 && (
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {product.variantStock.map((vs) => (
                              <span
                                key={vs.label}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                  vs.stock <= 0
                                    ? 'bg-rose-50 text-rose-700 border-rose-200 line-through'
                                    : vs.stock <= 5
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-slate-50 text-[#1F2937] border-gray-200'
                                }`}
                              >
                                {vs.label}: {vs.stock}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {product.featured ? (
                        <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                      ) : (
                        <span className="text-xs text-[#a8a49a]">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(product)}
                          className="p-2 rounded-lg text-[#66635c] hover:text-[#111111] hover:bg-[#f2f0ea] transition-colors"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === product._id}
                          onClick={() => handleDelete(product)}
                          className="p-2 rounded-lg text-[#66635c] hover:text-rose-700 hover:bg-rose-50 disabled:opacity-40 transition-colors"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ProductFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        product={editingProduct}
        onSaved={() => loadProducts()}
      />
    </AdminLayout>
  );
};

export default AdminProductsPage;
