import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  ShieldCheck,
  AlertTriangle,
  Trash2,
  Search,
  Image as ImageIcon,
  X,
  ExternalLink,
  UserCog,
} from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import CustomerDetailModal from '../../components/CustomerDetailModal';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, getFallbackImage, resolveImageUrl } from '../../utils/format';

const FILTER_TABS = [
  { id: 'all', label: 'All Reviews' },
  { id: 'verified', label: 'Verified' },
  { id: 'flagged', label: 'Flagged / Unverified' },
  { id: 'media', label: 'With Photos/Videos' },
  { id: 'low', label: 'Low Rating (1–2★)' },
];

const AdminReviewsPage = () => {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total: 0, verified: 0, flagged: 0, withMedia: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [lightboxMedia, setLightboxMedia] = useState(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/products/admin/reviews');
        setReviews(data.reviews || []);
        setStats(data.stats || { total: 0, verified: 0, flagged: 0, withMedia: 0 });
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [showToast]);

  const filteredReviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (filter === 'verified' && !r.verifiedPurchase) return false;
      if (filter === 'flagged' && !r.suspicious) return false;
      if (filter === 'media' && r.photos.length === 0 && r.videos.length === 0) return false;
      if (filter === 'low' && r.rating > 2) return false;
      if (!q) return true;
      return (
        r.productName.toLowerCase().includes(q) ||
        r.reviewerName.toLowerCase().includes(q) ||
        r.reviewerEmail.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
      );
    });
  }, [reviews, filter, search]);

  const handleDelete = async (review) => {
    if (!window.confirm(`Delete review by "${review.reviewerName}" on "${review.productName}"?`)) {
      return;
    }
    setDeletingId(review.reviewId);
    try {
      await api.delete(`/products/${review.productId}/reviews/${review.reviewId}`);
      const next = reviews.filter((r) => r.reviewId !== review.reviewId);
      setReviews(next);
      setStats({
        total: next.length,
        verified: next.filter((r) => r.verifiedPurchase).length,
        flagged: next.filter((r) => r.suspicious).length,
        withMedia: next.filter((r) => r.photos.length > 0 || r.videos.length > 0).length,
      });
      showToast('Review deleted and product rating updated.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeletingId('');
    }
  };

  return (
    <AdminLayout
      title="Customer Reviews Moderation"
      subtitle="Verify every review against delivered orders, spot suspicious posts, and moderate fake reviews."
    >
      {loading ? (
        <LoadingSpinner label="Loading customer reviews..." />
      ) : (
        <div className="space-y-6">
          {/* KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-gray-500 border-b-4 border-b-[#232f3e] rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#565959]">
                Total Reviews
              </p>
              <p className="text-2xl font-extrabold text-[#131921] mt-1">{stats.total}</p>
            </div>
            <div className="bg-white border border-gray-500 border-b-4 border-b-emerald-600 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Verified Purchases
              </p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.verified}</p>
            </div>
            <div className="bg-white border border-gray-500 border-b-4 border-b-rose-600 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                Flagged / Unverified
              </p>
              <p className="text-2xl font-extrabold text-rose-600 mt-1">{stats.flagged}</p>
            </div>
            <div className="bg-white border border-gray-500 border-b-4 border-b-[#f08804] rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#565959]">
                With Photos / Videos
              </p>
              <p className="text-2xl font-extrabold text-[#131921] mt-1">{stats.withMedia}</p>
            </div>
          </div>

          {/* Search & Filter Bar */}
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
                placeholder="Search product, user, email..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#faf9f6] border border-gray-300 rounded-xl focus:outline-none focus:border-[#131921]"
              />
            </div>
          </div>

          {/* Reviews List */}
          {filteredReviews.length === 0 ? (
            <div className="bg-white border border-gray-300 rounded-2xl p-12 text-center">
              <Star className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-[#131921]">No matching reviews found</p>
              <p className="text-xs text-[#565959] mt-1">
                Reviews submitted by customers will appear here with order verification details.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReviews.map((r) => (
                <article
                  key={r.reviewId}
                  className={`bg-white border rounded-2xl p-5 shadow-xs ${
                    !r.verifiedPurchase
                      ? 'border-rose-400'
                      : r.suspicious
                      ? 'border-amber-400'
                      : 'border-gray-400'
                  }`}
                >
                  <div className="flex flex-col md:flex-row gap-4 justify-between">
                    {/* Left: Product + Review Body */}
                    <div className="flex gap-4 min-w-0 flex-1">
                      <Link
                        to={`/products/${r.productId}`}
                        className="w-16 h-16 rounded-xl border border-gray-200 bg-[#faf9f6] overflow-hidden shrink-0"
                      >
                        <img
                          src={resolveImageUrl(r.productImage)}
                          alt={r.productName}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = getFallbackImage(r.productCategory);
                          }}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/products/${r.productId}`}
                            className="text-sm font-extrabold text-[#131921] hover:text-[#007185] inline-flex items-center gap-1 truncate max-w-md"
                          >
                            {r.productName}
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                          {r.verifiedPurchase ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Verified Purchase
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-bold">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Unverified (No Delivered Order)
                            </span>
                          )}
                          {r.verifiedPurchase && r.suspicious && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold">
                              <AlertTriangle className="h-3 w-3" />
                              Short / Needs Check
                            </span>
                          )}
                        </div>

                        {/* Reviewer & Order Meta */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#565959]">
                          <span>
                            By <strong className="text-[#131921]">{r.reviewerName}</strong>
                            {r.reviewerEmail && ` (${r.reviewerEmail})`}
                          </span>
                          <span>{formatDateTime(r.createdAt)}</span>
                          {r.orderId && (
                            <span className="font-mono text-[11px] bg-gray-100 px-2 py-0.5 rounded text-[#1F2937]">
                              Order #{String(r.orderId).slice(-6).toUpperCase()}
                            </span>
                          )}
                        </div>

                        {/* Stars */}
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-4 w-4 ${
                                star <= r.rating
                                  ? 'fill-[#f59e0b] text-[#f59e0b]'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                          <span className="text-xs font-bold text-[#131921] ml-1">
                            {r.rating}.0 / 5
                          </span>
                        </div>

                        {/* Comment */}
                        <p className="text-sm text-[#1F2937] whitespace-pre-line">
                          {r.comment || (
                            <span className="italic text-[#7a756c]">(No written comment)</span>
                          )}
                        </p>

                        {/* Media Thumbnails */}
                        {(r.photos.length > 0 || r.videos.length > 0) && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {r.photos.map((url, idx) => (
                              <button
                                key={`p-${idx}`}
                                type="button"
                                onClick={() => setLightboxMedia({ type: 'photo', url })}
                                className="w-16 h-16 rounded-lg overflow-hidden border border-gray-300 hover:border-[#131921]"
                              >
                                <img
                                  src={resolveImageUrl(url)}
                                  alt="Review attachment"
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                            {r.videos.map((url, idx) => (
                              <button
                                key={`v-${idx}`}
                                type="button"
                                onClick={() => setLightboxMedia({ type: 'video', url })}
                                className="relative w-20 h-16 rounded-lg overflow-hidden border border-gray-300 bg-black flex items-center justify-center text-white text-[10px] font-bold hover:border-[#ffd814]"
                              >
                                <ImageIcon className="h-4 w-4 mr-1" />
                                Video
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Customer & Delete Actions */}
                    <div className="flex md:flex-col items-end justify-end gap-2 shrink-0">
                      {r.reviewerId && (
                        <button
                          type="button"
                          onClick={() => setSelectedCustomerId(r.reviewerId)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-300 bg-[#faf9f6] hover:bg-[#232f3e] text-[#131921] hover:text-[#ffd814] text-xs font-bold transition-colors whitespace-nowrap"
                          title={`Manage ${r.reviewerName}`}
                        >
                          <UserCog className="h-3.5 w-3.5 shrink-0" />
                          <span className="max-w-[140px] truncate">{r.reviewerName}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={deletingId === r.reviewId}
                        onClick={() => handleDelete(r)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white text-xs font-bold transition-colors disabled:opacity-50 whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {deletingId === r.reviewId ? 'Deleting...' : 'Delete Review'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Simple Lightbox */}
      {lightboxMedia && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxMedia(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full bg-[#131921] rounded-2xl overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxMedia(null)}
              className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-black/70 text-white hover:bg-black"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            {lightboxMedia.type === 'video' ? (
              <video
                src={resolveImageUrl(lightboxMedia.url)}
                controls
                autoPlay
                className="w-full max-h-[80vh]"
              />
            ) : (
              <img
                src={resolveImageUrl(lightboxMedia.url)}
                alt="Customer review media"
                className="w-full max-h-[80vh] object-contain"
              />
            )}
          </div>
        </div>
      )}
      <CustomerDetailModal
        customerId={selectedCustomerId}
        onClose={() => setSelectedCustomerId(null)}
        onUpdated={() => {}}
      />
    </AdminLayout>
  );
};

export default AdminReviewsPage;
