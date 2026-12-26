import { Link } from 'react-router-dom';
import { X, MapPin, CreditCard, Printer, Package, Phone, Mail } from 'lucide-react';
import {
  formatDateTime,
  formatPrice,
  getFallbackImage,
  ORDER_STATUS_STYLES,
  resolveImageUrl,
} from '../utils/format';

const AdminOrderDetailModal = ({ order, customerFallback, onClose }) => {
  if (!order) return null;

  const addr = order.shippingAddress || {};
  const customerName = order.user?.name || customerFallback?.name || addr.fullName || 'Customer';
  const customerEmail = order.user?.email || customerFallback?.email || '';
  const customerPhone = addr.phone || order.user?.phone || customerFallback?.phone || '';

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        id="printable-bill"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl"
      >
        {/* Header — Cartora yellow */}
        <div className="sticky top-0 z-10 px-6 py-4 bg-[#ffd814] text-[#131921] flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <Package className="h-5 w-5 text-[#131921]" />
              Order #{order.orderNumber || order._id?.slice(-8).toUpperCase()}
            </h3>
            <p className="text-xs font-medium text-[#131921]/80 mt-0.5">
              Placed on {formatDateTime(order.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="no-print p-1.5 rounded-lg hover:bg-black/10 text-[#131921]"
            aria-label="Close order details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm">
          {/* Print Invoice Header */}
          <div className="hidden print:block pb-3 border-b border-gray-300">
            <p className="text-xl font-extrabold text-[#131921]">
              cartora<span className="text-[#c45500]">.in</span> — Order Invoice
            </p>
          </div>

          {/* Status & Payment */}
          <div className="grid sm:grid-cols-2 gap-4 bg-amber-50/50 border border-gray-500 rounded-xl p-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#565959]">
                Order Status
              </p>
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${
                  ORDER_STATUS_STYLES[order.status] || 'bg-gray-100 text-gray-800'
                }`}
              >
                {order.status}
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#565959]">
                Payment Method
              </p>
              <p className="font-bold text-[#131921] flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-[#c45500]" />
                {order.paymentMethod || 'COD'}
              </p>
            </div>
          </div>

          {/* Customer & Shipping Address */}
          <div className="grid sm:grid-cols-2 gap-4 bg-white border border-[#ddd] rounded-xl p-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#565959]">
                Customer Details
              </p>
              <p className="font-bold text-[#131921]">{customerName}</p>
              {customerEmail && (
                <p className="text-xs text-[#565959] flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {customerEmail}
                </p>
              )}
              {customerPhone && (
                <p className="text-xs text-[#565959] flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {customerPhone}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#565959]">
                Shipping Address
              </p>
              <p className="text-xs text-[#0f1111] flex items-start gap-1.5 leading-relaxed">
                <MapPin className="h-3.5 w-3.5 text-[#c45500] shrink-0 mt-0.5" />
                <span>
                  {[addr.fullName, addr.street, addr.city, addr.state, addr.postalCode, addr.country]
                    .filter(Boolean)
                    .join(', ') || 'No address provided'}
                </span>
              </p>
            </div>
          </div>

          {/* Items Ordered */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#565959] mb-2">
              Ordered Items ({(order.items || []).length})
            </p>
            <div className="border border-[#ddd] rounded-xl overflow-hidden divide-y divide-[#eee]">
              {(order.items || []).map((item, idx) => {
                const pid = item.product?._id || item.product || item._id;
                return (
                  <Link
                    key={idx}
                    to={`/products/${pid}`}
                    onClick={onClose}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-amber-50/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={resolveImageUrl(item.image)}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = getFallbackImage(item.name);
                        }}
                        className="h-14 w-14 rounded-lg object-contain bg-[#f7f7f7] border border-[#ddd] p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-[#131921] truncate">{item.name}</p>
                        <p className="text-xs text-[#565959]">
                          Qty: {item.quantity} × {formatPrice(item.price)}
                          {' · '}
                          Variant:{' '}
                          <span className="font-semibold text-[#131921]">
                            {item.size || 'Standard'}
                          </span>
                        </p>
                      </div>
                    </div>
                    <span className="font-extrabold text-[#131921] shrink-0">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Price Summary */}
          <div className="bg-amber-50/50 border border-gray-500 rounded-xl p-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#565959]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#131921]">
                {formatPrice(order.subtotal ?? order.totalAmount)}
              </span>
            </div>
            <div className="flex justify-between text-[#565959]">
              <span>Shipping</span>
              <span className="font-semibold text-[#131921]">
                {order.shippingFee ? formatPrice(order.shippingFee) : 'Free'}
              </span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-[#131921] pt-2 border-t border-gray-400">
              <span>Grand Total</span>
              <span className="text-[#c45500]">{formatPrice(order.totalAmount)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="no-print flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <Printer className="h-4 w-4" />
              Print Bill
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg bg-[#232f3e] hover:bg-[#131921] text-white text-xs font-bold"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminOrderDetailModal;
