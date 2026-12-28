import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Video, Image as ImageIcon, ArrowRight } from 'lucide-react';
import api from '../api/axios';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate, formatPrice, getFallbackImage, resolveImageUrl } from '../utils/format';

const LooksPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all' | 'video' | 'photo'

  useEffect(() => {
    const loadFeed = async () => {
      try {
        const { data } = await api.get('/products/media-feed');
        setItems(data.items || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadFeed();
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.type === filter);
  }, [items, filter]);

  const videoCount = useMemo(() => items.filter((i) => i.type === 'video').length, [items]);
  const photoCount = useMemo(() => items.filter((i) => i.type === 'photo').length, [items]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#e0f2fe] via-[#d2eefc] to-[#e0f2fe] py-8 px-3 sm:px-6">
      <div className="max-w-[1400px] mx-auto space-y-6">
        {/* Header */}
        <div className="rounded-2xl bg-[#ffd814] px-6 py-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F2937]">
              Shop Real Customer Clips
            </h1>
            <p className="text-sm font-medium text-[#1F2937]/80 mt-1">
              Unedited photos &amp; videos recorded by verified Cartora buyers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: `All (${items.length})` },
              { id: 'video', label: `Videos (${videoCount})`, icon: Video },
              { id: 'photo', label: `Photos (${photoCount})`, icon: ImageIcon },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                  filter === tab.id
                    ? 'bg-[#131921] text-[#ffd814]'
                    : 'bg-white text-[#1F2937] hover:bg-amber-50'
                }`}
              >
                {tab.icon && <tab.icon className="h-3.5 w-3.5" />}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Feed Grid */}
        {loading ? (
          <LoadingSpinner label="Loading real customer clips..." />
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#93c5fd] p-12 text-center space-y-3">
            <Video className="h-10 w-10 mx-auto text-[#0284c7]" />
            <h2 className="text-lg font-bold text-[#131921]">No customer clips yet</h2>
            <p className="text-sm text-[#565959] max-w-md mx-auto">
              Once delivered buyers upload photos or record videos in their reviews, they will appear right here to help everyone shop with confidence.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
            >
              Browse Products
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-[#93c5fd] overflow-hidden shadow-sm flex flex-col"
              >
                <div className="relative aspect-[4/5] w-full bg-[#0f172a] overflow-hidden">
                  {item.type === 'video' ? (
                    <video
                      src={resolveImageUrl(item.url)}
                      controls
                      preload="metadata"
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={resolveImageUrl(item.url)}
                      alt={item.product?.name || 'Customer photo'}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getFallbackImage(item.product?.category);
                      }}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/70 text-white text-[10px] font-bold uppercase tracking-wider">
                    {item.type === 'video' ? 'Real Video' : 'Real Photo'}
                  </span>
                </div>

                <div className="p-3.5 space-y-2.5 flex flex-col flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#131921] truncate">
                      {item.reviewerName}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600 shrink-0">
                      <Star className="h-3.5 w-3.5 fill-[#ffa41c] text-[#ffa41c]" />
                      {item.rating.toFixed(1)}
                    </span>
                  </div>

                  {item.comment && (
                    <p className="text-xs text-[#565959] line-clamp-2">{item.comment}</p>
                  )}

                  <p className="text-[10px] text-[#8e8a80]">{formatDate(item.createdAt)}</p>

                  {item.product && (
                    <Link
                      to={`/products/${item.product._id}`}
                      className="mt-auto flex items-center gap-2.5 p-2 rounded-xl bg-amber-50/70 hover:bg-amber-100 border border-[#ffd814]/80 transition-colors"
                    >
                      <img
                        src={resolveImageUrl(item.product.image)}
                        alt={item.product.name}
                        loading="lazy"
                        className="h-11 w-11 rounded-lg object-cover bg-white shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#131921] truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs font-extrabold text-emerald-700">
                          {formatPrice(item.product.price)}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#131921] shrink-0" />
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LooksPage;
