import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Phone,
  Mail,
  ExternalLink,
} from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatPrice, getFallbackImage, resolveImageUrl } from '../../utils/format';

const FILTER_TABS = [
  { id: 'all', label: 'All Returns' },
  { id: 'Pending', label: 'Pending' },
  { id: 'Approved', label: 'Approved' },
  { id: 'Rejected', label: 'Rejected' },
];

const RETURN_BADGE = {
  Pending: 'bg-amber-100 text-amber-900 border-amber-300',
  Approved: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  Rejected: 'bg-rose-100 text-rose-800 border-rose-300',
};

const AdminReturnsPage = () => {
  const { showToast } = useToast();
  const [returns, setReturns] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [notes, setNotes] = useState({});
  const [busyId, setBusyId] = useState('');

  const loadReturns = async () => {
    try {
      const { data } = await api.get('/orders/returns');
      setReturns(data.returns || []);
      setStats(data.stats || { total: 0, pending: 0, approved: 0, rejected: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReturns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredReturns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return returns.filter((o) => {
      const rStatus = o.returnRequest?.status || 'None';
      if (filter !== 'all' && rStatus !== filter) return false;
      if (!q) return true;
      return (
        String(o.orderNumber || '').toLowerCase().includes(q) ||
        String(o.user?.name || '').toLowerCase().includes(q) ||
        String(o.user?.email || '').toLowerCase().includes(q) ||
        String(o.returnRequest?.reason || '').toLowerCase().includes(q) ||
        (o.items || []).some((it) => String(it.name || '').toLowerCase().includes(q))
      );
    });
  }, [returns, filter, search]);

  const handleResolve = async (order, action) => {
    const label =
      action === 'Approved'
        ? 'approve this return (stock will NOT be added until you verify & restock it)'
        : 'reject this return request';
    if (!window.confirm(`Are you sure you want to ${label} for Order #${order.orderNumber}?`)) {
      return;
    }
    setBusyId(`${order._id}-${action}`);
    try {
      const adminNote = (notes[order._id] ?? order.returnRequest?.adminNote ?? '').trim();
      const { data } = await api.patch(`/orders/${order._id}/return`, { action, adminNote });
      const next = returns.map((o) => (o._id === order._id ? data.order : o));
      setReturns(next);
      setStats({
        total: next.length,
        pending: next.filter((o) => o.returnRequest?.status === 'Pending').length,
        approved: next.filter((o) => o.returnRequest?.status === 'Approved').length,
        rejected: next.filter((o) => o.returnRequest?.status === 'Rejected').length,
      });
      showToast(data.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleRestock = async (order) => {
    if (
      !window.confirm(
        `Confirm returned item(s) for Order #${order.orderNumber} have been cleaned & verified and are ready to add back to sellable stock?`
      )
    ) {
      return;
    }
    setBusyId(`${order._id}-restock`);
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
      title="Return Requests"
      subtitle="Approve returns first, then inspect & clean returned items before clicking Verify & Add to Stock."
    >
      {loading ? (
        <LoadingSpinner label="Loading return requests..." />
      ) : (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-gray-500 border-b-4 border-b-[#232f3e] rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#565959]">
                Total Requests
              </p>
              <p className="text-2xl font-extrabold text-[#131921] mt-1">{stats.total}</p>
            </div>
            <div className="bg-white border border-gray-500 border-b-4 border-b-[#f08804] rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Pending Verification
              </p>
              <p className="text-2xl font-extrabold text-amber-700 mt-1">{stats.pending}</p>
            </div>
            <div className="bg-white border border-gray-500 border-b-4 border-b-emerald-600 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Approved
              </p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.approved}</p>
            </div>
            <div className="bg-white border border-gray-500 border-b-4 border-b-rose-600 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                Rejected
              </p>
              <p className="text-2xl font-extrabold text-rose-600 mt-1">{stats.rejected}</p>
            </div>
          </div>

          {/* Search & Filters */}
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
                placeholder="Search order #, customer, reason..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#faf9f6] border border-gray-300 rounded-xl focus:outline-none focus:border-[#131921]"
              />
            </div>
          </div>

          {/* List */}
          {filteredReturns.length === 0 ? (
            <div className="bg-white border border-gray-300 rounded-2xl p-12 text-center">
              <RotateCcw className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-[#131921]">No return requests found</p>
              <p className="text-xs text-[#565959] mt-1">
                When customers request a return on a delivered order, it appears here for verification.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReturns.map((order) => {
                const req = order.returnRequest || {};
                const status = req.status || 'Pending';
                return (
                  <article
                    key={order._id}
                    className={`bg-white border rounded-2xl p-5 shadow-xs space-y-4 ${
                      status === 'Pending'
                        ? 'border-amber-400'
                        : status === 'Approved'
                        ? 'border-emerald-400'
                        : 'border-rose-300'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm sm:text-base font-extrabold text-[#131921]">
                            Order #{order.orderNumber || order._id.slice(-8).toUpperCase()}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              RETURN_BADGE[status] || RETURN_BADGE.Pending
                            }`}
                          >
                            {status === 'Approved' ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : status === 'Rejected' ? (
                              <XCircle className="h-3.5 w-3.5" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                            Return {status}
                          </span>
                          {status === 'Approved' && req.stockRestored && (
                            <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200 text-[10px] font-bold">
                              Verified &amp; Restocked
                            </span>
                          )}
                          {status === 'Approved' && !req.stockRestored && (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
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
                          <span>Requested: {formatDateTime(req.requestedAt)}</span>
                        </div>
                      </div>
                      <p className="text-base font-extrabold text-[#131921]">
                        {formatPrice(order.totalAmount)}
                      </p>
                    </div>

                    {/* Items (clickable so Admin can inspect the product directly) */}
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
                              className="h-10 w-10 rounded-lg object-cover bg-white border border-gray-200 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#131921] group-hover:text-[#007185] truncate max-w-[180px] flex items-center gap-1">
                                <span className="truncate">{it.name}</span>
                                <ExternalLink className="h-3 w-3 shrink-0 opacity-60 group-hover:opacity-100" />
                              </p>
                              <p className="text-[11px] text-[#565959]">
                                Qty {it.quantity}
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
                            title={`View ${it.name}`}
                            className="group flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#faf9f6] hover:bg-amber-50 border border-gray-200 hover:border-[#131921] transition-colors"
                          >
                            {content}
                          </Link>
                        ) : (
                          <div
                            key={`${idx}`}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#faf9f6] border border-gray-200"
                          >
                            {content}
                          </div>
                        );
                      })}
                    </div>

                    {/* Reason Box */}
                    <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 text-xs space-y-1">
                      <p className="font-extrabold text-[#131921]">
                        Reason: <span className="text-[#c45500]">{req.reason}</span>
                      </p>
                      {req.comment && (
                        <p className="text-[#374151]">Customer Note: “{req.comment}”</p>
                      )}
                      {req.adminNote && (
                        <p className="text-emerald-800 font-semibold pt-1 border-t border-amber-200">
                          Admin Response: {req.adminNote}
                        </p>
                      )}
                    </div>

                    {/* Action Controls */}
                    {status === 'Pending' && (
                      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                        <input
                          type="text"
                          value={notes[order._id] ?? ''}
                          onChange={(e) =>
                            setNotes((prev) => ({ ...prev, [order._id]: e.target.value }))
                          }
                          placeholder="Optional note to customer (e.g. Pickup scheduled within 48 hrs)"
                          className="flex-1 px-3.5 py-2 text-xs bg-[#faf9f6] border border-gray-300 rounded-xl focus:outline-none focus:border-[#131921]"
                        />
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => handleResolve(order, 'Approved')}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold disabled:opacity-60 whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {busyId === `${order._id}-Approved` ? 'Approving...' : 'Approve Return'}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => handleResolve(order, 'Rejected')}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white text-xs font-extrabold disabled:opacity-60 whitespace-nowrap"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {busyId === `${order._id}-Rejected` ? 'Rejecting...' : 'Reject Return'}
                        </button>
                      </div>
                    )}
                    {/* Verify & Restock action after cleaning/inspecting an approved return */}
                    {status === 'Approved' && !req.stockRestored && (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-200">
                        <p className="text-xs font-medium text-[#565959]">
                          Item has <strong>not</strong> been added back to live stock yet. Verify &amp; clean it first.
                        </p>
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => handleRestock(order)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#232f3e] hover:bg-[#131921] text-[#ffd814] text-xs font-extrabold disabled:opacity-60 whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {busyId === `${order._id}-restock`
                            ? 'Adding to Stock...'
                            : 'Verify & Add to Stock'}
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

export default AdminReturnsPage;
