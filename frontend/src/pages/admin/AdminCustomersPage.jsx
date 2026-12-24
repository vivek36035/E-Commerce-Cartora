import { useCallback, useEffect, useState } from 'react';
import { Search, Users, Eye, Mail, Phone, MapPin } from 'lucide-react';
import api from '../../api/axios';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import CustomerDetailModal from '../../components/CustomerDetailModal';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, getInitials } from '../../utils/format';

const AdminCustomersPage = () => {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [selectedId, setSelectedId] = useState(null);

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

  return (
    <AdminLayout
      title="Customers Directory"
      subtitle="View all registered customers, their contact details, registration dates, and purchase history."
    >
      {/* Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-[#e7e4dc] rounded-2xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#66635c]">
            Registered Customers
          </p>
          <p className="text-2xl font-bold text-[#111111] mt-1">{customers.length}</p>
        </div>
        <div className="bg-white border border-[#e7e4dc] rounded-2xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#66635c]">
            Active Buyers
          </p>
          <p className="text-2xl font-bold text-[#111111] mt-1">
            {customers.filter((c) => c.orderCount > 0).length}
          </p>
        </div>
        <div className="bg-white border border-[#e7e4dc] rounded-2xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#66635c]">
            Combined Lifetime Value
          </p>
          <p className="text-2xl font-bold text-[#111111] mt-1">{formatPrice(totalSpentAll)}</p>
        </div>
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
                {customers.map((customer) => (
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
                          <p className="font-semibold text-[#111111] truncate">{customer.name}</p>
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

      <CustomerDetailModal customerId={selectedId} onClose={() => setSelectedId(null)} />
    </AdminLayout>
  );
};

export default AdminCustomersPage;
