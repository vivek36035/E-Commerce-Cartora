import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Truck, RotateCcw, Sparkles, Zap, Headphones, Star } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatPrice, resolveImageUrl, getFallbackImage } from '../utils/format';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import FestivalOverlay from '../components/FestivalOverlay';

const CATEGORY_CARDS = [
  {
    name: 'Audio',
    title: 'Studio Audio & Speakers',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Electronics',
    title: 'Wearables & Smart Tech',
    image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Apparel',
    title: 'Everyday Apparel',
    image: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Home & Living',
    title: 'Home & Kitchen Essentials',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=700&q=80',
  },
];

const HERO_COPY = {
  none: {
    badge: 'From Cartora · Great Deals Every Day',
    heading: 'Everything you love, delivered fast.',
    subtitle:
      'Shop electronics, studio audio, apparel, and home essentials with instant checkout and order tracking.',
    cta: "Shop Today's Deals",
  },
  christmas: {
    badge: 'From Cartora · Christmas Special',
    heading: 'Merry Christmas!',
    subtitle:
      'Warm wishes from Cartora — wishing you joy, warmth, and magical savings on everything you love this season.',
    cta: 'Shop Christmas Deals',
  },
  diwali: {
    badge: 'From Cartora · Diwali Special',
    heading: 'Happy Diwali! Shine Brighter.',
    subtitle:
      'Warm wishes from Cartora — may this festival of lights bring happiness, prosperity, and sparkling deals.',
    cta: 'Shop Diwali Deals',
  },
  ganesh: {
    badge: 'From Cartora · Ganpati Bappa Morya',
    heading: 'Happy Ganesh Chaturthi!',
    subtitle:
      'Warm wishes from Cartora — celebrating new beginnings with blessings, joy, and special festive offers.',
    cta: 'Shop Festive Offers',
  },
  holi: {
    badge: 'From Cartora · Holi Special',
    heading: 'Happy Holi! Spread the Colors.',
    subtitle:
      'Warm wishes from Cartora — celebrate with vibrant colors, joyful moments, and exciting festive discounts.',
    cta: 'Shop Holi Deals',
  },
};

