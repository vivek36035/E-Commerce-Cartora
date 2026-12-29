import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, ChevronDown } from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { PRODUCT_CATEGORIES } from '../utils/format';

const PRICE_PRESETS = [
  { label: 'Under ₹500', min: '', max: '500' },
  { label: '₹500 – ₹1,500', min: '500', max: '1500' },
  { label: '₹1,500 – ₹5,000', min: '1500', max: '5000' },
  { label: '₹5,000+', min: '5000', max: '' },
];

const ShopPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [facets, setFacets] = useState({ brands: [], sizes: [] });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [openSections, setOpenSections] = useState({
    size: false,
    brand: false,
    price: false,
    stock: false,
  });

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const category = searchParams.get('category') || 'All';
  const sort = searchParams.get('sort') || 'newest';
  const urlSearch = searchParams.get('search') || '';
  const selectedBrands = (searchParams.get('brand') || '').split(',').filter(Boolean);
  const selectedSizes = (searchParams.get('size') || '').split(',').filter(Boolean);
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStockOnly = searchParams.get('inStock') === 'true';

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [minInput, setMinInput] = useState(minPrice);
  const [maxInput, setMaxInput] = useState(maxPrice);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    setMinInput(minPrice);
    setMaxInput(maxPrice);
  }, [minPrice, maxPrice]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (urlSearch.trim()) params.set('search', urlSearch.trim());
      if (category && category !== 'All') params.set('category', category);
      if (selectedBrands.length > 0) params.set('brand', selectedBrands.join(','));
      if (selectedSizes.length > 0) params.set('size', selectedSizes.join(','));
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (inStockOnly) params.set('inStock', 'true');
      if (sort) params.set('sort', sort);
      params.set('limit', '48');

      const { data } = await api.get(`/products?${params.toString()}`);
      setProducts(data.products || []);
      setFacets(data.facets || { brands: [], sizes: [] });
      setTotal(data.pagination?.total ?? (data.products?.length || 0));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [
    category,
    sort,
    urlSearch,
    searchParams.get('brand'),
    searchParams.get('size'),
    minPrice,
    maxPrice,
    inStockOnly,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const toggleMultiParam = (key, value) => {
    const current = (searchParams.get(key) || '').split(',').filter(Boolean);
    const exists = current.some((x) => x.toLowerCase() === value.toLowerCase());
    const updated = exists
      ? current.filter((x) => x.toLowerCase() !== value.toLowerCase())
      : [...current, value];
    updateParam(key, updated.join(','));
  };

  const applyPriceRange = (minVal, maxVal) => {
    const next = new URLSearchParams(searchParams);
    if (minVal) next.set('minPrice', minVal);
    else next.delete('minPrice');
    if (maxVal) next.set('maxPrice', maxVal);
    else next.delete('maxPrice');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('search', searchInput.trim());
  };

  const clearFilters = () => {
    setSearchInput('');
    setMinInput('');
    setMaxInput('');
    setSearchParams({});
  };

  const activeFilterCount =
    selectedBrands.length +
    selectedSizes.length +
    (minPrice || maxPrice ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  const categories = ['All', ...PRODUCT_CATEGORIES];

  const renderFilterPanel = () => (
    <div className="bg-white border border-[#93c5fd] rounded-2xl overflow-hidden shadow-xs divide-y divide-gray-200">
      <div className="px-4 py-3.5 flex items-center justify-between bg-[#ffd814]/25">
        <h2 className="text-sm font-extrabold text-[#131921] flex items-center gap-1.5">
          <SlidersHorizontal className="h-4 w-4 text-[#b45309]" />
          Filters
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#ffd814] text-[#131921] text-[10px] font-black">
              {activeFilterCount}
            </span>
          )}
        </h2>
        {(activeFilterCount > 0 || category !== 'All' || urlSearch) && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-bold text-[#007185] hover:underline"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Size / Variant Accordion (strictly shows only products with that size in stock!) */}
      {facets.sizes.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => toggleSection('size')}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1F2937] hover:bg-amber-50/40"
          >
            <span>
              Size / Variant{selectedSizes.length > 0 ? ` (${selectedSizes.length})` : ''}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#565959] transition-transform ${
                openSections.size ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openSections.size && (
            <div className="px-4 pb-3.5 space-y-2">
              <p className="text-[11px] font-medium text-emerald-700">
                Showing in-stock variants only
              </p>
              <div className="flex flex-wrap gap-1.5">
                {facets.sizes.map((sz) => {
                  const active = selectedSizes.some((x) => x.toLowerCase() === sz.toLowerCase());
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleMultiParam('size', sz)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                        active
                          ? 'bg-[#131921] text-[#ffd814] border-[#131921]'
                          : 'bg-[#faf9f6] text-[#1F2937] border-gray-300 hover:border-[#131921]'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Brand Accordion */}
      {facets.brands.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => toggleSection('brand')}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1F2937] hover:bg-amber-50/40"
          >
            <span>
              Brand{selectedBrands.length > 0 ? ` (${selectedBrands.length})` : ''}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#565959] transition-transform ${
                openSections.brand ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openSections.brand && (
            <div className="px-4 pb-3.5 space-y-1.5 max-h-48 overflow-y-auto">
              {facets.brands.map((br) => {
                const checked = selectedBrands.some((x) => x.toLowerCase() === br.toLowerCase());
                return (
                  <label
                    key={br}
                    className="flex items-center gap-2 text-xs font-semibold text-[#1F2937] cursor-pointer hover:text-[#007185]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMultiParam('brand', br)}
                      className="rounded border-gray-400 accent-[#131921]"
                    />
                    <span className="truncate">{br}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Price Accordion */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection('price')}
          className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1F2937] hover:bg-amber-50/40"
        >
          <span>
            Price (₹){minPrice || maxPrice ? ' •' : ''}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[#565959] transition-transform ${
              openSections.price ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openSections.price && (
          <div className="px-4 pb-3.5 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {PRICE_PRESETS.map((preset) => {
                const active = minPrice === preset.min && maxPrice === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPriceRange(preset.min, preset.max)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                      active
                        ? 'bg-[#ffd814] text-[#131921] border-[#fcd200]'
                        : 'bg-[#faf9f6] text-[#565959] border-gray-300 hover:border-[#131921]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min="0"
                placeholder="Min"
                value={minInput}
                onChange={(e) => setMinInput(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#faf9f6] border border-gray-300 rounded-lg focus:outline-none focus:border-[#131921]"
              />
              <span className="text-xs text-[#565959]">–</span>
              <input
                type="number"
                min="0"
                placeholder="Max"
                value={maxInput}
                onChange={(e) => setMaxInput(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#faf9f6] border border-gray-300 rounded-lg focus:outline-none focus:border-[#131921]"
              />
              <button
                type="button"
                onClick={() => applyPriceRange(minInput, maxInput)}
                className="px-3 py-1.5 rounded-lg bg-[#131921] text-[#ffd814] text-xs font-bold shrink-0"
              >
                Go
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Availability Accordion */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection('stock')}
          className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1F2937] hover:bg-amber-50/40"
        >
          <span>Availability{inStockOnly ? ' (1)' : ''}</span>
          <ChevronDown
            className={`h-4 w-4 text-[#565959] transition-transform ${
              openSections.stock ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openSections.stock && (
          <div className="px-4 pb-3.5">
            <label className="flex items-center gap-2 text-xs font-bold text-[#1F2937] cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
                className="rounded border-gray-400 accent-emerald-600"
              />
              Show In Stock Only
            </label>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="w-full px-3 sm:px-5 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#93c5fd]/60">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#b45309] mb-1">
            Catalog
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#111111]">
            {category === 'All' ? 'All Products' : category}
          </h1>
          <p className="text-sm text-[#565959] mt-1">
            Showing {total} {total === 1 ? 'item' : 'items'}
            {urlSearch ? ` matching "${urlSearch}"` : ''}
            {selectedSizes.length > 0 ? ` · Size: ${selectedSizes.join(', ')}` : ''}
            {selectedBrands.length > 0 ? ` · Brand: ${selectedBrands.join(', ')}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-stretch sm:items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:flex-initial">
            <Search className="h-4 w-4 text-[#66635c] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, brand, size..."
              className="w-full sm:w-64 pl-10 pr-8 py-2.5 text-sm bg-white border border-[#93c5fd] rounded-full focus:outline-none focus:border-[#111111]"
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

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold bg-[#ffd814] text-[#131921] rounded-full"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>

          <div className="relative flex items-center">
            <SlidersHorizontal className="h-4 w-4 text-[#66635c] absolute left-3.5 pointer-events-none" />
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="w-full sm:w-auto pl-10 pr-8 py-2.5 text-sm bg-white border border-[#93c5fd] rounded-full focus:outline-none focus:border-[#111111] font-medium"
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

      {/* Category Filter Pills — hidden after searching so Filters sidebar stays front & center */}
      {!urlSearch ? (
        <div className="flex items-center gap-2 overflow-x-auto py-4">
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
      ) : (
        <div className="h-5" />
      )}

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && <div className="lg:hidden mb-4">{renderFilterPanel()}</div>}

      {/* Flipkart-style Sidebar + Product Grid */}
      <div className="grid lg:grid-cols-[260px_1fr] gap-5 items-start">
        <aside className="hidden lg:block sticky top-20">{renderFilterPanel()}</aside>

        <div>
          {loading ? (
            <LoadingSpinner label="Fetching products..." />
          ) : error ? (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center">
              <p className="text-sm font-medium text-rose-800">{error}</p>
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white border border-[#93c5fd] rounded-3xl p-14 text-center">
              <h3 className="text-xl font-semibold text-[#111111] mb-2">No products found</h3>
              <p className="text-sm text-[#66635c] mb-6">
                {selectedSizes.length > 0
                  ? `No products currently have size "${selectedSizes.join(', ')}" in stock.`
                  : 'Try adjusting your search query or filters.'}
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
            <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3 sm:gap-4">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShopPage;
