import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PackageCheck,
  CheckCircle2,
  Clock,
  Search,
  ExternalLink,
  Mail,
  Phone,
} from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatPrice, getFallbackImage, resolveImageUrl } from '../../utils/format';

const FILTER_TABS = [
  { id: 'awaiting', label: 'Awaiting Inspection' },
  { id: 'restocked', label: 'Verified & Restocked' },
  { id: 'all', label: 'All Returned' },
];

const AdminReturnedProductsPage = () => {
  const { showToast } = useToast();
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('awaiting');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/orders/returns');
        const approved = (data.returns || []).filter(
          (o) => o.returnRequest?.status === 'Approved'
        );
        setReturns(approved);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [showToast]);

  const stats = useMemo(
    () => ({
      total: returns.length,
      awaiting: returns.filter((o) => !o.returnRequest?.stockRestored).length,
      restocked: returns.filter((o) => Boolean(o.returnRequest?.stockRestored)).length,
    }),
    [returns]
  );

  const visibleReturns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return returns.filter((o) => {
      const restocked = Boolean(o.returnRequest?.stockRestored);
      if (filter === 'awaiting' && restocked) return false;
      if (filter === 'restocked' && !restocked) return false;
      if (!q) return true;
      return (
        String(o.orderNumber || '').toLowerCase().includes(q) ||
        String(o.user?.name || '').toLowerCase().includes(q) ||
        String(o.returnRequest?.reason || '').toLowerCase().includes(q) ||
        (o.items || []).some((it) => String(it.name || '').toLowerCase().includes(q))
      );
    });
  }, [returns, filter, search]);

  const handleRestock = async (order) => {
    if (
      !window.confirm(
        `Confirm item(s) for Order #${order.orderNumber} are cleaned & verified and ready to add back to sellable stock?`
      )
    ) {
      return;
    }
    setBusyId(order._id);
    try {
      const { data } = await api.post(`/orders/${order._id}/return/restock`);
      setReturns((prev) => prev.map((o) => (o._id === order._id ? data.order : o)));
      showToast(data.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <AdminLayout
      title="Returned Products"
      subtitle="Inspect and clean approved returned products here before adding them back into live stock."
    >
      {loading ? (
        <LoadingSpinner label="Loading returned products..." />
      ) : (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-gray-500 border-b-4 border-b-[#232f3e] rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#565959]">
                Total Returned Orders
              </p>
              <p className="text-2xl font-extrabold text-[#131921] mt-1">{stats.total}</p>
            </div>
            <div className="bg-white border border-gray-500 border-b-4 border-b-[#f08804] rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Awaiting Inspection
              </p>
              <p className="text-2xl font-extrabold text-amber-700 mt-1">{stats.awaiting}</p>
            </div>
            <div className="bg-white border border-gray-500 border-b-4 border-b-emerald-600 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Verified &amp; Restocked
              </p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.restocked}</p>
            </div>
          </div>

          {/* Search & Tabs */}
          <div className="bg-white border border-gray-500 rounded-2xl p-4 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                    filter === tab.id
                      ? 'bg-[#232f3e] text-[#ffd814] border-[#232f3e]'
                      : 'bg-[#faf9f6] text-[#1F2937] border-gray-300 hover:border-[#131921]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="relative w-full lg:w-72">
              <Search className="h-4 w-4 text-[#565959] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product, order #, customer..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#faf9f6] border border-gray-300 rounded-xl focus:outline-none focus:border-[#131921]"
              />
            </div>
          </div>

          {/* List */}
          {visibleReturns.length === 0 ? (
            <div className="bg-white border border-gray-300 rounded-2xl p-12 text-center">
              <PackageCheck className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-[#131921]">
                {filter === 'awaiting'
                  ? 'No returned products waiting for inspection'
                  : 'No returned products found'}
              </p>
              <p className="text-xs text-[#565959] mt-1">
                Approved return requests from the Returns tab automatically appear here for verification and restocking.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleReturns.map((order) => {
                const req = order.returnRequest || {};
                const restocked = Boolean(req.stockRestored);
                return (
                  <article
                    key={order._id}
                    className={`bg-white border rounded-2xl p-5 shadow-xs space-y-4 ${
                      restocked ? 'border-emerald-400' : 'border-amber-400'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm sm:text-base font-extrabold text-[#131921]">
                            Order #{order.orderNumber || order._id.slice(-8).toUpperCase()}
                          </h3>
                          {restocked ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Verified &amp; Restocked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold">
                              <Clock className="h-3.5 w-3.5" />
                              Awaiting Inspection
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#565959]">
                          <span className="font-semibold text-[#131921]">
                            {order.user?.name || order.shippingAddress?.fullName}
                          </span>
                          {order.user?.email && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {order.user.email}
                            </span>
                          )}
                          {(order.shippingAddress?.phone || order.user?.phone) && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {order.shippingAddress?.phone || order.user?.phone}
                            </span>
                          )}
                          <span>Approved: {formatDateTime(req.resolvedAt || req.requestedAt)}</span>
                          {restocked && req.restockedAt && (
                            <span className="text-emerald-700 font-semibold">
                              Restocked: {formatDateTime(req.restockedAt)}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-base font-extrabold text-[#131921]">
                        {formatPrice(order.totalAmount)}
                      </p>
                    </div>

                    {/* Clickable Returned Items */}
                    <div className="flex flex-wrap gap-3">
                      {(order.items || []).map((it, idx) => {
                        const pid = it.product?._id || it.product;
                        const content = (
                          <>
                            <img
                              src={resolveImageUrl(it.image)}
                              alt={it.name}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = getFallbackImage(it.name);
                              }}
                              className="h-12 w-12 rounded-lg object-cover bg-white border border-gray-200 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#131921] group-hover:text-[#007185] truncate max-w-[200px] flex items-center gap-1">
                                <span className="truncate">{it.name}</span>
                                <ExternalLink className="h-3 w-3 shrink-0 opacity-60 group-hover:opacity-100" />
                              </p>
                              <p className="text-[11px] text-[#565959]">
                                Qty <strong>{it.quantity}</strong>
                                {it.size ? ` · ${it.size}` : ''} · {formatPrice(it.price)}
                              </p>
                            </div>
                          </>
                        );
                        return pid ? (
                          <Link
                            key={`${pid}-${idx}`}
                            to={`/products/${pid}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#faf9f6] hover:bg-amber-50 border border-gray-200 hover:border-[#131921] transition-colors"
                          >
                            {content}
                          </Link>
                        ) : (
                          <div
                            key={idx}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#faf9f6] border border-gray-200"
                          >
                            {content}
                          </div>
                        );
                      })}
                    </div>

                    {/* Return Reason & Note */}
                    <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 text-xs space-y-1">
                      <p className="font-extrabold text-[#131921]">
                        Return Reason: <span className="text-[#c45500]">{req.reason}</span>
                      </p>
                      {req.comment && (
                        <p className="text-[#374151]">Customer Note: “{req.comment}”</p>
                      )}
                      {req.adminNote && (
                        <p className="text-emerald-800 font-semibold pt-1 border-t border-amber-200">
                          Admin Note: {req.adminNote}
                        </p>
                      )}
                    </div>

                    {/* Restock Action */}
                    {!restocked && (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-200">
                        <p className="text-xs text-[#565959]">
                          Inspect &amp; clean the returned item(s) first, then add them back to sellable stock.
                        </p>
                        <button
                          type="button"
                          disabled={busyId === order._id}
                          onClick={() => handleRestock(order)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold disabled:opacity-60 whitespace-nowrap"
                        >
                          <PackageCheck className="h-4 w-4" />
                          {busyId === order._id ? 'Adding to Stock...' : 'Verify & Add to Stock'}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminReturnedProductsPage;
