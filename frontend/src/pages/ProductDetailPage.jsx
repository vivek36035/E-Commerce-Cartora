import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  Plus,
  Minus,
  ShoppingBag,
  ShieldCheck,
  Truck,
  CheckCircle2,
  Camera,
  ThumbsUp,
  Trash2,
  X,
  Heart,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import CameraModal from '../components/CameraModal';
import PriceHistoryChart from '../components/PriceHistoryChart';
import ProductCard from '../components/ProductCard';
import { formatDate, formatPrice, getFallbackImage, resolveImageUrl } from '../utils/format';

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();
  const { items: cartItems, addToCart, setDrawerOpen, freeShippingThreshold = 1999 } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [activeImage, setActiveImage] = useState('');
  const [isHoveringGallery, setIsHoveringGallery] = useState(false);
  const [showPriceHistory, setShowPriceHistory] = useState(false);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review state
  const [canReview, setCanReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [canAddMedia, setCanAddMedia] = useState(false);
  const [myReviewIds, setMyReviewIds] = useState([]);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');
  const [editExistingPhotos, setEditExistingPhotos] = useState([]);
  const [editExistingVideos, setEditExistingVideos] = useState([]);
  const [editPhotos, setEditPhotos] = useState([]);
  const [editVideos, setEditVideos] = useState([]);
  const [editBusy, setEditBusy] = useState(false);
  const [cameraState, setCameraState] = useState({ open: false, mode: 'photo', target: 'new' });
  const [reviewFilter, setReviewFilter] = useState('all'); // 'all' | 'media' | '5'..'1'
  const [reviewSort, setReviewSort] = useState('newest'); // 'newest' | 'highest' | 'lowest' | 'helpful'
  const [lightboxUrl, setLightboxUrl] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewPhotos, setReviewPhotos] = useState([]);
  const [reviewVideos, setReviewVideos] = useState([]);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/products/${id}`);
        setProduct(data.product);
        const gallery =
          Array.isArray(data.product?.images) && data.product.images.length > 0
            ? data.product.images
            : data.product?.image
            ? [data.product.image]
            : [];
        setActiveImage(gallery[0] || '');
        setSelectedSize(data.product?.sizes?.[0] || '');

        // Load STRICT related products (same product type only — never unrelated items!)
        try {
          const current = data.product;
          const currentId = current?._id;
          const cat = current?.category;
          const stopWords = new Set([
            'the', 'and', 'for', 'with', 'new', 'pro', 'plus', 'max', 'mini', 'lite',
            'series', 'edition', 'classic', 'modern', 'smart', 'portable', 'wireless',
            'studio', 'analog', 'digital', 'instant', 'minimalist', 'sculpted', 'heritage',
            'botanical', 'single', 'pack', 'set', 'size', 'free', 'men', 'women', 'kids',
            'by', 'in', 'of', 'to', 'on', 'at', 'a', 'an', 'stone', 'sand', 'black', 'white',
            'red', 'blue', 'green', 'gold', 'silver', 'brown', 'grey', 'gray', 'pink',
            'cotton', 'leather', 'knit', 'linen', 'merino', 'ceramic', 'steel', 'metal',
          ]);
          const extractKeywords = (str = '') =>
            String(str)
              .toLowerCase()
              .replace(/[^a-z0-9\s]/g, ' ')
              .split(/\s+/)
              .map((w) => (w.length > 3 ? w.replace(/(es|s)$/i, '') : w))
              .filter((w) => w.length >= 3 && !stopWords.has(w) && !/^\d+$/.test(w));

          const keywords = extractKeywords(current?.name);

          // Search across all store products so e.g. "Smart Watch" (Electronics) ALSO finds "Wristwatch" (Accessories)
          const allRes = await api.get('/products?limit=100');
          const candidates = (allRes.data?.products || []).filter((p) => p._id !== currentId);

          const typeMatches = keywords.length > 0
            ? candidates.filter((p) => {
                const hay = String(p.name || '').toLowerCase();
                return keywords.some((kw) => hay.includes(kw));
              })
            : [];

          // Fallback ONLY if no name keyword exists: same exact category (never random other categories)
          const finalRelated =
            typeMatches.length > 0
              ? typeMatches
              : keywords.length === 0 && cat
              ? candidates.filter((p) => p.category === cat)
              : [];

          setRelatedProducts(finalRelated.slice(0, 8));
        } catch {
          setRelatedProducts([]);
        }

        if (isAuthenticated) {
          try {
            const revCheck = await api.get(`/products/${id}/can-review`);
            setCanReview(Boolean(revCheck.data?.canReview));
            setHasReviewed(Boolean(revCheck.data?.hasReviewed));
            setCanAddMedia(Boolean(revCheck.data?.canAddMedia));
            setMyReviewIds(revCheck.data?.myReviewIds || []);
          } catch {
            setCanReview(false);
            setHasReviewed(false);
            setCanAddMedia(false);
            setMyReviewIds([]);
          }
        } else {
          setCanReview(false);
          setHasReviewed(false);
          setCanAddMedia(false);
          setMyReviewIds([]);
        }

        if (window.location.hash === '#reviews') {
          setTimeout(() => {
            document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' });
          }, 150);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [id, isAuthenticated]);

  // Auto-scroll product photos when cursor is NOT hovering on the product gallery
  useEffect(() => {
    if (!product || isHoveringGallery) return;
    const gallery =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.image
        ? [product.image]
        : [];
    if (gallery.length <= 1) return;

    const timer = setInterval(() => {
      setActiveImage((prev) => {
        const idx = gallery.indexOf(prev);
        const nextIdx = idx === -1 ? 1 : (idx + 1) % gallery.length;
        return gallery[nextIdx];
      });
    }, 2800);

    return () => clearInterval(timer);
  }, [product, isHoveringGallery]);

  if (loading) return <LoadingSpinner fullScreen label="Loading product details..." />;

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-serif text-[#111111] mb-2">Product Not Found</h2>
        <p className="text-sm text-[#66635c] mb-6">{error || 'This item may have been removed.'}</p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Shop
        </Link>
      </div>
    );
  }

  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;
  const variantStockList = Array.isArray(product.variantStock) ? product.variantStock : [];
  const selectedVariantObj =
    selectedSize && variantStockList.length > 0
      ? variantStockList.find((v) => v.label.toLowerCase() === selectedSize.toLowerCase())
      : null;
  const activeStock = selectedVariantObj ? Number(selectedVariantObj.stock) : Number(product.stock || 0);
  const outOfStock = activeStock <= 0;

  // Always compute REAL rating, count, photos & videos from actual customer reviews
  const allReviews = Array.isArray(product.reviews) ? product.reviews : [];
  const actualReviewCount = allReviews.length;
  const actualRating =
    actualReviewCount > 0
      ? allReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / actualReviewCount
      : 0;
  const allReviewPhotos = allReviews.flatMap((r) =>
    (r.photos || []).map((url) => ({ url, name: r.name }))
  );
  const allReviewVideos = allReviews.flatMap((r) =>
    (r.videos || []).map((url) => ({ url, name: r.name }))
  );

  const handleAdd = () => {
    const hasSizes = product.sizes?.length > 0;
    if (hasSizes && !selectedSize) {
      showToast('Please select a size first', 'error');
      return;
    }
    if (activeStock <= 0) {
      showToast('This variant is out of stock', 'error');
      return;
    }
    const inCartQty =
      cartItems.find(
        (i) => i._id === product._id && (i.selectedSize || '') === (selectedSize || '')
      )?.quantity || 0;
    const clampedQty = Math.min(activeStock, Math.max(1, quantity));
    if (inCartQty + clampedQty > activeStock) {
      showToast(
        `Only ${activeStock} left${selectedSize ? ` for ${selectedSize}` : ''} (${inCartQty} already in your bag).`,
        'error'
      );
      return;
    }
    const added = addToCart({ ...product, stock: activeStock }, clampedQty, selectedSize);
    if (!added) return;
    showToast(
      `Added ${clampedQty} × ${product.name}${selectedSize ? ` (${selectedSize})` : ''} to your bag`
    );
    setDrawerOpen(true);
  };

  const handleBuyNow = () => {
    const hasSizes = product.sizes?.length > 0;
    if (hasSizes && !selectedSize) {
      showToast('Please select a size first', 'error');
      return;
    }
    const added = addToCart({ ...product, stock: activeStock }, quantity, selectedSize);
    if (!added) return;
    navigate('/checkout');
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-6 py-5">
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#66635c] hover:text-[#111111] mb-5 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Flipkart-style Multi-Image Gallery (sticky on desktop so left side stays balanced) */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
          {(() => {
            const gallery =
              Array.isArray(product.images) && product.images.length > 0
                ? product.images
                : product.image
                ? [product.image]
                : [];
            const shown = activeImage || gallery[0] || product.image;
            return (
              <div
                className="space-y-3"
                onMouseEnter={() => setIsHoveringGallery(true)}
                onMouseLeave={() => setIsHoveringGallery(false)}
              >
                <div className="relative w-full h-[320px] sm:h-[400px] lg:h-[440px] rounded-2xl overflow-hidden bg-white border border-[#e7e4dc] shadow-sm flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    aria-label={isWishlisted(product._id) ? 'Remove from favourites' : 'Add to favourites'}
                    className="absolute top-3 right-3 z-10 h-10 w-10 rounded-full bg-white border border-[#e5e7eb] shadow-md flex items-center justify-center hover:scale-110 transition-transform"
                  >
                    <Heart
                      className={`h-5 w-5 ${
                        isWishlisted(product._id)
                          ? 'fill-rose-500 text-rose-500'
                          : 'text-[#565959]'
                      }`}
                    />
                  </button>
                  <img
                    key={shown}
                    src={resolveImageUrl(shown)}
                    alt={product.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getFallbackImage(product.category);
                    }}
                    className="animate-gallery-fade w-full h-full object-cover object-center"
                  />
                  {gallery.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const idx = gallery.indexOf(shown);
                          const prevIdx = idx <= 0 ? gallery.length - 1 : idx - 1;
                          setActiveImage(gallery[prevIdx]);
                        }}
                        aria-label="Previous product photo"
                        className="absolute left-3 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-white/95 hover:bg-white border border-gray-300 shadow-md flex items-center justify-center text-[#131921] hover:scale-110 transition-transform"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const idx = gallery.indexOf(shown);
                          const nextIdx = idx === -1 ? 1 : (idx + 1) % gallery.length;
                          setActiveImage(gallery[nextIdx]);
                        }}
                        aria-label="Next product photo"
                        className="absolute right-3 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-white/95 hover:bg-white border border-gray-300 shadow-md flex items-center justify-center text-[#131921] hover:scale-110 transition-transform"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                </div>
                {gallery.length > 1 && (
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {gallery.map((imgUrl, idx) => (
                      <button
                        key={imgUrl + idx}
                        type="button"
                        onClick={() => setActiveImage(imgUrl)}
                        className={`shrink-0 h-20 w-20 rounded-xl overflow-hidden bg-white border-2 transition-all ${
                          shown === imgUrl
                            ? 'border-[#f08804] shadow-md'
                            : 'border-[#ddd] hover:border-[#232f3e]'
                        }`}
                      >
                        <img
                          src={resolveImageUrl(imgUrl)}
                          alt={`${product.name} ${idx + 1}`}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = getFallbackImage(product.category);
                          }}
                          className="w-full h-full object-cover object-center"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Info */}
        <div className="lg:col-span-7 space-y-5">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 rounded-full bg-[#f2f0ea] text-[#111111] text-xs font-semibold uppercase tracking-wider">
                {product.category}
              </span>
              {product.brand && (
                <span className="text-xs font-medium text-[#66635c]">by {product.brand}</span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-serif text-[#111111] leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 mt-3">
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                <span className="text-sm font-semibold text-[#111111]">
                  {actualReviewCount > 0 ? actualRating.toFixed(1) : '0.0'}
                </span>
              </div>
              <a href="#reviews" className="text-xs text-[#007185] hover:underline font-medium">
                ({actualReviewCount} {actualReviewCount === 1 ? 'review' : 'reviews'})
              </a>
              {product.sku && (
                <span className="text-xs text-[#8e8a80] border-l border-[#e7e4dc] pl-3">
                  SKU: {product.sku}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 py-4 border-y border-[#e7e4dc]">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-[#111111]">
                {formatPrice(product.price)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-lg text-[#8e8a80] line-through">
                    {formatPrice(product.compareAtPrice)}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                    Save {formatPrice(product.compareAtPrice - product.price)}
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowPriceHistory((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                showPriceHistory
                  ? 'bg-[#131921] text-[#ffd814] border-[#131921]'
                  : 'bg-sky-50 text-[#007185] border-[#93c5fd] hover:bg-sky-100'
              }`}
            >
              <TrendingDown className="h-3.5 w-3.5" />
              {showPriceHistory ? 'Hide Price History' : 'Price History'}
            </button>
          </div>

          {/* Expandable Honest Price History Sparkline */}
          {showPriceHistory && (
            <PriceHistoryChart
              priceHistory={product.priceHistory}
              currentPrice={product.price}
              createdAt={product.createdAt}
            />
          )}

          <p className="text-sm sm:text-base text-[#524f49] leading-relaxed">
            {product.description}
          </p>

          {/* Size Selector (one product image, selectable sizes) */}
          {product.sizes?.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#565959]">
                  Select Variant
                </span>
                {selectedSize && (
                  <span className="text-xs font-semibold text-[#131921]">
                    Selected: <span className="text-[#c45500]">{selectedSize}</span>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => {
                  const active = selectedSize === sz;
                  const vs = variantStockList.find((v) => v.label.toLowerCase() === sz.toLowerCase());
                  const szOut = vs ? Number(vs.stock) <= 0 : false;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setSelectedSize(sz);
                        setQuantity(1);
                      }}
                      className={`min-w-[48px] px-4 py-2 rounded-lg text-sm font-bold border-2 transition-all ${
                        active
                          ? 'bg-[#232f3e] text-[#febd69] border-[#232f3e] shadow-sm'
                          : szOut
                          ? 'bg-gray-100 text-gray-400 border-gray-300 line-through'
                          : 'bg-white text-[#111111] border-[#d5d9d9] hover:border-[#232f3e]'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stock Status (exact for selected variant!) */}
          <div className="flex items-center gap-2 text-sm font-bold">
            {outOfStock ? (
              <span className="text-rose-700">Out of Stock</span>
            ) : activeStock <= 5 ? (
              <span className="text-rose-600">Only {activeStock} left</span>
            ) : activeStock < 10 ? (
              <span className="text-amber-700">Only a few left</span>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span className="text-emerald-700">In Stock</span>
              </>
            )}
          </div>

          {/* Quantity + Buttons */}
          {!outOfStock && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#66635c]">
                  Quantity
                </span>
                <div className="inline-flex items-center border border-[#e7e4dc] rounded-full bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="h-10 w-10 flex items-center justify-center hover:bg-[#faf9f6] rounded-l-full"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold">{quantity}</span>
                  <button
                    type="button"
                    disabled={quantity >= activeStock}
                    onClick={() => setQuantity((q) => Math.min(activeStock, q + 1))}
                    className="h-10 w-10 flex items-center justify-center hover:bg-[#faf9f6] rounded-r-full disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleAdd}
                  className="inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#2a2a2a] transition-colors"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Bag
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#b45309] text-white text-sm font-semibold hover:bg-[#92400e] transition-colors"
                >
                  Buy Now
                </button>
              </div>
            </div>
          )}

          {/* Guarantees */}
          <div className="grid sm:grid-cols-2 gap-3 pt-4">
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-[#e7e4dc]">
              <Truck className="h-5 w-5 text-[#b45309] shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#111111]">Free Express Delivery</p>
                <p className="text-[11px] text-[#66635c]">
                  {freeShippingThreshold <= 0
                    ? 'Free on all orders'
                    : `On orders over ${formatPrice(freeShippingThreshold)}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-[#e7e4dc]">
              <ShieldCheck className="h-5 w-5 text-[#b45309] shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#111111]">1-Year Brand Warranty</p>
                <p className="text-[11px] text-[#66635c]">100% genuine guarantee</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Jump Tabs: Product Details | Customer Reviews */}
      <div className="mt-12 flex items-center gap-2 border-b-2 border-[#e7e4dc]">
        <a
          href="#product-details"
          className="px-5 py-2.5 text-sm font-extrabold text-[#131921] bg-[#ffd814] rounded-t-lg"
        >
          Product Details
        </a>
        <a
          href="#reviews"
          className="px-5 py-2.5 text-sm font-bold text-[#565959] hover:text-[#131921] hover:bg-[#f2f0ea] rounded-t-lg transition-colors"
        >
          Customer Reviews ({actualReviewCount})
        </a>
      </div>

      {/* Amazon-style Product Details Specifications Section */}
      <section id="product-details" className="pt-8 space-y-5">
        <h2 className="text-2xl font-extrabold text-[#131921]">Product Details</h2>
        <div className="bg-white border border-[#ddd] rounded-2xl overflow-hidden shadow-xs">
          <table className="w-full text-sm text-left">
            <tbody className="divide-y divide-[#eee]">
              <tr className="bg-amber-50/40">
                <th className="w-44 sm:w-56 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#565959]">
                  Brand
                </th>
                <td className="px-5 py-3.5 font-semibold text-[#131921]">
                  {product.brand || 'Cartora'}
                </td>
              </tr>
              <tr>
                <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#565959]">
                  Category
                </th>
                <td className="px-5 py-3.5 font-semibold text-[#131921]">
                  {product.category}
                </td>
              </tr>
              {product.sku && (
                <tr className="bg-amber-50/40">
                  <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#565959]">
                    SKU / Model
                  </th>
                  <td className="px-5 py-3.5 font-mono text-xs text-[#131921]">
                    {product.sku}
                  </td>
                </tr>
              )}
              <tr>
                <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#565959]">
                  Availability
                </th>
                <td className="px-5 py-3.5 font-bold">
                  {outOfStock ? (
                    <span className="text-rose-700">Out of Stock</span>
                  ) : product.stock <= 5 ? (
                    <span className="text-rose-600">Only {product.stock} left</span>
                  ) : product.stock < 10 ? (
                    <span className="text-amber-700">Only a few left</span>
                  ) : (
                    <span className="text-emerald-700">In Stock</span>
                  )}
                </td>
              </tr>
              {product.sizes?.length > 0 && (
                <tr className="bg-amber-50/40">
                  <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#565959]">
                    Available Variants
                  </th>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {product.sizes.map((sz) => (
                        <span
                          key={sz}
                          className="px-2.5 py-0.5 rounded bg-[#232f3e] text-[#febd69] text-xs font-bold"
                        >
                          {sz}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              )}
              <tr>
                <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#565959]">
                  Delivery
                </th>
                <td className="px-5 py-3.5 text-[#131921]">
                  {freeShippingThreshold <= 0
                    ? 'Free Express Delivery on all orders'
                    : `Free Express Delivery on orders over ${formatPrice(freeShippingThreshold)}`}
                </td>
              </tr>
              <tr className="bg-amber-50/40">
                <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#565959]">
                  Customer Rating
                </th>
                <td className="px-5 py-3.5 font-semibold text-[#131921]">
                  {actualReviewCount > 0
                    ? `${actualRating.toFixed(1)} out of 5 (${actualReviewCount} ${
                        actualReviewCount === 1 ? 'review' : 'reviews'
                      })`
                    : 'No customer reviews yet'}
                </td>
              </tr>
              <tr>
                <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#565959] align-top">
                  Description
                </th>
                <td className="px-5 py-3.5 text-[#333] leading-relaxed">
                  {product.description}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Related Products — shown right after Product Details */}
      {relatedProducts.length > 0 && (
        <section className="mt-12 pt-8 border-t border-[#e7e4dc]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#131921]">
              Related Products
            </h2>
            <Link
              to={`/shop?category=${encodeURIComponent(product.category)}`}
              className="text-xs sm:text-sm font-bold text-[#007185] hover:text-[#c45500] hover:underline"
            >
              See more in {product.category} →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch">
            {relatedProducts.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews & Photo Upload Section */}
      <section id="reviews" className="mt-14 pt-10 border-t border-[#e7e4dc] space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-[#131921]">
              Customer Reviews &amp; Photos
            </h2>
            <p className="text-xs text-[#565959] mt-0.5">
              {actualReviewCount} verified customer review
              {actualReviewCount === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        {/* 5★ to 1★ Star Rating Breakdown */}
        <div className="bg-white border border-[#ddd] rounded-2xl p-6 grid sm:grid-cols-12 gap-6 items-center">
          <div className="sm:col-span-4 text-center sm:border-r sm:border-[#eee] sm:pr-6">
            <p className="text-4xl font-extrabold text-[#131921]">
              {actualReviewCount > 0 ? actualRating.toFixed(1) : '0.0'}
            </p>
            <div className="flex items-center justify-center gap-0.5 my-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-5 w-5 ${
                    n <= Math.round(actualRating)
                      ? 'fill-[#f08804] text-[#f08804]'
                      : 'text-gray-300'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-[#565959] font-medium">
              Based on {actualReviewCount} review
              {actualReviewCount === 1 ? '' : 's'}
            </p>
          </div>

          <div className="sm:col-span-8 space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = allReviews.filter((r) => Number(r.rating) === star).length;
              const pct = actualReviewCount > 0 ? Math.round((count / actualReviewCount) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-xs">
                  <span className="w-10 font-bold text-[#131921] flex items-center gap-0.5 shrink-0">
                    {star}
                    <Star className="h-3.5 w-3.5 fill-[#f08804] text-[#f08804]" />
                  </span>
                  <div className="flex-1 h-2.5 bg-[#f0f2f2] rounded-full overflow-hidden border border-[#e3e6e6]">
                    <div
                      className="h-full bg-[#f08804] rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-14 text-right font-semibold text-[#565959] shrink-0">
                    {count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Write a Review Form — ONLY rendered for eligible delivered buyers or those who already reviewed */}
        {(hasReviewed || (isAuthenticated && canReview)) && (
          <div className="bg-amber-50/60 border border-gray-500 rounded-2xl p-6">
            <h3 className="text-base font-bold text-[#131921] mb-3">
              Rate this product &amp; upload photos / videos
            </h3>
            {hasReviewed ? (
              <p className="text-sm font-semibold text-emerald-700 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                You have already submitted a review for this product. Thank you for your feedback!
              </p>
            ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setReviewError('');
                setReviewBusy(true);
                try {
                  const fd = new FormData();
                  fd.append('rating', String(reviewRating));
                  fd.append('comment', reviewComment.trim());
                  reviewPhotos.forEach((f) => fd.append('photos', f));
                  reviewVideos.forEach((f) => fd.append('videos', f));
                  const { data } = await api.post(`/products/${product._id}/reviews`, fd);
                  setProduct(data.product);
                  const revCheck = await api.get(`/products/${product._id}/can-review`);
                  setCanReview(Boolean(revCheck.data?.canReview));
                  setHasReviewed(Boolean(revCheck.data?.hasReviewed));
                  setMyReviewIds(revCheck.data?.myReviewIds || []);
                  setReviewComment('');
                  setReviewPhotos([]);
                  setReviewVideos([]);
                  showToast('Review submitted! Thank you.');
                } catch (err) {
                  setReviewError(err.message);
                } finally {
                  setReviewBusy(false);
                }
              }}
              className="space-y-4"
            >
              {reviewError && (
                <div className="rounded-lg bg-rose-50 border border-rose-300 px-3.5 py-2.5 text-xs text-rose-800">
                  {reviewError}
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase text-[#565959] mr-1">Your Rating:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    className="p-1"
                    aria-label={`${n} stars`}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        n <= reviewRating
                          ? 'fill-[#f08804] text-[#f08804]'
                          : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share what you liked or disliked about this product..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-gray-500 rounded-xl focus:outline-none focus:border-[#131921]"
              />

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCameraState({ open: true, mode: 'photo', target: 'new' })}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-500 text-xs font-bold text-[#131921] cursor-pointer hover:bg-gray-50"
                >
                  <Camera className="h-4 w-4 text-[#c45500]" />
                  Take Photo
                </button>

                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-500 text-xs font-bold text-[#131921] cursor-pointer hover:bg-gray-50">
                  <Camera className="h-4 w-4 text-[#c45500]" />
                  Upload Photos (max 5)
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []).slice(0, 5);
                      setReviewPhotos((prev) => [...prev, ...files].slice(0, 5));
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setCameraState({ open: true, mode: 'video', target: 'new' })}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-500 text-xs font-bold text-[#131921] cursor-pointer hover:bg-gray-50"
                >
                  <Camera className="h-4 w-4 text-[#232f3e]" />
                  Record Video
                </button>

                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-500 text-xs font-bold text-[#131921] cursor-pointer hover:bg-gray-50">
                  <Camera className="h-4 w-4 text-[#232f3e]" />
                  Upload Videos (max 2)
                  <input
                    type="file"
                    multiple
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []).slice(0, 2);
                      setReviewVideos((prev) => [...prev, ...files].slice(0, 2));
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>

                <button
                  type="submit"
                  disabled={reviewBusy}
                  className="px-6 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-white text-xs font-bold disabled:opacity-60"
                >
                  {reviewBusy ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>

              {(reviewPhotos.length > 0 || reviewVideos.length > 0) && (
                <div className="flex flex-wrap gap-2">
                  {reviewPhotos.map((file, i) => (
                    <div key={`p-${i}`} className="relative h-16 w-16 rounded-lg overflow-hidden border border-gray-500">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setReviewPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-0.5 right-0.5 h-4 w-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {reviewVideos.map((file, i) => (
                    <div key={`v-${i}`} className="relative rounded-lg overflow-hidden border border-gray-500 bg-black">
                      <video
                        src={URL.createObjectURL(file)}
                        controls
                        className="h-24 w-40 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setReviewVideos((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 h-5 w-5 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center"
                        aria-label="Remove video"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </form>
            )}
          </div>
        )}

        {/* Separate Customer Photos & Customer Videos Sections */}
        {(allReviewPhotos.length > 0 || allReviewVideos.length > 0) && (
          <div className="grid md:grid-cols-2 gap-5">
            {allReviewPhotos.length > 0 && (
              <div className="bg-white border border-[#ddd] rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-[#131921]">
                  Customer Photos ({allReviewPhotos.length})
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {allReviewPhotos.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightboxUrl(resolveImageUrl(item.url))}
                      title={`Photo by ${item.name}`}
                      className="block h-20 w-20 rounded-xl overflow-hidden border border-[#ddd] hover:border-[#f08804] transition-colors cursor-pointer"
                    >
                      <img
                        src={resolveImageUrl(item.url)}
                        alt={`Customer photo ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {allReviewVideos.length > 0 && (
              <div className="bg-white border border-[#ddd] rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-[#131921]">
                  Customer Videos ({allReviewVideos.length})
                </h3>
                <div className="flex flex-wrap gap-3">
                  {allReviewVideos.map((item, idx) => (
                    <div key={idx} className="space-y-1">
                      <video
                        src={resolveImageUrl(item.url)}
                        controls
                        className="h-32 rounded-xl border border-[#ddd] bg-black"
                      />
                      <p className="text-[10px] text-[#565959] font-medium">By {item.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Filter & Sort Controls + Review List */}
        {allReviews.length > 0 && (() => {
          const filteredReviews = allReviews
            .filter((r) => {
              if (reviewFilter === 'media') {
                return (r.photos?.length || 0) > 0 || (r.videos?.length || 0) > 0;
              }
              if (['5', '4', '3', '2', '1'].includes(reviewFilter)) {
                return Number(r.rating) === Number(reviewFilter);
              }
              return true;
            })
            .slice()
            .sort((a, b) => {
              if (reviewSort === 'highest') return (b.rating || 0) - (a.rating || 0);
              if (reviewSort === 'lowest') return (a.rating || 0) - (b.rating || 0);
              if (reviewSort === 'helpful') return (b.helpfulCount || 0) - (a.helpfulCount || 0);
              return new Date(b.createdAt) - new Date(a.createdAt);
            });

          return (
            <div className="space-y-4">
              {/* Filter Pills & Sort Select */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#ddd] rounded-xl p-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'media', label: 'With Photos/Videos' },
                    { id: '5', label: '5★' },
                    { id: '4', label: '4★' },
                    { id: '3', label: '3★' },
                    { id: '2', label: '2★' },
                    { id: '1', label: '1★' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setReviewFilter(f.id)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                        reviewFilter === f.id
                          ? 'bg-[#232f3e] text-[#febd69] border-[#232f3e]'
                          : 'bg-[#f7f7f7] text-[#131921] border-[#ddd] hover:border-[#232f3e]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <select
                  value={reviewSort}
                  onChange={(e) => setReviewSort(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-[#ccc] bg-white text-xs font-bold text-[#131921] focus:outline-none focus:border-[#232f3e]"
                >
                  <option value="newest">Sort: Newest</option>
                  <option value="helpful">Sort: Most Helpful</option>
                  <option value="highest">Sort: Highest Rated</option>
                  <option value="lowest">Sort: Lowest Rated</option>
                </select>
              </div>

              {filteredReviews.length === 0 ? (
                <p className="text-center text-sm text-[#565959] bg-white border border-[#ddd] rounded-xl py-8">
                  No reviews match this filter.
                </p>
              ) : (
                filteredReviews.map((rev, idx) => {
                  const isMine = myReviewIds.includes(String(rev._id));
                  const canDelete = isMine || isAdmin;
                  const isEditing = editingReviewId === String(rev._id);
                  return (
                <div
                  key={rev._id || idx}
                  className="bg-white border border-[#ddd] rounded-2xl p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#131921]">{rev.name}</p>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                          <CheckCircle2 className="h-3 w-3" />
                          Verified Purchase
                        </span>
                        {isMine && !isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReviewId(String(rev._id));
                              setEditRating(rev.rating || 5);
                              setEditComment(rev.comment || '');
                              setEditExistingPhotos(Array.isArray(rev.photos) ? rev.photos : []);
                              setEditExistingVideos(Array.isArray(rev.videos) ? rev.videos : []);
                              setEditPhotos([]);
                              setEditVideos([]);
                            }}
                            className="px-2.5 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-white text-[11px] font-bold"
                          >
                            Edit Review
                          </button>
                        )}
                        {canDelete && !isEditing && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm('Delete this review permanently?')) return;
                              try {
                                const { data } = await api.delete(
                                  `/products/${product._id}/reviews/${rev._id}`
                                );
                                setProduct(data.product);
                                if (isAuthenticated) {
                                  const revCheck = await api.get(`/products/${product._id}/can-review`);
                                  setCanReview(Boolean(revCheck.data?.canReview));
                                  setHasReviewed(Boolean(revCheck.data?.hasReviewed));
                                  setCanAddMedia(Boolean(revCheck.data?.canAddMedia));
                                  setMyReviewIds(revCheck.data?.myReviewIds || []);
                                }
                                showToast('Review deleted');
                              } catch (err) {
                                showToast(err.message, 'error');
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 text-[11px] font-bold"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-[#565959]">{formatDate(rev.createdAt)}</p>
                    </div>
                    {!isEditing && (
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-4 w-4 ${
                              n <= rev.rating
                                ? 'fill-[#f08804] text-[#f08804]'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setEditBusy(true);
                        try {
                          const fd = new FormData();
                          fd.append('rating', String(editRating));
                          fd.append('comment', editComment.trim());
                          fd.append('keepPhotos', JSON.stringify(editExistingPhotos));
                          fd.append('keepVideos', JSON.stringify(editExistingVideos));
                          if (canAddMedia) {
                            editPhotos.forEach((f) => fd.append('photos', f));
                            editVideos.forEach((f) => fd.append('videos', f));
                          }
                          const { data } = await api.put(
                            `/products/${product._id}/reviews/${rev._id}`,
                            fd
                          );
                          setProduct(data.product);
                          setEditingReviewId(null);
                          setEditPhotos([]);
                          setEditVideos([]);
                          showToast('Review updated!');
                        } catch (err) {
                          showToast(err.message, 'error');
                        } finally {
                          setEditBusy(false);
                        }
                      }}
                      className="space-y-3 pt-1"
                    >
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setEditRating(n)}
                            className="p-0.5"
                          >
                            <Star
                              className={`h-5 w-5 ${
                                n <= editRating
                                  ? 'fill-[#f08804] text-[#f08804]'
                                  : 'text-gray-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={3}
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-500 rounded-xl focus:outline-none focus:border-[#131921]"
                      />
                      {canAddMedia && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setCameraState({ open: true, mode: 'photo', target: 'edit' })}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-500 text-xs font-bold text-[#131921] cursor-pointer"
                          >
                            <Camera className="h-3.5 w-3.5 text-[#c45500]" />
                            Take Photo
                          </button>
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-500 text-xs font-bold text-[#131921] cursor-pointer">
                            <Camera className="h-3.5 w-3.5 text-[#c45500]" />
                            Add Photos ({editPhotos.length})
                            <input
                              type="file"
                              multiple
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              onChange={(e) => {
                                const files = Array.from(e.target.files || []).slice(0, 5);
                                setEditPhotos((prev) => [...prev, ...files].slice(0, 5));
                                e.target.value = '';
                              }}
                              className="sr-only"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setCameraState({ open: true, mode: 'video', target: 'edit' })}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-500 text-xs font-bold text-[#131921] cursor-pointer"
                          >
                            <Camera className="h-3.5 w-3.5 text-[#232f3e]" />
                            Record Video
                          </button>
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-500 text-xs font-bold text-[#131921] cursor-pointer">
                            <Camera className="h-3.5 w-3.5 text-[#232f3e]" />
                            Add Videos ({editVideos.length})
                            <input
                              type="file"
                              multiple
                              accept="video/mp4,video/webm,video/quicktime"
                              onChange={(e) => {
                                const files = Array.from(e.target.files || []).slice(0, 2);
                                setEditVideos((prev) => [...prev, ...files].slice(0, 2));
                                e.target.value = '';
                              }}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      )}
                      {/* Preview & Delete for Saved AND Newly Added Photos/Videos */}
                      {(editExistingPhotos.length > 0 ||
                        editExistingVideos.length > 0 ||
                        editPhotos.length > 0 ||
                        editVideos.length > 0) && (
                        <div className="flex flex-wrap gap-2.5 pt-1">
                          {editExistingPhotos.map((url, idx) => (
                            <div
                              key={`ep-${idx}`}
                              className="relative h-20 w-20 rounded-lg overflow-hidden border border-gray-500 bg-[#f7f7f7]"
                            >
                              <img
                                src={resolveImageUrl(url)}
                                alt={`Saved photo ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setEditExistingPhotos((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="absolute top-1 right-1 h-5 w-5 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center"
                                aria-label="Delete saved photo"
                              >
                                ×
                              </button>
                            </div>
                          ))}

                          {editPhotos.map((file, idx) => (
                            <div
                              key={`np-${idx}`}
                              className="relative h-20 w-20 rounded-lg overflow-hidden border border-emerald-600 bg-[#f7f7f7]"
                            >
                              <img
                                src={URL.createObjectURL(file)}
                                alt={file.name}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setEditPhotos((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="absolute top-1 right-1 h-5 w-5 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center"
                                aria-label="Remove new photo"
                              >
                                ×
                              </button>
                            </div>
                          ))}

                          {editExistingVideos.map((url, idx) => (
                            <div
                              key={`ev-${idx}`}
                              className="relative rounded-lg overflow-hidden border border-gray-500 bg-black"
                            >
                              <video
                                src={resolveImageUrl(url)}
                                controls
                                className="h-24 w-40 object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setEditExistingVideos((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="absolute top-1 right-1 h-5 w-5 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center"
                                aria-label="Delete saved video"
                              >
                                ×
                              </button>
                            </div>
                          ))}

                          {editVideos.map((file, idx) => (
                            <div
                              key={`nv-${idx}`}
                              className="relative rounded-lg overflow-hidden border border-emerald-600 bg-black"
                            >
                              <video
                                src={URL.createObjectURL(file)}
                                controls
                                className="h-24 w-40 object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setEditVideos((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="absolute top-1 right-1 h-5 w-5 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center"
                                aria-label="Remove new video"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={editBusy}
                          className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-white text-xs font-bold disabled:opacity-60"
                        >
                          {editBusy ? 'Saving...' : 'Save Changes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReviewId(null);
                            setEditPhotos([]);
                            setEditVideos([]);
                          }}
                          className="px-4 py-1.5 rounded-lg border border-gray-500 text-xs font-bold text-[#131921]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      {rev.comment && (
                        <p className="text-sm text-[#333] leading-relaxed">{rev.comment}</p>
                      )}
                      {(rev.photos?.length > 0 || rev.videos?.length > 0) && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {(rev.photos || []).map((photo, pIdx) => (
                            <button
                              key={`p-${pIdx}`}
                              type="button"
                              onClick={() => setLightboxUrl(resolveImageUrl(photo))}
                              className="block h-20 w-20 rounded-lg overflow-hidden border border-[#ddd] hover:border-[#f08804] cursor-pointer"
                            >
                              <img
                                src={resolveImageUrl(photo)}
                                alt={`Review photo ${pIdx + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                          {(rev.videos || []).map((video, vIdx) => (
                            <video
                              key={`v-${vIdx}`}
                              src={resolveImageUrl(video)}
                              controls
                              className="h-28 rounded-lg border border-[#ddd] bg-black"
                            />
                          ))}
                        </div>
                      )}
                      {/* Helpful Vote Button */}
                      <div className="pt-2 flex items-center gap-3 border-t border-[#f0f2f2]">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!isAuthenticated) {
                              showToast('Please login to mark reviews helpful', 'error');
                              navigate('/login');
                              return;
                            }
                            try {
                              const { data } = await api.post(
                                `/products/${product._id}/reviews/${rev._id}/helpful`
                              );
                              setProduct(data.product);
                            } catch (err) {
                              showToast(err.message, 'error');
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f7f7f7] hover:bg-[#febd69]/30 border border-[#d5d9d9] text-xs font-semibold text-[#131921]"
                        >
                          <ThumbsUp className="h-3.5 w-3.5 text-[#565959]" />
                          Helpful ({rev.helpfulCount || 0})
                        </button>
                      </div>
                    </>
                  )}
                </div>
                  );
                })
              )}
            </div>
          );
        })()}
      </section>

      {/* Fullscreen Photo Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl('')}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl('')}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white"
            aria-label="Close photo"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Customer review fullscreen"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-xl shadow-2xl object-contain"
          />
        </div>
      )}

      <CameraModal
        isOpen={cameraState.open}
        mode={cameraState.mode}
        onClose={() => setCameraState((prev) => ({ ...prev, open: false }))}
        onCapture={(file) => {
          if (cameraState.mode === 'photo') {
            if (cameraState.target === 'edit') {
              setEditPhotos((prev) => [...prev, file].slice(0, 5));
            } else {
              setReviewPhotos((prev) => [...prev, file].slice(0, 5));
            }
          } else {
            if (cameraState.target === 'edit') {
              setEditVideos((prev) => [...prev, file].slice(0, 2));
            } else {
              setReviewVideos((prev) => [...prev, file].slice(0, 2));
            }
          }
          showToast(cameraState.mode === 'photo' ? 'Photo captured!' : 'Video recorded!');
        }}
      />
    </div>
  );
};

export default ProductDetailPage;
