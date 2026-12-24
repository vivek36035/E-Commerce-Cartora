import { useEffect, useState } from 'react';
import { TrendingUp, IndianRupee, ShoppingCart, Award, Calendar } from 'lucide-react';
import api from '../../api/axios';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, formatPrice, ORDER_STATUS_STYLES } from '../../utils/format';

const AdminAnalyticsPage = () => {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, ordersRes] = await Promise.all([
          api.get('/admin/stats'),
          api.get('/orders'),
        ]);
        setStats(statsRes.data.stats);
        const list = (ordersRes.data.orders || []).slice().sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
        );
        setOrders(list);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalRevenue = stats?.totalRevenue || 0;
  const totalOrders = orders.length || stats?.totalOrders || 0;
  const avgOrder = totalOrders ? Math.round(totalRevenue / totalOrders) : 0;
  const maxOrder = orders.reduce((m, o) => Math.max(m, o.totalAmount || 0), 0);

  // Build cumulative & per-order trading series
  const chartWidth = 900;
  const chartHeight = 280;
  const padX = 56;
  const padY = 28;
  const innerW = chartWidth - padX * 2;
  const innerH = chartHeight - padY * 2;

  const series = orders.map((o, i) => ({
    label: `#${(o.orderNumber || o._id.slice(-4)).slice(-4)}`,
    date: formatDate(o.createdAt),
    customer: o.user?.name || 'Customer',
    amount: o.totalAmount || 0,
    index: i,
  }));

  const maxVal = Math.max(...series.map((s) => s.amount), 1000);
  const points = series.map((s, i) => {
    const x = series.length === 1 ? padX + innerW / 2 : padX + (i / (series.length - 1)) * innerW;
    const y = padY + innerH - (s.amount / maxVal) * innerH;
    return { ...s, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padY + innerH} L ${points[0].x} ${padY + innerH} Z`
      : '';

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <AdminLayout
      title="Revenue & Analytics"
      subtitle="Trading-style revenue visualization and complete order revenue history."
    >
      {loading ? (
        <LoadingSpinner label="Loading revenue analytics..." />
      ) : (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Revenue', value: formatPrice(totalRevenue), icon: IndianRupee },
              { label: 'Total Orders', value: totalOrders, icon: ShoppingCart },
              { label: 'Avg Order Value', value: formatPrice(avgOrder), icon: TrendingUp },
              { label: 'Highest Order', value: formatPrice(maxOrder), icon: Award },
            ].map((k) => (
              <div
                key={k.label}
                className="bg-white rounded-xl border border-gray-500 p-5 shadow-xs flex items-center justify-between"
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#565959]">
                    {k.label}
                  </p>
                  <p className="text-2xl font-extrabold text-[#131921] mt-1">{k.value}</p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-[#232f3e] text-[#febd69] flex items-center justify-center">
                  <k.icon className="h-5 w-5" />
                </div>
              </div>
            ))}
          </div>

          {/* Trading-Style Dark Area/Line Chart */}
          <div className="rounded-2xl bg-[#131921] text-white border-b-4 border-[#f08804] shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#febd69]" />
                  Live Revenue Trend
                </h2>
                <p className="text-xs text-[#bbb] mt-0.5">
                  Hover over any point to inspect exact order value
                </p>
              </div>
              {hovered ? (
                <div className="px-3.5 py-1.5 rounded-lg bg-[#232f3e] border border-[#febd69]/40 text-xs">
                  <span className="text-[#febd69] font-bold">{hovered.label}</span>
                  <span className="text-[#ccc] mx-2">·</span>
                  <span className="font-bold text-white">{formatPrice(hovered.amount)}</span>
                  <span className="text-[#bbb] ml-2">({hovered.customer})</span>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  Live Data
                </span>
              )}
            </div>

            <div className="p-4 sm:p-6 overflow-x-auto">
              {points.length === 0 ? (
                <p className="py-16 text-center text-sm text-[#bbb]">
                  No orders yet to display on the chart.
                </p>
              ) : (
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full min-w-[520px] h-auto"
                >
                  <defs>
                    <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f08804" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#f08804" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = padY + innerH - t * innerH;
                    return (
                      <g key={t}>
                        <line
                          x1={padX}
                          y1={y}
                          x2={chartWidth - padX}
                          y2={y}
                          stroke="rgba(255,255,255,0.09)"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={padX - 8}
                          y={y + 4}
                          textAnchor="end"
                          fill="#9ca3af"
                          fontSize="10"
                        >
                          {Math.round(maxVal * t)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Gradient Area */}
                  <path d={areaPath} fill="url(#revAreaGrad)" />

                  {/* Main Line */}
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#febd69"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Hover Crosshair */}
                  {hovered && (
                    <line
                      x1={hovered.x}
                      y1={padY}
                      x2={hovered.x}
                      y2={padY + innerH}
                      stroke="#febd69"
                      strokeDasharray="3 3"
                      strokeOpacity="0.7"
                    />
                  )}

                  {/* Data Points */}
                  {points.map((p, i) => (
                    <g
                      key={p.label + i}
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={hoveredIdx === i ? 6 : 4}
                        fill={hoveredIdx === i ? '#ffd814' : '#f08804'}
                        stroke="#131921"
                        strokeWidth="2"
                      />
                      <text
                        x={p.x}
                        y={padY + innerH + 18}
                        textAnchor="middle"
                        fill="#cbd5e1"
                        fontSize="10"
                      >
                        {p.label}
                      </text>
                    </g>
                  ))}
                </svg>
              )}
            </div>
          </div>

          {/* Complete Revenue History Table */}
          <div className="bg-white rounded-xl border border-gray-500 overflow-hidden shadow-xs">
            <div className="px-6 py-4 bg-[#232f3e] text-white border-b-2 border-[#f08804] flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#febd69]" />
              <h3 className="text-sm font-bold">Complete Revenue History ({orders.length} Orders)</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-amber-50/70 text-[11px] uppercase tracking-wider text-[#565959] border-b border-[#ddd]">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee]">
                  {orders.slice().reverse().map((o) => (
                    <tr key={o._id} className="hover:bg-amber-50/40">
                      <td className="px-5 py-3 font-bold text-[#131921]">
                        #{o.orderNumber || o._id.slice(-8).toUpperCase()}
                      </td>
                      <td className="px-5 py-3 text-[#333]">{o.user?.name || 'Customer'}</td>
                      <td className="px-5 py-3 text-[#565959] text-xs">{formatDate(o.createdAt)}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            ORDER_STATUS_STYLES[o.status] || 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right font-extrabold text-emerald-700">
                        +{formatPrice(o.totalAmount || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminAnalyticsPage;