const HomePage = () => {
  const { isAuthenticated, isAdmin, user, adminLogin } = useAuth();
  const { freeShippingThreshold = 1999 } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);
  const [festivalTheme, setFestivalTheme] = useState(() => {
    try {
      const raw = localStorage.getItem('cartora_festival_settings');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.theme) return parsed.theme;
      }
    } catch {
      // ignore
    }
    return null;
  });
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');
  const [adminSubmitting, setAdminSubmitting] = useState(false);

  const handleAdminBoxLogin = async (e) => {
    e.preventDefault();
    setAdminError('');
    setAdminSubmitting(true);
    try {
      const loggedIn = await adminLogin(adminEmail, adminPassword);
      showToast(`Signed in as Admin (${loggedIn.name})`);
      navigate('/admin', { replace: true });
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setAdminSubmitting(false);
    }
  };

  useEffect(() => {
    const loadHome = async () => {
      try {
        const [featRes, latestRes] = await Promise.all([
          api.get('/products?featured=true&limit=10'),
          api.get('/products?sort=newest&limit=50'),
        ]);
        setFeatured(featRes.data.products || []);
        setLatest(latestRes.data.products || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadHome();
  }, []);

  // Automatically pick top-discount products (updates live whenever Admin adds a new top-off product!)
  const topDealProducts = (() => {
    const map = new Map();
    [...featured, ...latest].forEach((p) => {
      if (p?._id) map.set(p._id, p);
    });
    const all = Array.from(map.values());
    const discounted = all
      .map((p) => {
        const mrp = Number(p.compareAtPrice || p.originalPrice || 0);
        const price = Number(p.price || 0);
        const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
        return { ...p, mrp, discountPct };
      })
      .filter((p) => p.discountPct > 0)
      .sort((a, b) => b.discountPct - a.discountPct);
    return discounted.length > 0 ? discounted.slice(0, 12) : all.slice(0, 6);
  })();

  useEffect(() => {
    if (festivalTheme !== 'none' || topDealProducts.length <= 1) return;
    const id = setInterval(() => {
      setSpotlightIdx((prev) => (prev + 1) % topDealProducts.length);
    }, 3000);
    return () => clearInterval(id);
  }, [festivalTheme, topDealProducts.length]);

  const activeDeal =
    topDealProducts.length > 0
      ? topDealProducts[spotlightIdx % topDealProducts.length]
      : null;

  return (
    <div className="bg-gradient-to-b from-[#e0f2fe] via-[#d2eefc] to-[#e0f2fe] pb-12 overflow-x-clip">
      {/* Aura-inspired Animated Luxury Hero Banner — proportional on mobile, full viewport on laptop */}
      <section className="relative w-full">
        <div className="relative w-full h-[300px] sm:h-[440px] lg:h-[calc(100vh-60px)] lg:min-h-[460px] overflow-hidden aura-hero-bg">
          {/* Realistic automatic seasonal festival backdrop + canvas animation */}
          <FestivalOverlay onThemeChange={setFestivalTheme} />
          {/* Subtle glowing accents (CSS radial gradients, zero scroll lag) */}
          <div
            className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.18) 0%, transparent 70%)' }}
          />
          <div
            className="pointer-events-none absolute -bottom-24 right-10 w-96 h-96 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.22) 0%, transparent 70%)' }}
          />
          {festivalTheme && (
            <div className="relative z-10 w-full h-full px-4 sm:px-10 py-5 sm:py-10 flex items-center justify-between gap-6">
              <div className={`${festivalTheme !== 'none' ? 'max-w-[78%] sm:max-w-sm lg:max-w-md' : 'max-w-xl'} text-white space-y-2 sm:space-y-3 z-10`}>
                <span className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded bg-[#febd69] text-[#131921] text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                  <span className="truncate">{(HERO_COPY[festivalTheme] || HERO_COPY.none).badge}</span>
                </span>
                <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight drop-shadow">
                  {(HERO_COPY[festivalTheme] || HERO_COPY.none).heading}
                </h1>
                <p className="text-xs sm:text-base text-[#f1f5f9] drop-shadow line-clamp-2 sm:line-clamp-none">
                  {(HERO_COPY[festivalTheme] || HERO_COPY.none).subtitle}
                </p>
                <div className="pt-0.5 sm:pt-1 flex flex-wrap gap-2 sm:gap-3">
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-lg bg-[#ffd814] hover:bg-[#f7ca00] text-[#0f1111] text-xs sm:text-sm font-bold transition-colors"
                  >
                    {(HERO_COPY[festivalTheme] || HERO_COPY.none).cta}
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </Link>
                </div>
              </div>

            {/* Center-Right 3s slowly-appearing / slowly-disappearing Hot Deals Product Spotlight */}
            {festivalTheme === 'none' && activeDeal && (
              <div className="hidden lg:flex pointer-events-none absolute inset-0 z-20 items-center justify-center lg:pl-20 xl:pl-28 px-4">
                <div
                  key={activeDeal._id}
                  className="animate-spotlight-card pointer-events-auto flex flex-col items-center gap-2.5"
                >
                  <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-red-600 text-white text-xs font-black uppercase tracking-widest shadow-[0_0_18px_rgba(220,38,38,0.65)] animate-pulse">
                    <Sparkles className="h-3.5 w-3.5" />
                    Hot Deals
                  </span>
                  <Link
                    to={`/products/${activeDeal._id}`}
                    className="w-72 rounded-3xl bg-[#0b1324]/92 border-2 border-[#ffd814]/80 p-4 shadow-[0_0_40px_rgba(255,216,20,0.32)] hover:border-[#ffd814] transition-colors text-white"
                  >
                    <div className="relative h-48 w-full rounded-2xl overflow-hidden bg-white mb-3">
                      <img
                        src={resolveImageUrl(activeDeal.image)}
                        alt={activeDeal.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = getFallbackImage(activeDeal.category);
                        }}
                        className="w-full h-full object-cover"
                      />
                      {activeDeal.discountPct > 0 && (
                        <span className="absolute top-2.5 right-2.5 px-3 py-1 rounded-full bg-red-600 text-white text-xs font-black shadow-lg uppercase tracking-wide">
                          {activeDeal.discountPct}% OFF
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-extrabold text-white truncate">{activeDeal.name}</p>
                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-extrabold text-[#ffd814]">
                          {formatPrice(activeDeal.price)}
                        </span>
                        {activeDeal.mrp > Number(activeDeal.price) && (
                          <span className="text-xs text-slate-400 line-through">
                            {formatPrice(activeDeal.mrp)}
                          </span>
                        )}
                      </div>
                      {activeDeal.discountPct > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[11px] font-bold">
                          Save {activeDeal.discountPct}%
                        </span>
                      )}
                    </div>
                  </Link>
                </div>
              </div>
            )}

            {festivalTheme === 'none' && (
              <div className="hidden lg:flex items-center gap-6 shrink-0 mr-4">
                <div className="relative flex w-72 h-72 xl:w-80 xl:h-80 shrink-0 items-center justify-center">
                {/* Soft glowing ambient halo */}
                <div
                  className="absolute inset-4 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,216,20,0.22) 0%, rgba(56,189,248,0.16) 45%, transparent 72%)',
                  }}
                />

                {/* Outer glowing orbital ring (clockwise) */}
                <div className="animate-orbit-cw absolute inset-0 rounded-full border border-[#38bdf8]/40">
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0b1324]/90 border border-[#38bdf8]/60 text-[#7dd3fc] text-[10px] font-bold shadow-lg whitespace-nowrap">
                    <Headphones className="h-3 w-3" />
                    Audio &amp; Tech
                  </div>
                  <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0b1324]/90 border border-[#ffd814]/60 text-[#fde047] text-[10px] font-bold shadow-lg whitespace-nowrap">
                    <Truck className="h-3 w-3" />
                    Fast Delivery
                  </div>
                </div>

                {/* Inner glowing dashed orbital ring (counter-clockwise) */}
                <div className="animate-orbit-ccw absolute inset-9 rounded-full border border-dashed border-[#ffd814]/55">
                  <span className="absolute -left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full bg-[#ffd814] shadow-[0_0_14px_#ffd814]" />
                  <span className="absolute -right-2 top-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-[#38bdf8] shadow-[0_0_14px_#38bdf8]" />
                </div>

                {/* Center floating luxury brand emblem */}
                <div className="animate-float relative z-10 w-36 h-36 rounded-full bg-gradient-to-br from-[#0f172a] via-[#172554] to-[#0b1324] border-2 border-[#ffd814]/70 shadow-[0_0_40px_rgba(255,216,20,0.3)] flex flex-col items-center justify-center text-center px-3">
                  <div className="h-9 w-9 rounded-xl bg-[#ffd814] text-[#131921] flex items-center justify-center shadow-md mb-1.5">
                    <Zap className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-black tracking-wide text-white leading-none">
                    CARTORA
                  </span>
                  <span className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-bold text-[#febd69]">
                    <Star className="h-2.5 w-2.5 fill-[#febd69]" />
                    Top Deals Live
                  </span>
                </div>
                </div>
              </div>
            )}
            </div>
          )}
        </div>

        {/* 4-Column Category Cards cleanly below the full-screen hero */}
        <div className="relative z-20 w-full px-3 sm:px-5 mt-4 sm:mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORY_CARDS.map((cat, idx) => (
            <Link
              key={cat.name}
              to={`/shop?category=${encodeURIComponent(cat.name)}`}
              style={{ animationDelay: `${idx * 70}ms` }}
              className="animate-card-in aura-card-hover bg-white p-4 rounded-xl border border-[#e5e7eb] flex flex-col overflow-hidden"
            >
              <h2 className="text-base sm:text-lg font-bold text-[#0f1111] mb-2.5 truncate">
                {cat.title}
              </h2>
              <div className="aspect-[4/3] w-full shrink-0 bg-[#f7f7f7] overflow-hidden mb-2.5 rounded-xs">
                <img
                  src={cat.image}
                  alt={cat.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-300"
                />
              </div>
              <span className="text-xs font-medium text-[#007185] hover:text-[#c45500] mt-auto">
                Shop now
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Auto-scrolling Hot Deals Marquee — automatically includes ALL 40%+ off & featured products */}
      {!loading && (() => {
        const discountDeals = latest.filter(
          (p) =>
            p.compareAtPrice &&
            p.compareAtPrice > p.price &&
            ((p.compareAtPrice - p.price) / p.compareAtPrice) * 100 >= 40
        );
        const seen = new Set();
        const hotDeals = [...discountDeals, ...featured].filter((p) => {
          if (seen.has(p._id)) return false;
          seen.add(p._id);
          return true;
        });
        if (hotDeals.length === 0) return null;
        return (
          <section className="w-full px-3 sm:px-5 mt-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#131921] flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#c45500]" />
                Hot Deals (40%+ Off &amp; Featured)
              </h2>
              <Link
                to="/shop?sort=price_asc"
                className="text-xs sm:text-sm font-bold text-[#007185] hover:text-[#c45500] hover:underline"
              >
                See all →
              </Link>
            </div>
            <div className="hot-deals-wrapper w-full overflow-hidden">
              <div className="hot-deals-track items-stretch gap-4 py-1">
                {[...hotDeals, ...hotDeals].map((product, idx) => (
                  <div
                    key={`${product._id}-${idx}`}
                    className="w-[220px] sm:w-[250px] shrink-0 flex flex-col"
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      {/* Main Content Sections — full width, no empty side space */}
      <div className="w-full px-3 sm:px-5 mt-8 space-y-6">
        {/* Featured Products — transparent so water-blue shows between each card */}
        <section className="bg-transparent py-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-[#0f1111]">
              Featured Deals &amp; Bestsellers
            </h2>
            <Link
              to="/shop"
              className="text-xs sm:text-sm font-medium text-[#007185] hover:text-[#c45500] hover:underline"
            >
              See all deals
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading featured deals..." />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3 sm:gap-4">
              {featured.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Latest Arrivals — transparent so water-blue shows between each card */}
        <section className="bg-transparent py-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-[#0f1111]">
              New Arrivals in Store
            </h2>
            <Link
              to="/shop?sort=newest"
              className="text-xs sm:text-sm font-medium text-[#007185] hover:text-[#c45500] hover:underline"
            >
              Explore all products
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading products..." />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3 sm:gap-4">
              {latest.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Trust Strip */}
        <section className="bg-white p-5 rounded-sm shadow-xs grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[#fef8e7] text-[#c45500] flex items-center justify-center shrink-0">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-[#0f1111]">Fast &amp; Free Delivery</p>
              <p className="text-xs text-[#565959]">
                {freeShippingThreshold <= 0
                  ? 'Free shipping on all orders'
                  : `Free shipping on orders above ${formatPrice(freeShippingThreshold)}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[#fef8e7] text-[#c45500] flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-[#0f1111]">100% Secure Payments</p>
              <p className="text-xs text-[#565959]">JWT-protected accounts &amp; verified checkout</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[#fef8e7] text-[#c45500] flex items-center justify-center shrink-0">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-[#0f1111]">Easy Returns &amp; Tracking</p>
              <p className="text-xs text-[#565959]">Track every order from your account</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HomePage;
