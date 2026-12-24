import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Search,
  MapPin,
  User,
  LogOut,
  LayoutDashboard,
  Package,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

const CATEGORIES = ['All', 'Audio', 'Electronics', 'Apparel', 'Home & Living', 'Accessories'];

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount, setDrawerOpen } = useCart();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [searchCategory, setSearchCategory] = useState('All');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (searchCategory !== 'All') params.set('category', searchCategory);
    const qs = params.toString();
    navigate(qs ? `/shop?${qs}` : '/shop');
    setMobileOpen(false);
  };

  const handleLogout = () => {
    if (!logout()) return;
    setMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 text-white">
      {/* Main Amazon-style Dark Navy Bar */}
      <div className="bg-[#131921]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-15 flex items-center gap-2 sm:gap-4">
          {/* Brand */}
          <Link
            to="/"
            className="flex flex-col justify-center px-2 py-1 rounded border border-transparent hover:border-white shrink-0"
          >
            <span className="text-lg sm:text-xl font-extrabold tracking-tight leading-none">
              cartora<span className="text-[#febd69]">.in</span>
            </span>
            <span className="w-12 h-0.5 bg-[#f90] rounded-full mt-0.5" />
          </Link>

          {/* Deliver to */}
          <div className="hidden xl:flex items-center gap-1 px-2 py-1 rounded border border-transparent hover:border-white cursor-default shrink-0">
            <MapPin className="h-4 w-4 text-white mt-2" />
            <div className="leading-tight">
              <p className="text-[11px] text-[#ccc]">
                Deliver to {user?.name ? user.name.split(' ')[0] : 'Customer'}
              </p>
              <p className="text-xs font-bold text-white">
                {user?.address?.city || 'India'}
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 items-center h-10 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[#f90]"
          >
            <select
              value={searchCategory}
              onChange={(e) => setSearchCategory(e.target.value)}
              aria-label="Search category"
              className="h-full bg-[#e6e6e6] hover:bg-[#d4d4d4] text-[#333] text-xs font-medium px-2.5 border-r border-[#cdcdcd] focus:outline-none cursor-pointer"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Cartora.in for audio, electronics, apparel..."
              className="flex-1 h-full px-3 text-sm text-[#0f1111] placeholder-[#767676] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="h-full px-4 bg-[#febd69] hover:bg-[#f3a847] text-[#131921] transition-colors cursor-pointer"
            >
              <Search className="h-5 w-5" />
            </button>
          </form>

          {/* Right Actions */}
          <div className="flex items-center gap-1 sm:gap-2 ml-auto md:ml-0">
            {/* Account / Login or Register */}
            {!isAuthenticated ? (
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-md bg-[#febd69] hover:bg-[#f3a847] text-[#131921] text-xs sm:text-sm font-bold whitespace-nowrap transition-colors"
              >
                Login / Register
              </Link>
            ) : (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded border border-transparent hover:border-white text-left cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-bold text-white">
                    {user?.name?.split(' ')[0]}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#ccc]" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-1.5 w-56 rounded-md bg-white text-[#0f1111] border border-[#ddd] shadow-xl py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#eee]">
                      <p className="text-xs font-bold text-[#0f1111] truncate">{user?.name}</p>
                      <p className="text-[11px] text-[#565959] truncate">{user?.email}</p>
                    </div>

                    <div className="pt-1 space-y-0.5 text-xs">
                      <Link
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 hover:bg-[#f7fafa] hover:text-[#c45500]"
                      >
                        <User className="h-4 w-4 text-[#565959]" />
                        Your Account
                      </Link>
                      <Link
                        to="/profile?tab=orders"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 hover:bg-[#f7fafa] hover:text-[#c45500]"
                      >
                        <Package className="h-4 w-4 text-[#565959]" />
                        Your Orders
                      </Link>

                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 font-semibold text-[#c45500] bg-[#fef8e7] hover:bg-[#fdf0cc]"
                        >
                          <LayoutDashboard className="h-4 w-4" />
                          Admin Console
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-700 hover:bg-rose-50 border-t border-[#eee] mt-1"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Returns & Orders */}
            <Link
              to="/profile?tab=orders"
              className="hidden sm:flex flex-col px-2.5 py-1 rounded border border-transparent hover:border-white leading-tight"
            >
              <span className="text-[11px] text-[#ccc]">Returns</span>
              <span className="text-xs sm:text-sm font-bold text-white">&amp; Orders</span>
            </Link>

            {/* Cart */}
            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) {
                  showToast('Please login first to access your cart', 'error');
                  navigate('/login', { state: { from: '/cart' } });
                  return;
                }
                setDrawerOpen(true);
              }}
              className="relative flex items-end gap-1 px-2.5 py-1.5 rounded border border-transparent hover:border-white cursor-pointer"
              aria-label="Open cart"
            >
              <div className="relative">
                <ShoppingCart className="h-7 w-7 text-white" />
                <span className="absolute -top-1.5 left-3 min-w-[18px] h-[18px] px-1 rounded-full bg-[#f08804] text-[#131921] text-[11px] font-extrabold flex items-center justify-center">
                  {itemCount}
                </span>
              </div>
              <span className="hidden sm:inline text-xs font-bold">Cart</span>
            </button>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden p-2 rounded border border-transparent hover:border-white"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Secondary Sub-Nav Bar */}
      <div className="bg-[#232f3e] text-xs font-medium">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-9 flex items-center gap-4 overflow-x-auto whitespace-nowrap">
          <Link to="/shop" className="px-2 py-1 rounded border border-transparent hover:border-white font-bold">
            All
          </Link>
          <Link to="/shop?category=Electronics" className="px-2 py-1 rounded border border-transparent hover:border-white">
            Electronics
          </Link>
          <Link to="/shop?category=Audio" className="px-2 py-1 rounded border border-transparent hover:border-white">
            Audio
          </Link>
          <Link to="/shop?category=Apparel" className="px-2 py-1 rounded border border-transparent hover:border-white">
            Apparel
          </Link>
          <Link to="/shop?category=Home+%26+Living" className="px-2 py-1 rounded border border-transparent hover:border-white">
            Home &amp; Living
          </Link>
          <Link to="/shop?sort=price-asc" className="px-2 py-1 rounded border border-transparent hover:border-white">
            Today&apos;s Deals
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="ml-auto px-2.5 py-0.5 rounded bg-[#febd69]/15 text-[#febd69] border border-[#febd69]/40 hover:bg-[#febd69]/25 font-semibold"
            >
              Admin Console
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#232f3e] border-t border-white/10 px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="flex rounded-md overflow-hidden bg-white">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Cartora.in..."
              className="flex-1 px-3 py-2 text-sm text-[#0f1111] focus:outline-none"
            />
            <button type="submit" className="px-3 bg-[#febd69] text-[#131921]">
              <Search className="h-4 w-4" />
            </button>
          </form>
          <div className="flex flex-col space-y-1 text-sm">
            <Link to="/" onClick={() => setMobileOpen(false)} className="px-2 py-1.5 rounded hover:bg-white/10">
              Home
            </Link>
            <Link to="/shop" onClick={() => setMobileOpen(false)} className="px-2 py-1.5 rounded hover:bg-white/10">
              Shop All
            </Link>
            <Link to="/cart" onClick={() => setMobileOpen(false)} className="px-2 py-1.5 rounded hover:bg-white/10">
              Cart ({itemCount})
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-2 py-1.5 rounded text-[#febd69] font-semibold hover:bg-white/10"
              >
                Admin Console
              </Link>
            )}
            {!isAuthenticated && (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center text-xs font-semibold bg-[#ffd814] text-[#0f1111] py-2 rounded"
                >
                  Customer Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="text-center text-xs font-semibold border border-white/30 text-white py-2 rounded"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
