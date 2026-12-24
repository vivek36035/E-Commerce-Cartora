import { useEffect, useState } from 'react';
import { X, Mail, Phone, MapPin, Calendar, Package, IndianRupee } from 'lucide-react';
import api from '../api/axios';
import LoadingSpinner from './LoadingSpinner';
import {
  formatDate,
  formatDateTime,
  formatPrice,
  getInitials,
  ORDER_STATUS_STYLES,
} from '../utils/format';

const CustomerDetailModal = ({ customerId, onClose }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!customerId) return;
    const loadCustomer = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/admin/customers/${customerId}`);
        setData(res.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadCustomer();
  }, [customerId]);

  if (!customerId) return null;

  const customer = data?.customer;
  const orders = data?.orders || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-[#e7e4dc]">
        <div className="sticky top-0 bg-white px-6 py-4 border-b border-[#e7e4dc] flex items-center justify-between z-10">
          <h2 className="text-xl font-serif text-[#111111]">Customer Profile</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#f2f0ea] text-[#66635c]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <LoadingSpinner label="Loading customer details..." />
          ) : error ? (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          ) : customer ? (
            <div className="space-y-6">
              {/* Identity */}
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-[#111111] text-white text-lg font-bold flex items-center justify-center shrink-0">
                  {getInitials(customer.name)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-xl font-bold text-[#111111] truncate">{customer.name}</h3>
                  <p className="text-sm text-[#66635c] flex items-center gap-1.5 mt-0.5">
                    <Mail className="h-3.5 w-3.5" />
                    {customer.email}
                  </p>
                </div>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-[#faf9f6] border border-[#e7e4dc] rounded-2xl p-4">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-[#66635c] flex items-center gap-1">
                    <Package className="h-3.5 w-3.5" /> Orders
                  </p>
                  <p className="text-xl font-bold text-[#111111] mt-1">{customer.orderCount}</p>
                </div>
                <div className="bg-[#faf9f6] border border-[#e7e4dc] rounded-2xl p-4">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-[#66635c] flex items-center gap-1">
                    <IndianRupee className="h-3.5 w-3.5" /> Total Spent
                  </p>
                  <p className="text-xl font-bold text-[#111111] mt-1">
                    {formatPrice(customer.totalSpent)}
                  </p>
                </div>
                <div className="bg-[#faf9f6] border border-[#e7e4dc] rounded-2xl p-4">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-[#66635c] flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Joined
                  </p>
                  <p className="text-sm font-bold text-[#111111] mt-2">
                    {formatDate(customer.createdAt)}
                  </p>
                </div>
              </div>

              {/* Contact & Address */}
              <div className="grid sm:grid-cols-2 gap-4 bg-[#faf9f6] border border-[#e7e4dc] rounded-2xl p-4 text-sm">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#66635c]">
                    Contact Details
                  </p>
                  <p className="flex items-center gap-2 text-[#111111]">
                    <Phone className="h-3.5 w-3.5 text-[#8e8a80]" />
                    {customer.phone || 'Not provided'}
                  </p>
                  <p className="text-xs text-[#66635c]">
                    Last login: {formatDateTime(customer.lastLoginAt)}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#66635c]">
                    Saved Address
                  </p>
                  <p className="flex items-start gap-2 text-[#111111]">
                    <MapPin className="h-3.5 w-3.5 text-[#8e8a80] mt-1 shrink-0" />
                    <span>
                      {[
                        customer.address?.street,
                        customer.address?.city,
                        customer.address?.state,
                        customer.address?.postalCode,
                        customer.address?.country,
                      ]
                        .filter(Boolean)
                        .join(', ') || 'No address saved yet'}
                    </span>
                  </p>
                </div>
              </div>

              {/* Order History */}
              <div>
                <h4 className="text-sm font-bold uppercase tracking-wider text-[#66635c] mb-3">
                  Order History ({orders.length})
                </h4>
                {orders.length === 0 ? (
                  <p className="text-sm text-[#66635c] bg-[#faf9f6] rounded-2xl p-5 text-center border border-[#e7e4dc]">
                    This customer has not placed any orders yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {orders.map((order) => (
                      <div
                        key={order._id}
                        className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-[#e7e4dc] bg-white"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#111111]">{order.orderNumber}</p>
                          <p className="text-xs text-[#66635c]">
                            {formatDate(order.createdAt)} · {order.items.length} item(s) · {order.paymentMethod}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                              ORDER_STATUS_STYLES[order.status] || 'bg-neutral-100 text-neutral-700'
                            }`}
                          >
                            {order.status}
                          </span>
                          <span className="text-sm font-bold text-[#111111]">
                            {formatPrice(order.totalAmount)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default CustomerDetailModal;
