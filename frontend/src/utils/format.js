export const formatPrice = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const resolveImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return url; // proxied by Vite /uploads -> http://localhost:5000/uploads
};

export const getFallbackImage = (label = 'Product') => {
  const safe = encodeURIComponent(String(label).slice(0, 18));
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
      <rect width="600" height="600" fill="#efece6"/>
      <rect x="210" y="210" width="180" height="140" rx="16" fill="#dfdacf"/>
      <circle cx="265" cy="260" r="18" fill="#c7bfb1"/>
      <path d="M225 335l55-55 38 38 26-26 31 43H225z" fill="#b4ab9b"/>
      <text x="300" y="400" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="600" fill="#777166">${decodeURIComponent(safe)}</text>
    </svg>`
  )}`;
};

export const getInitials = (name = '') => {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';
};

export const PRODUCT_CATEGORIES = [
  'Electronics',
  'Audio',
  'Apparel',
  'Footwear',
  'Accessories',
  'Home & Living',
  'Beauty',
  'Other',
];

export const ORDER_STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Processing: 'bg-sky-50 text-sky-800 border-sky-200',
  Shipped: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
};
