import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Megaphone, Package, ArrowRight, Trash2 } from 'lucide-react';
import api from '../api/axios';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatPrice, ORDER_STATUS_STYLES } from '../utils/format';
import {
  clearAllNotifs,
  getAnnNotifKey,
  getNotifState,
  getOrderNotifKey,
  markNotifsSeen,
  subscribeNotifs,
} from '../utils/notifications';

const NotificationsPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [announcements, setAnnouncements] = useState([]);
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'announcements' | 'orders'
  const [loading, setLoading] = useState(true);
  const [notifVersion, setNotifVersion] = useState(0);

  useEffect(() => {
    const loadAll = async () => {
      try {
        const [annRes, ordersRes] = await Promise.all([
          api.get('/announcements'),
          api.get('/orders/mine'),
        ]);
        const loadedAnn = annRes.data.announcements || [];
        const loadedOrders = ordersRes.data.orders || [];
        setAnnouncements(loadedAnn);
        setOrders(loadedOrders);
        // Opening the notifications page marks all current notifications as seen
        markNotifsSeen(user?._id, [
          ...loadedAnn.map(getAnnNotifKey),
          ...loadedOrders.map(getOrderNotifKey),
        ]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadAll();
  }, [user?._id]);

  useEffect(() => subscribeNotifs(() => setNotifVersion((v) => v + 1)), []);

  const notifState = getNotifState(user?._id);
  void notifVersion;
  const visibleAnnouncements = announcements.filter((a) => !notifState.cleared.has(getAnnNotifKey(a)));
  const visibleOrders = orders.filter((o) => !notifState.cleared.has(getOrderNotifKey(o)));
  const allVisibleKeys = [
    ...visibleAnnouncements.map(getAnnNotifKey),
    ...visibleOrders.map(getOrderNotifKey),
  ];

  const handleClearAll = () => {
    if (allVisibleKeys.length === 0) return;
    if (!window.confirm('Clear all notifications?')) return;
    clearAllNotifs(user?._id, allVisibleKeys);
    showToast('All notifications cleared');
  };

  const feed = [
    ...visibleAnnouncements.map((a) => ({
      type: 'announcement',
      id: `ann-${a._id}`,
      date: new Date(a.createdAt),
      data: a,
    })),
    ...visibleOrders.map((o) => ({
      type: 'order',
      id: `ord-${o._id}`,
      date: new Date(o.updatedAt || o.createdAt),
      data: o,
    })),
  ]
    .filter((item) => {
      if (filter === 'announcements') return item.type === 'announcement';
      if (filter === 'orders') return item.type === 'order';
      return true;
    })
    .sort((a, b) => b.date - a.date);

  return (
    <div className="min-h-[82vh] bg-amber-50/40 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="rounded-xl bg-[#ffd814] text-[#131921] px-6 py-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
              <Bell className="h-7 w-7" />
              All Notifications
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#131921]/80 mt-0.5">
              Store announcements and live order status updates in one place.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#232f3e] text-[#febd69] text-xs font-bold">
              {allVisibleKeys.length} Total
            </span>
            {allVisibleKeys.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-300 text-xs font-bold transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All (${allVisibleKeys.length})` },
            { id: 'announcements', label: `Announcements (${visibleAnnouncements.length})` },
            { id: 'orders', label: `Order Updates (${visibleOrders.length})` },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                filter === pill.id
                  ? 'bg-[#232f3e] text-[#febd69] border-[#232f3e]'
                  : 'bg-white text-[#131921] border-gray-500 hover:bg-amber-50'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white rounded-xl border border-gray-500 p-10">
              <LoadingSpinner label="Loading notifications..." />
            </div>
          ) : feed.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-500 p-12 text-center">
              <Bell className="h-10 w-10 text-[#bdb8ad] mx-auto mb-3" />
              <p className="text-base font-bold text-[#131921]">No notifications yet</p>
              <p className="text-xs text-[#565959] mt-1">
                Announcements and order updates will show up here.
              </p>
            </div>
          ) : (
            feed.map((item) => {
              if (item.type === 'announcement') {
                const a = item.data;
                return (
                  <div
                    key={item.id}
                    className="bg-amber-50/70 border border-gray-500 rounded-xl p-5 shadow-xs flex items-start gap-4"
                  >
                    <div className="h-10 w-10 rounded-xl bg-[#232f3e] text-[#febd69] flex items-center justify-center shrink-0">
                      <Megaphone className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#232f3e] text-[#febd69] text-[10px] font-bold uppercase tracking-wider">
                          Announcement
                        </span>
                        <span className="text-[11px] text-[#565959]">
                          {formatDateTime(a.createdAt)}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-[#131921] mt-1.5">
                        {a.title}
                      </h3>
                      <p className="text-sm text-[#333] mt-0.5 leading-relaxed">{a.message}</p>
                    </div>
                  </div>
                );
              }

              const o = item.data;
              const retStatus = o.returnRequest?.status;
              const hasReturn = retStatus && retStatus !== 'None';
              return (
                <Link
                  key={item.id}
                  to={hasReturn ? '/profile?tab=returns' : '/profile?tab=orders'}
                  className="block bg-white border border-gray-500 rounded-xl p-5 shadow-xs hover:bg-amber-50/40 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-xl bg-[#ffd814] text-[#131921] flex items-center justify-center shrink-0">
                      <Package className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              ORDER_STATUS_STYLES[o.status] || 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {o.status}
                          </span>
                          {hasReturn && (
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                retStatus === 'Approved'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : retStatus === 'Rejected'
                                  ? 'bg-rose-100 text-rose-800 border-rose-300'
                                  : 'bg-amber-100 text-amber-900 border-amber-300'
                              }`}
                            >
                              Return {retStatus}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[#565959]">
                          {formatDateTime(o.updatedAt || o.createdAt)}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-extrabold text-[#131921] mt-1.5">
                        Order #{o.orderNumber || o._id.slice(-8).toUpperCase()} —{' '}
                        {formatPrice(o.totalAmount)}
                      </h3>
                      <p className="text-xs text-[#565959] mt-0.5">
                        {retStatus === 'Approved'
                          ? `Your return has been approved! ${o.returnRequest.adminNote || 'Pickup & refund will be processed shortly.'}`
                          : retStatus === 'Rejected'
                          ? `Your return request was rejected. ${o.returnRequest.adminNote || 'Contact support for assistance.'}`
                          : retStatus === 'Pending'
                          ? `Return requested (${o.returnRequest.reason}). Waiting for Admin verification.`
                          : o.status === 'Shipped'
                          ? 'Your order has been shipped and is on the way!'
                          : o.status === 'Delivered'
                          ? 'Delivered! Tap to view your order, leave a review, or request a return.'
                          : o.status === 'Processing'
                          ? 'Your order is being packed and prepared for dispatch.'
                          : o.status === 'Cancelled'
                          ? 'This order has been cancelled.'
                          : 'Order placed successfully! Waiting for processing.'}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#007185] mt-2">
                        {hasReturn ? 'View Return Status' : 'View Order Details'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;
