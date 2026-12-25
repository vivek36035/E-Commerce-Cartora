import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  Package,
  Users,
  ShoppingCart,
  Plus,
  ArrowRight,
  AlertTriangle,
  BarChart3,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import ProductFormModal from '../../components/ProductFormModal';
import {
  formatDate,
  formatPrice,
  getInitials,
  ORDER_STATUS_STYLES,
} from '../../utils/format';

const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [recentCustomers, setRecentCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [revModalOpen, setRevModalOpen] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/stats');
      setStats(data.stats);
      setRecentOrders(data.recentOrders || []);
      setRecentCustomers(data.recentCustomers || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatPrice(stats?.totalRevenue || 0),
      icon: IndianRupee,
      tone: 'bg-[#232f3e] text-[#febd69] border-[#232f3e]',
      to: '/admin/analytics',
    },
    {
      label: 'Total Customers',
      value: stats?.totalCustomers ?? 0,
      icon: Users,
      tone: 'bg-[#232f3e] text-[#febd69] border-[#232f3e]',
      to: '/admin/customers',
    },
    {
      label: 'Catalog Products',
      value: stats?.totalProducts ?? 0,
      icon: Package,
      tone: 'bg-[#232f3e] text-[#febd69] border-[#232f3e]',
      to: '/admin/products',
    },
    {
      label: 'Total Orders',
      value: stats?.totalOrders ?? 0,
      icon: ShoppingCart,
      tone: 'bg-[#232f3e] text-[#febd69] border-[#232f3e]',
      to: '/admin/orders',
    },
  ];

  return (
    <AdminLayout
      title="Dashboard Overview"
      subtitle="Live metrics across products, customers, and orders."
      actions={
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#232f3e] hover:bg-[#131921] border border-[#131921] text-white text-sm font-bold shadow-xs transition-colors"
        >
          <Plus className="h-4 w-4 text-[#febd69]" />
          Add Product
        </button>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading store metrics..." />
      ) : (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {kpis.map((kpi, idx) => {
              const card = (
                <div
                  style={{ animationDelay: `${idx * 70}ms` }}
                  className="animate-card-in kpi-card-hover bg-white border border-gray-500 border-b-4 border-b-[#f08804] rounded-xl p-5 hover:bg-amber-50/50 h-full cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#565959]">
                      {kpi.label}
                    </span>
                    <div className={`h-9 w-9 rounded-lg border flex items-center justify-center ${kpi.tone}`}>
                      <kpi.icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-3xl font-extrabold tracking-tight text-[#131921]">
                    {kpi.value}
                  </p>
                </div>
              );
              if (kpi.onClick) {
                return (
                  <button
                    key={kpi.label}
                    type="button"
                    onClick={kpi.onClick}
                    className="text-left w-full"
                  >
                    {card}
                  </button>
                );
              }
              return kpi.to ? (
                <Link key={kpi.label} to={kpi.to} className="block">
                  {card}
                </Link>
              ) : (
                <div key={kpi.label}>{card}</div>
              );
            })}
          </div>

          {stats?.lowStockCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 border border-amber-200 px-5 py-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0" />
                <p className="text-sm font-medium text-amber-900">
                  <strong>{stats.lowStockCount}</strong> product(s) are running low on stock (5 or fewer units left).
                </p>
              </div>
              <Link
                to="/admin/products"
                className="text-xs font-bold text-amber-900 underline"
              >
                Manage Inventory
              </Link>
            </div>
          )}

          {/* Two Column Lists */}
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Recent Orders */}
            <section className="lg:col-span-7 bg-white border border-[#e7e4dc] rounded-3xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#e7e4dc] flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111111]">Recent Orders</h2>
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#b45309] hover:underline"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {recentOrders.length === 0 ? (
                <p className="p-8 text-sm text-[#66635c] text-center">No orders yet.</p>
              ) : (
                <div className="divide-y divide-[#f0ede6]">
                  {recentOrders.map((ord) => (
                    <div key={ord._id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#111111]">{ord.orderNumber}</p>
                        <p className="text-xs text-[#66635c] truncate">
                          {ord.user?.name || 'Customer'} · {formatDate(ord.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            ORDER_STATUS_STYLES[ord.status] || 'bg-neutral-100 text-neutral-700'
                          }`}
                        >
                          {ord.status}
                        </span>
                        <span className="text-sm font-bold text-[#111111] min-w-[76px] text-right">
                          {formatPrice(ord.totalAmount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recently Registered Customers */}
            <section className="lg:col-span-5 bg-white border border-[#e7e4dc] rounded-3xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#e7e4dc] flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111111]">Newest Customers</h2>
                <Link
                  to="/admin/customers"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#b45309] hover:underline"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {recentCustomers.length === 0 ? (
                <p className="p-8 text-sm text-[#66635c] text-center">No registered customers yet.</p>
              ) : (
                <div className="divide-y divide-[#f0ede6]">
                  {recentCustomers.map((cust) => (
                    <div key={cust._id} className="px-6 py-3.5 flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-[#f2f0ea] text-[#111111] text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(cust.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#111111] truncate">{cust.name}</p>
                        <p className="text-xs text-[#66635c] truncate">{cust.email}</p>
                      </div>
                      <span className="text-[11px] text-[#8e8a80] shrink-0">
                        {formatDate(cust.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      <ProductFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        product={null}
        onSaved={() => loadDashboard()}
      />

      {/* Revenue History & Visualization Chart Modal */}
      {revModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRevModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-gray-500 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="px-6 py-4 bg-[#232f3e] text-white border-b-2 border-[#f08804] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-[#febd69]" />
                <h3 className="text-lg font-bold">Revenue History &amp; Analytics</h3>
              </div>
              <button
                type="button"
                onClick={() => setRevModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Summary Row */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-amber-50/70 border border-gray-500">
                  <p className="text-[10px] font-bold uppercase text-[#565959]">Total Revenue</p>
                  <p className="text-lg font-extrabold text-[#131921] mt-0.5">
                    {formatPrice(stats?.totalRevenue || 0)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50/70 border border-gray-500">
                  <p className="text-[10px] font-bold uppercase text-[#565959]">Orders</p>
                  <p className="text-lg font-extrabold text-[#131921] mt-0.5">
                    {stats?.totalOrders || 0}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50/70 border border-gray-500">
                  <p className="text-[10px] font-bold uppercase text-[#565959]">Avg Order</p>
                  <p className="text-lg font-extrabold text-[#c45500] mt-0.5">
                    {formatPrice(
                      stats?.totalOrders ? Math.round((stats.totalRevenue || 0) / stats.totalOrders) : 0
                    )}
                  </p>
                </div>
              </div>

              {/* Bar Chart */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#565959] mb-3">
                  Recent Order Revenue Chart
                </h4>
                {recentOrders.length === 0 ? (
                  <p className="text-xs text-[#565959] py-6 text-center bg-[#faf9f6] rounded-xl">
                    No orders yet to chart.
                  </p>
                ) : (
                  <div className="bg-[#faf9f6] border border-[#ddd] rounded-xl p-4">
                    <div className="h-44 flex items-end justify-around gap-3">
                      {(() => {
                        const maxVal = Math.max(...recentOrders.map((o) => o.totalAmount || 1), 1);
                        return recentOrders.map((o) => {
                          const pct = Math.max(8, Math.round(((o.totalAmount || 0) / maxVal) * 100));
                          return (
                            <div key={o._id} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                              <span className="text-[10px] font-bold text-[#131921]">
                                {formatPrice(o.totalAmount || 0)}
                              </span>
                              <div
                                className="w-full max-w-[44px] rounded-t-md bg-gradient-to-t from-[#232f3e] to-[#f08804] transition-all duration-500"
                                style={{ height: `${pct}%` }}
                                title={`${o.orderNumber || o._id.slice(-6)} — ${formatPrice(o.totalAmount || 0)}`}
                              />
                              <span className="text-[10px] text-[#565959] truncate max-w-[60px]">
                                #{(o.orderNumber || o._id.slice(-4)).slice(-4)}
                              </span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}
              </div>

              {/* Revenue History Table */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#565959] mb-2">
                  Revenue History
                </h4>
                <div className="border border-[#ddd] rounded-xl overflow-hidden divide-y divide-[#eee]">
                  {recentOrders.map((o) => (
                    <div key={o._id} className="px-4 py-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-[#131921]">
                          #{o.orderNumber || o._id.slice(-8).toUpperCase()}
                        </p>
                        <p className="text-[#565959]">
                          {o.user?.name || 'Customer'} · {formatDate(o.createdAt)}
                        </p>
                      </div>
                      <span className="font-extrabold text-emerald-700">
                        +{formatPrice(o.totalAmount || 0)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminDashboardPage;
