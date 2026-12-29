import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Users, Eye, Mail, Phone, MapPin, Megaphone, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import CustomerDetailModal from '../../components/CustomerDetailModal';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, getInitials } from '../../utils/format';

const AdminCustomersPage = () => {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [sort, setSort] = useState('newest');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'blocked'
  const [selectedId, setSelectedId] = useState(() => searchParams.get('customerId') || null);
  const [announcements, setAnnouncements] = useState([]);
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annBusy, setAnnBusy] = useState(false);

  const loadAnnouncements = useCallback(async () => {
    try {
      const { data } = await api.get('/announcements');
      setAnnouncements(data.announcements || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ sort });
      if (search.trim()) params.set('search', search.trim());
      const { data } = await api.get(`/admin/customers?${params.toString()}`);
      setCustomers(data.customers || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, sort, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadCustomers, 200);
    return () => clearTimeout(timer);
  }, [loadCustomers]);

  const totalSpentAll = customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
  const blockedCount = customers.filter((c) => c.isBlocked).length;
  const visibleCustomers = customers.filter((c) => {
    if (statusFilter === 'blocked') return Boolean(c.isBlocked);
    if (statusFilter === 'active') return !c.isBlocked;
    return true;
  });

  return (
    <AdminLayout
      title="Customers Directory"
      subtitle="View all registered customers, their contact details, registration dates, and purchase history."
    >
      {/* Clickable Animated Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <button
          type="button"
          onClick={() => {
            setStatusFilter('all');
            setSort('newest');
          }}
          className="kpi-card-hover text-left bg-amber-50/70 border border-gray-500 border-b-4 border-b-[#f08804] rounded-2xl p-5 hover:bg-amber-50"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-[#565959]">
            Registered Customers
          </p>
          <p className="text-2xl font-extrabold text-[#131921] mt-1">{customers.length}</p>
          <p className="text-[11px] font-semibold text-[#c45500] mt-1">Click to view all →</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('active');
            setSort('orders_desc');
          }}
          className="kpi-card-hover text-left bg-emerald-50/70 border border-gray-500 border-b-4 border-b-emerald-600 rounded-2xl p-5 hover:bg-emerald-50"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-[#565959]">
            Active Buyers
          </p>
          <p className="text-2xl font-extrabold text-[#131921] mt-1">
            {customers.filter((c) => c.orderCount > 0).length}
          </p>
          <p className="text-[11px] font-semibold text-emerald-700 mt-1">Sort by most orders →</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('all');
            setSort('spent_desc');
          }}
          className="kpi-card-hover text-left bg-sky-50/70 border border-gray-500 border-b-4 border-b-[#232f3e] rounded-2xl p-5 hover:bg-sky-50"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-[#565959]">
            Combined Lifetime Value
          </p>
          <p className="text-2xl font-extrabold text-[#131921] mt-1">{formatPrice(totalSpentAll)}</p>
          <p className="text-[11px] font-semibold text-[#232f3e] mt-1">Sort by highest spend →</p>
        </button>
      </div>

      {/* Send Announcement to All Customers */}
      <div className="bg-amber-50/50 border border-gray-500 rounded-2xl p-5 mb-6 space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-[#c45500]" />
          <h2 className="text-base font-extrabold text-[#131921]">
            Send Announcement to All Customers
          </h2>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!annTitle.trim() || !annMsg.trim()) return;
            setAnnBusy(true);
            try {
              const { data } = await api.post('/announcements', {
                title: annTitle.trim(),
                message: annMsg.trim(),
              });
              setAnnouncements((prev) => [data.announcement, ...prev]);
              setAnnTitle('');
              setAnnMsg('');
              showToast('Announcement sent to customer notifications!');
            } catch (err) {
              showToast(err.message, 'error');
            } finally {
              setAnnBusy(false);
            }
          }}
          className="grid sm:grid-cols-12 gap-3 items-start"
        >
          <input
            type="text"
            required
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Title (e.g. Festive Sale 30% Off!)"
            className="sm:col-span-4 px-3.5 py-2 text-sm bg-white border border-gray-500 rounded-xl focus:outline-none focus:border-[#131921]"
          />
          <input
            type="text"
            required
            value={annMsg}
            onChange={(e) => setAnnMsg(e.target.value)}
            placeholder="Message shown in every customer's notification bell..."
            className="sm:col-span-6 px-3.5 py-2 text-sm bg-white border border-gray-500 rounded-xl focus:outline-none focus:border-[#131921]"
          />
          <button
            type="submit"
            disabled={annBusy}
            className="sm:col-span-2 w-full px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-60"
          >
            {annBusy ? 'Sending...' : 'Send Now'}
          </button>
        </form>

        {announcements.length > 0 && (
          <div className="divide-y divide-amber-200/80 border-t border-amber-200/80 pt-2">
            {announcements.slice(0, 3).map((a) => (
              <div key={a._id} className="py-2 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-[#131921] truncate">{a.title}</p>
                  <p className="text-[#565959] truncate">{a.message}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await api.delete(`/announcements/${a._id}`);
                      setAnnouncements((prev) => prev.filter((x) => x._id !== a._id));
                      showToast('Announcement deleted');
                    } catch (err) {
                      showToast(err.message, 'error');
                    }
                  }}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0"
                  aria-label="Delete announcement"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Filter Pills: All / Active / Blocked */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {[
          { id: 'all', label: `All Customers (${customers.length})` },
          { id: 'active', label: `Active (${customers.length - blockedCount})` },
          { id: 'blocked', label: `Blocked (${blockedCount})` },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setStatusFilter(pill.id)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              statusFilter === pill.id
                ? pill.id === 'blocked'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-[#232f3e] text-[#febd69] border-[#232f3e]'
                : 'bg-white text-[#131921] border-[#d5d9d9] hover:border-[#232f3e]'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#66635c] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, or city..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#e7e4dc] rounded-full focus:outline-none focus:border-[#111111]"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-4 py-2.5 text-sm bg-white border border-[#e7e4dc] rounded-full focus:outline-none focus:border-[#111111] font-medium"
        >
          <option value="newest">Newest Registered</option>
          <option value="oldest">Oldest First</option>
          <option value="name_asc">Name: A to Z</option>
          <option value="spent_desc">Highest Spend</option>
          <option value="orders_desc">Most Orders</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#e7e4dc] rounded-3xl overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading customers..." />
        ) : customers.length === 0 ? (
          <div className="p-14 text-center">
            <Users className="h-10 w-10 text-[#a8a49a] mx-auto mb-3" />
            <p className="text-base font-semibold text-[#111111] mb-1">No customers found</p>
            <p className="text-sm text-[#66635c]">
              Registered users will automatically appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#faf9f6] border-b border-[#e7e4dc] text-[11px] uppercase tracking-wider text-[#66635c]">
                <tr>
                  <th className="px-6 py-3.5 font-semibold">Customer</th>
                  <th className="px-4 py-3.5 font-semibold">Contact</th>
                  <th className="px-4 py-3.5 font-semibold">City</th>
                  <th className="px-4 py-3.5 font-semibold">Joined</th>
                  <th className="px-4 py-3.5 font-semibold text-center">Orders</th>
                  <th className="px-4 py-3.5 font-semibold text-right">Total Spent</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ede6]">
                {visibleCustomers.map((customer) => (
                  <tr
                    key={customer._id}
                    className="hover:bg-[#faf9f6]/70 transition-colors cursor-pointer"
                    onClick={() => setSelectedId(customer._id)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <div className="h-10 w-10 rounded-full bg-[#111111] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(customer.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-[#111111] truncate">{customer.name}</p>
                            {customer.isBlocked && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-bold shrink-0">
                                Blocked
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#66635c] flex items-center gap-1 truncate">
                            <Mail className="h-3 w-3" />
                            {customer.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-[#524f49] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <Phone className="h-3.5 w-3.5 text-[#8e8a80]" />
                        {customer.phone || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-[#524f49] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-xs">
                        <MapPin className="h-3.5 w-3.5 text-[#8e8a80]" />
                        {customer.address?.city || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-[#66635c] whitespace-nowrap">
                      {formatDate(customer.createdAt)}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#f2f0ea] text-[#111111] text-xs font-semibold">
                        {customer.orderCount || 0}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right font-bold text-[#111111] whitespace-nowrap">
                      {formatPrice(customer.totalSpent || 0)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(customer._id);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#e7e4dc] bg-white text-xs font-semibold text-[#111111] hover:border-[#111111] transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CustomerDetailModal
        customerId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={() => loadCustomers()}
      />
    </AdminLayout>
  );
};

export default AdminCustomersPage;
