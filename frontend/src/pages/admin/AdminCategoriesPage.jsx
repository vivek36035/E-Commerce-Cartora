import { useEffect, useState } from 'react';
import { Plus, Trash2, Tag } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { PRODUCT_CATEGORIES } from '../../utils/format';

const AdminCategoriesPage = () => {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [existingNames, setExistingNames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadCategories = async () => {
    try {
      const [dbRes, prodRes] = await Promise.all([
        api.get('/categories'),
        api.get('/products/categories').catch(() => ({ data: { categories: [] } })),
      ]);
      const dbCats = dbRes.data.categories || [];
      setCategories(dbCats);

      let hidden = [];
      try {
        hidden = JSON.parse(localStorage.getItem('cartora_hidden_categories') || '[]');
      } catch {
        hidden = [];
      }
      const hiddenSet = new Set(hidden.map((h) => String(h).toLowerCase()));
      const seen = new Set(dbCats.map((c) => c.name.toLowerCase()));
      const mergedExisting = [];
      const addIfNew = (item) => {
        const clean = String(typeof item === 'object' ? item?.name || '' : item || '').trim();
        if (!clean) return;
        const key = clean.toLowerCase();
        if (seen.has(key) || hiddenSet.has(key)) return;
        seen.add(key);
        mergedExisting.push(clean);
      };
      PRODUCT_CATEGORIES.forEach(addIfNew);
      (prodRes.data?.categories || []).forEach(addIfNew);
      mergedExisting.sort((a, b) => a.localeCompare(b));
      setExistingNames(mergedExisting);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter a category name.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/categories', {
        name: name.trim(),
        description: description.trim(),
      });
      setCategories((prev) =>
        [...prev, data.category].sort((a, b) => a.name.localeCompare(b.name))
      );
      setExistingNames((prev) =>
        prev.filter((n) => n.toLowerCase() !== data.category.name.toLowerCase())
      );
      setName('');
      setDescription('');
      showToast(`Category "${data.category.name}" added!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.delete(`/categories/${cat._id}`);
      setCategories((prev) => prev.filter((c) => c._id !== cat._id));
      showToast(`Category "${cat.name}" deleted`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteDefault = (catName) => {
    if (!window.confirm(`Remove category "${catName}" from the list?`)) return;
    setExistingNames((prev) => prev.filter((n) => n !== catName));
    try {
      const hidden = JSON.parse(localStorage.getItem('cartora_hidden_categories') || '[]');
      if (!hidden.includes(catName)) {
        localStorage.setItem('cartora_hidden_categories', JSON.stringify([...hidden, catName]));
      }
    } catch {
      // ignore storage errors
    }
    showToast(`Category "${catName}" removed`);
  };

  return (
    <AdminLayout
      title="Categories"
      subtitle="Add and manage product categories. Categories added here appear automatically when adding products."
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Add Category Form */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-[#e7e4dc] p-6 shadow-xs">
            <h2 className="text-lg font-bold text-[#111111] mb-4 flex items-center gap-2">
              <Plus className="h-5 w-5 text-[#b45309]" />
              Add New Category
            </h2>

            {error && (
              <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800">
                {error}
              </div>
            )}

            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Footwear, Gaming, Beauty"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#66635c] mb-1">
                  Description (Optional)
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description for this category..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#e7e4dc] rounded-xl focus:outline-none focus:bg-white focus:border-[#111111]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#111111] hover:bg-[#b45309] text-white text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                {submitting ? 'Adding...' : 'Add Category'}
              </button>
            </form>
          </div>
        </div>

        {/* Category List */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl border border-[#e7e4dc] overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-[#e7e4dc] flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#111111]">
                All Categories ({categories.length + existingNames.length})
              </h2>
            </div>

            {loading ? (
              <div className="p-8">
                <LoadingSpinner label="Loading categories..." />
              </div>
            ) : categories.length === 0 && existingNames.length === 0 ? (
              <div className="p-10 text-center text-[#66635c]">
                <Tag className="h-8 w-8 mx-auto mb-2 text-[#bdb8ad]" />
                <p className="text-sm font-medium">No categories available yet.</p>
                <p className="text-xs mt-1">
                  Use the form on the left to add a category. It will appear in the Add Product dropdown right away.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#f0ede6]">
                {[
                  ...categories.map((cat) => ({ id: cat._id, name: cat.name, description: cat.description, isDb: true, raw: cat })),
                  ...existingNames.map((catName) => ({ id: `existing-${catName}`, name: catName, description: '', isDb: false, raw: catName })),
                ]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((item) => (
                    <li
                      key={item.id}
                      className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-amber-50/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111111] flex items-center gap-2.5">
                          <Tag className="h-4 w-4 text-[#b45309] shrink-0" />
                          <span className="truncate">{item.name}</span>
                        </p>
                        {item.description && (
                          <p className="text-xs text-[#66635c] mt-0.5 pl-6 truncate">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => (item.isDb ? handleDelete(item.raw) : handleDeleteDefault(item.raw))}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                        aria-label={`Delete ${item.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminCategoriesPage;
