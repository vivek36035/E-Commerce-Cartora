import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Truck, RotateCcw, Sparkles } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';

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

const HomePage = () => {
  const { isAuthenticated, isAdmin, user, adminLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);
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
          api.get('/products?featured=true&limit=4'),
          api.get('/products?sort=newest&limit=8'),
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

  return (
    <div className="bg-[#e3e6e6] pb-12">
      {/* Amazon-style Hero Banner */}
      <section className="relative max-w-[1440px] mx-auto">
        <div className="relative h-[300px] sm:h-[380px] overflow-hidden bg-gradient-to-r from-[#131921] via-[#232f3e] to-[#37475a]">
          <div className="max-w-7xl mx-auto h-full px-6 sm:px-10 flex items-center justify-between gap-8">
            <div className="max-w-xl text-white space-y-3 z-10 pb-10 sm:pb-14">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#febd69] text-[#131921] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                Great Deals Every Day
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                Everything you love, delivered fast.
              </h1>
              <p className="text-sm sm:text-base text-[#ddd]">
                Shop electronics, studio audio, apparel, and home essentials with instant checkout and order tracking.
              </p>
              <div className="pt-1 flex flex-wrap gap-3">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#ffd814] hover:bg-[#f7ca00] text-[#0f1111] text-sm font-bold transition-colors"
                >
                  Shop Today&apos;s Deals
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="hidden lg:block w-72 h-72 rounded-xl overflow-hidden shadow-2xl border-2 border-white/20 mb-8 shrink-0">
              <img
                src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=85"
                alt="Featured smartwatch"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          {/* Bottom gradient fade into #e3e6e6 */}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#e3e6e6] to-transparent" />
        </div>

        {/* Overlapping 4-Column Category Cards */}
        <div className="relative z-20 max-w-[1400px] mx-auto px-4 sm:px-6 -mt-16 sm:-mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORY_CARDS.map((cat) => (
            <Link
              key={cat.name}
              to={`/shop?category=${encodeURIComponent(cat.name)}`}
              className="bg-white p-5 rounded-sm shadow-xs hover:shadow-md transition-shadow flex flex-col"
            >
              <h2 className="text-lg font-bold text-[#0f1111] mb-3">{cat.title}</h2>
              <div className="aspect-[4/3] bg-[#f7f7f7] overflow-hidden mb-3">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>
              <span className="text-xs font-medium text-[#007185] hover:text-[#c45500] mt-auto">
                Shop now
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Main Content Sections */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 mt-8 space-y-8">
        {/* Featured Products */}
        <section className="bg-white p-5 sm:p-6 rounded-sm shadow-xs">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {featured.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Latest Arrivals */}
        <section className="bg-white p-5 sm:p-6 rounded-sm shadow-xs">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              <p className="text-xs text-[#565959]">Free shipping on orders above ₹1,999</p>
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
