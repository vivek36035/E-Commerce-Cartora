import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { PRODUCT_CATEGORIES } from '../utils/format';

const ShopPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const category = searchParams.get('category') || 'All';
  const sort = searchParams.get('sort') || 'newest';
  const urlSearch = searchParams.get('search') || '';
  const [searchInput, setSearchInput] = useState(urlSearch);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (urlSearch.trim()) params.set('search', urlSearch.trim());
      if (category && category !== 'All') params.set('category', category);
      if (sort) params.set('sort', sort);
      params.set('limit', '48');

      const { data } = await api.get(`/products?${params.toString()}`);
      setProducts(data.products || []);
      setTotal(data.pagination?.total ?? (data.products?.length || 0));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [category, sort, urlSearch]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('search', searchInput.trim());
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const categories = ['All', ...PRODUCT_CATEGORIES];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#e7e4dc]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#b45309] mb-1">
            Catalog
          </p>
          <h1 className="text-4xl font-serif text-[#111111]">
            {category === 'All' ? 'All Products' : category}
          </h1>
          <p className="text-sm text-[#66635c] mt-1">
            Showing {total} {total === 1 ? 'item' : 'items'}
            {urlSearch ? ` matching "${urlSearch}"` : ''}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="h-4 w-4 text-[#66635c] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, brand..."
              className="w-full sm:w-64 pl-10 pr-8 py-2.5 text-sm bg-white border border-[#e7e4dc] rounded-full focus:outline-none focus:border-[#111111]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  updateParam('search', '');
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8e8a80] hover:text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>

          <div className="relative flex items-center">
            <SlidersHorizontal className="h-4 w-4 text-[#66635c] absolute left-3.5 pointer-events-none" />
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="w-full sm:w-auto pl-10 pr-8 py-2.5 text-sm bg-white border border-[#e7e4dc] rounded-full focus:outline-none focus:border-[#111111] font-medium"
            >
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto py-6">
        {categories.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => updateParam('category', cat)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                active
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-[#66635c] border-[#e7e4dc] hover:border-[#111111] hover:text-[#111111]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Grid */}
      {loading ? (
        <LoadingSpinner label="Fetching products..." />
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-rose-800">{error}</p>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-[#e7e4dc] rounded-3xl p-14 text-center">
          <h3 className="text-xl font-semibold text-[#111111] mb-2">No products found</h3>
          <p className="text-sm text-[#66635c] mb-6">
            Try adjusting your search query or switching categories.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-6 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#2a2a2a] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ShopPage;
