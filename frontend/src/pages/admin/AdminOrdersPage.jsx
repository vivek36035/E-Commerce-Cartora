import { useCallback, useEffect, useState } from 'react';
import { ShoppingCart, Eye } from 'lucide-react';
import api from '../../api/axios';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import AdminOrderDetailModal from '../../components/AdminOrderDetailModal';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, ORDER_STATUS_STYLES } from '../../utils/format';

const STATUS_OPTIONS = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const AdminOrdersPage = () => {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const q = statusFilter !== 'All' ? `?status=${statusFilter}` : '';
      const { data } = await api.get(`/orders${q}`);
      setOrders(data.orders || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { status: newStatus });
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, status: newStatus } : o))
      );
      showToast(`Order marked as ${newStatus}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminLayout
      title="Orders Management"
      subtitle="Track customer orders and update fulfillment status."
    >
      {/* Status Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-5">
        {['All', ...STATUS_OPTIONS].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-4 py-2 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors ${
              statusFilter === st
                ? 'bg-[#111111] text-white border-[#111111]'
                : 'bg-white text-[#66635c] border-[#e7e4dc] hover:border-[#111111]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#e7e4dc] rounded-3xl overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading orders..." />
        ) : orders.length === 0 ? (
          <div className="p-14 text-center">
            <ShoppingCart className="h-10 w-10 text-[#a8a49a] mx-auto mb-3" />
            <p className="text-base font-semibold text-[#111111] mb-1">No orders found</p>
            <p className="text-sm text-[#66635c]">Orders placed by customers will show up here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#faf9f6] border-b border-[#e7e4dc] text-[11px] uppercase tracking-wider text-[#66635c]">
                <tr>
                  <th className="px-6 py-3.5 font-semibold">Order</th>
                  <th className="px-4 py-3.5 font-semibold">Customer</th>
                  <th className="px-4 py-3.5 font-semibold">Items</th>
                  <th className="px-4 py-3.5 font-semibold">Payment</th>
                  <th className="px-4 py-3.5 font-semibold">Total</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ede6]">
                {orders.map((order) => (
                  <tr
                    key={order._id}
                    onClick={() => setSelectedOrder(order)}
                    className="hover:bg-amber-50/50 transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="font-bold text-[#111111]">{order.orderNumber}</p>
                      <p className="text-xs text-[#66635c]">{formatDate(order.createdAt)}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-[#111111]">
                        {order.user?.name || order.shippingAddress?.fullName}
                      </p>
                      <p className="text-xs text-[#66635c]">{order.user?.email || '—'}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-xs text-[#524f49] max-w-[240px] truncate">
                        {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs font-medium text-[#524f49]">
                      {order.paymentMethod}
                    </td>
                    <td className="px-4 py-4 font-bold text-[#111111] whitespace-nowrap">
                      {formatPrice(order.totalAmount)}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#e7e4dc] bg-white hover:border-[#111111] text-xs font-semibold text-[#111111]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <select
                        value={order.status}
                        disabled={updatingId === order._id}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer focus:outline-none ${
                          ORDER_STATUS_STYLES[order.status] || 'bg-neutral-100 text-neutral-700'
                        }`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st} className="bg-white text-[#111111]">
                            {st}
                          </option>
                        ))}
                      </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdminOrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />
    </AdminLayout>
  );
};

export default AdminOrdersPage;
