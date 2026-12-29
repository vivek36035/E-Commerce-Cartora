import { useEffect, useState, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  Users,
  ShoppingCart,
  ArrowLeft,
  LogOut,
  Bell,
  AlertTriangle,
  TrendingUp,
  Megaphone,
  Settings,
  Star,
  RotateCcw,
  PackageCheck,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/format';
import {
  clearAllNotifs,
  getNotifState,
  markNotifsSeen,
  subscribeNotifs,
} from '../utils/notifications';

const getStockAlertKey = (item) => {
  const sig = (item.lowVariants || []).map((v) => `${v.label}:${v.stock}`).join('|');
  return `stk-${item.id}-${sig}`;
};

const getReturnAlertKey = (order) =>
  `retreq-${order._id}-${order.returnRequest?.requestedAt || ''}`;

const AdminLayout = ({ title, subtitle, actions, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [lowStockItems, setLowStockItems] = useState([]);
  const [pendingReturns, setPendingReturns] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [expandedAlertId, setExpandedAlertId] = useState(null);
  const [notifVersion, setNotifVersion] = useState(0);
  const notifRef = useRef(null);

  useEffect(() => {
    const loadAlerts = async () => {
      try {
        const [prodRes, retRes] = await Promise.all([
          api.get('/products?limit=100'),
          api.get('/orders/returns'),
        ]);
        const alerts = [];
        for (const p of prodRes.data?.products || []) {
          if (Array.isArray(p.variantStock) && p.variantStock.length > 0) {
            const lowVariants = p.variantStock
              .map((vs) => ({ label: vs.label, stock: Number(vs?.stock ?? 0) }))
              .filter((vs) => vs.stock <= 5);
            if (lowVariants.length > 0) {
              alerts.push({
                id: p._id,
                name: p.name,
                category: p.category,
                totalStock: Number(p.stock ?? 0),
                lowVariants,
              });
            }
          } else if ((p.stock ?? 0) <= 5) {
            alerts.push({
              id: p._id,
              name: p.name,
              category: p.category,
              totalStock: Number(p.stock ?? 0),
              lowVariants: [{ label: 'Total', stock: Number(p.stock ?? 0) }],
            });
          }
        }
        setLowStockItems(alerts);
        setPendingReturns(
          (retRes.data?.returns || []).filter((o) => o.returnRequest?.status === 'Pending')
        );
      } catch {
        // silent fail for header notification badge
      }
    };
    loadAlerts();
  }, []);

  useEffect(() => {
    const onOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    const unsub = subscribeNotifs(() => setNotifVersion((v) => v + 1));
    return () => {
      document.removeEventListener('mousedown', onOutside);
      unsub();
    };
  }, []);

  const adminNotifKey = `admin_${user?._id || 'console'}`;
  const notifState = getNotifState(adminNotifKey);
  void notifVersion;
  const visibleReturnItems = pendingReturns.filter(
    (order) => !notifState.cleared.has(getReturnAlertKey(order))
  );
  const visibleStockItems = lowStockItems.filter(
    (item) => !notifState.cleared.has(getStockAlertKey(item))
  );
  const visibleAlertKeys = [
    ...visibleReturnItems.map(getReturnAlertKey),
    ...visibleStockItems.map(getStockAlertKey),
  ];
  const unreadStockCount = visibleAlertKeys.filter((k) => !notifState.seen.has(k)).length;

  const handleToggleStockNotifs = () => {
    const nextOpen = !notifOpen;
    setNotifOpen(nextOpen);
    if (nextOpen && unreadStockCount > 0) {
      markNotifsSeen(adminNotifKey, visibleAlertKeys);
    }
  };

  const handleClearStockNotifs = () => {
    if (visibleAlertKeys.length === 0) return;
    clearAllNotifs(adminNotifKey, visibleAlertKeys);
  };

  const links = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/analytics', label: 'Analytics', icon: TrendingUp },
    { to: '/admin/products', label: 'Products', icon: Package },
    { to: '/admin/categories', label: 'Categories', icon: Tags },
    { to: '/admin/customers', label: 'Customers', icon: Users },
    { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
    { to: '/admin/returns', label: 'Returns', icon: RotateCcw },
    { to: '/admin/returned-products', label: 'Returned Products', icon: PackageCheck },
    { to: '/admin/reviews', label: 'Reviews', icon: Star },
    { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/admin/settings', label: 'Offers & Delivery', icon: Settings },
  ];

  const handleLogout = () => {
    if (!logout()) return;
    navigate('/');
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-gradient-to-b from-[#e0f2fe] via-[#d2eefc] to-[#e0f2fe] flex flex-col lg:flex-row">
      {/* Sidebar — fixed full viewport height */}
      <aside className="lg:w-64 lg:h-screen lg:overflow-y-auto overscroll-contain bg-[#111111] text-white shrink-0 flex flex-col">
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between lg:block">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#b45309] text-white flex items-center justify-center font-serif text-lg">
              C
            </div>
            <div>
              <p className="text-sm font-bold leading-none">Cartora</p>
              <p className="text-[10px] uppercase tracking-widest text-amber-400 mt-1">
                Admin Console
              </p>
            </div>
          </Link>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible flex-1">
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-white text-[#111111]'
                    : 'text-[#bdb8ad] hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:block p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="h-9 w-9 rounded-full bg-white/15 flex items-center justify-center text-xs font-bold">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{user?.name}</p>
              <p className="text-[11px] text-[#a8a49a] truncate">{user?.email}</p>
            </div>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#d6d3cb] hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-500/15 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main — independent scroll container */}
      <div className="flex-1 min-w-0 flex flex-col lg:h-screen lg:overflow-y-auto overscroll-contain">
        <header className="bg-[#ffd814] px-4 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] leading-tight">
              {title}
            </h1>
            {subtitle && <p className="text-sm font-medium text-[#1F2937]/80 mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2.5">
            {/* Notification Bell for Low/Out-of-Stock Products */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleToggleStockNotifs}
                className="relative p-2.5 rounded-full bg-[#faf9f6] border border-[#e7e4dc] hover:border-[#b45309] text-[#111111] transition-colors"
                aria-label="Stock notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadStockCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#c45500] text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                    {unreadStockCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-gray-500 shadow-2xl overflow-hidden z-50">
                  <div className="px-4 py-3 bg-[#232f3e] text-white border-b-2 border-[#f08804] flex items-center justify-between gap-2">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 text-[#febd69]" />
                      Alerts ({visibleReturnItems.length + visibleStockItems.length})
                    </span>
                    <div className="flex items-center gap-2.5">
                      {visibleAlertKeys.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearStockNotifs}
                          className="text-[11px] text-rose-300 hover:underline font-semibold"
                        >
                          Clear All
                        </button>
                      )}
                      {visibleReturnItems.length > 0 && (
                        <Link
                          to="/admin/returns"
                          onClick={() => setNotifOpen(false)}
                          className="text-[11px] text-[#febd69] hover:underline font-semibold"
                        >
                          Returns
                        </Link>
                      )}
                      {visibleStockItems.length > 0 && (
                        <Link
                          to="/admin/products"
                          onClick={() => setNotifOpen(false)}
                          className="text-[11px] text-[#febd69] hover:underline font-semibold"
                        >
                          Products
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#eee]">
                    {visibleReturnItems.map((order) => (
                      <Link
                        key={order._id}
                        to="/admin/returns"
                        onClick={() => setNotifOpen(false)}
                        className="block px-4 py-3 bg-amber-50/70 hover:bg-amber-100/70 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#232f3e] text-[#febd69] text-[9px] font-bold uppercase tracking-wider">
                            <RotateCcw className="h-2.5 w-2.5" />
                            Return Request
                          </span>
                          <span className="text-[10px] font-bold text-[#c45500]">
                            #{order.orderNumber || order._id.slice(-6).toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-[#131921] mt-1 truncate">
                          {order.user?.name || order.shippingAddress?.fullName || 'Customer'} —{' '}
                          {order.returnRequest?.reason}
                        </p>
                        <p className="text-[11px] text-[#565959] mt-0.5">
                          Click to verify &amp; approve/reject →
                        </p>
                      </Link>
                    ))}
                    {visibleReturnItems.length === 0 && visibleStockItems.length === 0 ? (
                      <p className="p-4 text-xs text-center text-[#565959]">
                        No new alerts right now.
                      </p>
                    ) : (
                      visibleStockItems.map((item) => {
                        const isExpanded = expandedAlertId === item.id;
                        const hasOutOfStock = item.lowVariants.some((v) => v.stock <= 0);
                        return (
                          <div key={item.id} className="bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedAlertId((prev) => (prev === item.id ? null : item.id))
                              }
                              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-amber-50/70 transition-colors cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#111111] truncate">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-[#66635c]">
                                  {item.category} · Click to view stock
                                </p>
                              </div>
                              <span
                                className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  hasOutOfStock
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {item.lowVariants.length === 1 && item.lowVariants[0].stock <= 0
                                  ? 'Out of Stock'
                                  : item.lowVariants.length === 1
                                  ? `${item.lowVariants[0].stock} left`
                                  : `${item.lowVariants.length} low variants`}
                              </span>
                            </button>

                            {isExpanded && (
                              <div className="px-4 pb-3 pt-1 bg-amber-50/50 space-y-2 border-t border-amber-100">
                                <div className="flex flex-wrap gap-1.5">
                                  {item.lowVariants.map((v) => (
                                    <span
                                      key={v.label}
                                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                                        v.stock <= 0
                                          ? 'bg-rose-100 text-rose-800 border-rose-200'
                                          : 'bg-white text-[#1F2937] border-amber-300'
                                      }`}
                                    >
                                      {v.label}: {v.stock <= 0 ? 'Out of Stock' : `${v.stock} left`}
                                    </span>
                                  ))}
                                </div>
                                <Link
                                  to="/admin/products"
                                  onClick={() => setNotifOpen(false)}
                                  className="inline-block text-[11px] font-bold text-[#007185] hover:underline"
                                >
                                  Restock in Products →
                                </Link>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/"
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#e7e4dc] text-xs font-semibold text-[#111111]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Store
            </Link>
            {actions}
          </div>
        </header>

        <main className="p-4 sm:p-8 flex-1 max-w-7xl w-full">{children}</main>
      </div>
    </div>
  );
};

export default AdminLayout;
