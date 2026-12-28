import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Star, ShoppingCart, Heart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { formatPrice, getFallbackImage, resolveImageUrl } from '../utils/format';

const ProductCard = memo(({ product }) => {
  const { addToCart, setDrawerOpen, freeShippingThreshold = 1999 } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const liked = isWishlisted(product._id);

  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;
  const outOfStock = product.stock <= 0;

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    const added = addToCart(product, 1);
    if (!added) return;
    showToast(`Added "${product.name}" to your Cart`);
    setDrawerOpen(true);
  };

  const cardReviews = Array.isArray(product.reviews) ? product.reviews : [];
  const rating =
    cardReviews.length > 0
      ? cardReviews.reduce((s, r) => s + Number(r.rating || 0), 0) / cardReviews.length
      : 0;

  return (
    <Link
      to={`/products/${product._id}`}
      className="aura-card-hover group h-full flex flex-col bg-white border border-[#93c5fd] shadow-sm rounded-xl overflow-hidden"
      style={{ contentVisibility: 'auto', containIntrinsicSize: '260px 420px' }}
    >
      <div className="relative aspect-square w-full bg-[#f7f7f7] overflow-hidden">
        <img
          src={resolveImageUrl(product.image)}
          alt={product.name}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = getFallbackImage(product.category);
          }}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
        />

        {hasDiscount && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-xs bg-[#cc0c39] text-white text-[11px] font-bold">
            {discountPct}% off
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product);
          }}
          aria-label={liked ? 'Remove from favourites' : 'Add to favourites'}
          className="absolute top-2.5 right-2.5 h-8 w-8 rounded-full bg-white/95 border border-[#e5e7eb] shadow-sm flex items-center justify-center hover:scale-110 transition-transform"
        >
          <Heart
            className={`h-4 w-4 ${
              liked ? 'fill-rose-500 text-rose-500' : 'text-[#565959]'
            }`}
          />
        </button>
        {outOfStock && (
          <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-xs bg-[#565959] text-white text-[11px] font-bold">
            Out of stock
          </span>
        )}
      </div>

      <div className="p-3.5 flex flex-col flex-1">
        <p className="text-[11px] font-medium text-[#565959] mb-1">
          {product.category}
        </p>

        <h3 className="text-sm font-medium text-[#0f1111] leading-snug line-clamp-2 mb-1.5 group-hover:text-[#c45500]">
          {product.name}
        </h3>

        <div className="flex items-center gap-1 mb-2">
          <div className="flex items-center">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`h-3.5 w-3.5 ${
                  n <= Math.round(rating)
                    ? 'fill-[#ffa41c] text-[#ffa41c]'
                    : 'text-[#ddd]'
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-[#007185] font-medium">
            {cardReviews.length > 0 ? rating.toFixed(1) : '0.0'}
          </span>
        </div>

        <div className="flex flex-wrap items-baseline gap-1.5 mb-1">
          <span className="text-lg font-bold text-[#0f1111]">
            {formatPrice(product.price)}
          </span>
          {hasDiscount && (
            <>
              <span className="text-xs text-[#565959] line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
              <span className="text-xs font-bold text-[#cc0c39]">
                ({discountPct}% off)
              </span>
            </>
          )}
        </div>

        <p className="text-[11px] font-bold mb-1">
          {outOfStock ? (
            <span className="text-rose-700">Out of Stock</span>
          ) : product.stock <= 5 ? (
            <span className="text-rose-600">Only {product.stock} left</span>
          ) : product.stock < 10 ? (
            <span className="text-amber-700">Only a few left</span>
          ) : (
            <span className="text-emerald-700">In Stock</span>
          )}
        </p>

        <p className="text-[11px] text-[#565959] mb-2">
          {freeShippingThreshold <= 0 ? (
            <span className="font-bold text-[#007185]">FREE delivery</span>
          ) : (
            <>
              <span className="font-bold text-[#007185]">FREE delivery</span> on orders over{' '}
              {formatPrice(freeShippingThreshold)}
            </>
          )}
        </p>

        {product.sizes?.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2.5">
            {product.sizes.slice(0, 5).map((sz) => (
              <span
                key={sz}
                className="px-1.5 py-0.5 rounded bg-[#f3f3f3] border border-[#d5d9d9] text-[10px] font-bold text-[#131921]"
              >
                {sz}
              </span>
            ))}
            {product.sizes.length > 5 && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold text-[#565959]">
                +{product.sizes.length - 5}
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={outOfStock}
          onClick={handleQuickAdd}
          className="mt-auto w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-xs font-medium text-[#0f1111] disabled:bg-[#f0f2f2] disabled:border-[#d5d9d9] disabled:text-[#565959] transition-colors cursor-pointer"
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          {outOfStock ? 'Unavailable' : 'Add to Cart'}
        </button>
      </div>
    </Link>
  );
});

ProductCard.displayName = 'ProductCard';

export default ProductCard;
