import { useMemo, useState } from 'react';
import { TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { formatDate, formatPrice } from '../utils/format';

const PriceHistoryChart = ({ priceHistory = [], currentPrice = 0, createdAt }) => {
  const [hoverIdx, setHoverIdx] = useState(null);

  const points = useMemo(() => {
    const raw = Array.isArray(priceHistory) && priceHistory.length > 0
      ? priceHistory.map((p) => ({
          price: Number(p.price || 0),
          changedAt: p.changedAt || createdAt || new Date().toISOString(),
        }))
      : [{ price: Number(currentPrice || 0), changedAt: createdAt || new Date().toISOString() }];

    // Always include the live current price as the latest point if it changed
    if (raw[raw.length - 1]?.price !== Number(currentPrice || 0)) {
      raw.push({ price: Number(currentPrice || 0), changedAt: new Date().toISOString() });
    }
    return raw.slice(-30);
  }, [priceHistory, currentPrice, createdAt]);

  const prices = points.map((p) => p.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const avgPrice = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
  const isLowest = Number(currentPrice) <= minPrice;
  const isHighest = Number(currentPrice) >= maxPrice && maxPrice > minPrice;

  const width = 320;
  const height = 56;
  const padX = 8;
  const padY = 8;

  const coords = points.map((p, i) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (i / (points.length - 1)) * (width - padX * 2);
    const range = maxPrice - minPrice || 1;
    const y =
      maxPrice === minPrice
        ? height / 2
        : padY + (1 - (p.price - minPrice) / range) * (height - padY * 2);
    return { x, y, ...p };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - 2} L ${coords[0].x.toFixed(1)} ${height - 2} Z`
      : '';

  const hovered = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="rounded-xl bg-white border border-[#93c5fd]/70 p-3.5 space-y-2 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#1F2937]">
            Price History
          </span>
          {isLowest && points.length > 1 ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
              <TrendingDown className="h-3 w-3" />
              Lowest Price Recorded
            </span>
          ) : isHighest ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
              <TrendingUp className="h-3 w-3" />
              Above Average
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-bold">
              <Minus className="h-3 w-3" />
              Stable Price
            </span>
          )}
        </div>
        <span className="text-[11px] font-semibold text-[#565959]">
          {hovered
            ? `${formatDate(hovered.changedAt)}: ${formatPrice(hovered.price)}`
            : `Low ${formatPrice(minPrice)} · Avg ${formatPrice(avgPrice)} · High ${formatPrice(maxPrice)}`}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-14 overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
        aria-label="Product price history chart"
      >
        <defs>
          <linearGradient id="priceSparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isLowest ? '#10b981' : '#0284c7'} stopOpacity="0.28" />
            <stop offset="100%" stopColor={isLowest ? '#10b981' : '#0284c7'} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {areaPath && <path d={areaPath} fill="url(#priceSparkGrad)" />}
        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke={isLowest ? '#059669' : '#0284c7'}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {coords.map((c, i) => (
          <g key={`${c.changedAt}-${i}`}>
            <circle
              cx={c.x}
              cy={c.y}
              r={hoverIdx === i ? 5 : 3.2}
              fill={hoverIdx === i ? '#ffd814' : isLowest ? '#059669' : '#0284c7'}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <rect
              x={c.x - 14}
              y={0}
              width={28}
              height={height}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(i)}
            />
          </g>
        ))}
      </svg>

      {points.length === 1 && (
        <p className="text-[11px] text-[#66635c]">
          Tracking live from today — future price changes will appear automatically on this chart.
        </p>
      )}
    </div>
  );
};

export default PriceHistoryChart;
