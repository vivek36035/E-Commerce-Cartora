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
} from 'lucide-react';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatPrice, getFallbackImage, resolveImageUrl } from '../utils/format';

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, setDrawerOpen } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/products/${id}`);
        setProduct(data.product);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [id]);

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
  const outOfStock = product.stock <= 0;

  const handleAdd = () => {
    addToCart(product, quantity);
    showToast(`Added ${quantity} × ${product.name} to your bag`);
    setDrawerOpen(true);
  };

  const handleBuyNow = () => {
    addToCart(product, quantity);
    navigate('/checkout');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#66635c] hover:text-[#111111] mb-8 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Image */}
        <div className="lg:col-span-6">
          <div className="aspect-square rounded-3xl overflow-hidden bg-white border border-[#e7e4dc] shadow-sm">
            <img
              src={resolveImageUrl(product.image)}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = getFallbackImage(product.category);
              }}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Info */}
        <div className="lg:col-span-6 space-y-6">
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
                  {(product.rating || 4.5).toFixed(1)}
                </span>
              </div>
              <span className="text-xs text-[#8e8a80]">
                ({product.reviewCount || 0} reviews)
              </span>
              {product.sku && (
                <span className="text-xs text-[#8e8a80] border-l border-[#e7e4dc] pl-3">
                  SKU: {product.sku}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-baseline gap-3 py-4 border-y border-[#e7e4dc]">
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

          <p className="text-sm sm:text-base text-[#524f49] leading-relaxed">
            {product.description}
          </p>

          {/* Stock Status */}
          <div className="flex items-center gap-2 text-sm font-medium">
            {outOfStock ? (
              <span className="text-rose-700">Currently out of stock</span>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span className="text-emerald-800">
                  In stock ({product.stock} available)
                </span>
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
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    className="h-10 w-10 flex items-center justify-center hover:bg-[#faf9f6] rounded-r-full"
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
                <p className="text-[11px] text-[#66635c]">On orders over ₹1,999</p>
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
    </div>
  );
};

export default ProductDetailPage;
