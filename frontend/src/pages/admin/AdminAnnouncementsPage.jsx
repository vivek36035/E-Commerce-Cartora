import { useEffect, useState } from 'react';
import { Megaphone, Trash2, Send } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/format';

const AdminAnnouncementsPage = () => {
  const { showToast } = useToast();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAnnouncements = async () => {
    try {
      const { data } = await api.get('/announcements');
      setAnnouncements(data.announcements || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/announcements', {
        title: title.trim(),
        message: message.trim(),
      });
      setAnnouncements((prev) => [data.announcement, ...prev]);
      setTitle('');
      setMessage('');
      showToast('Announcement sent to all customers!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await api.delete(`/announcements/${id}`);
      setAnnouncements((prev) => prev.filter((a) => a._id !== id));
      showToast('Announcement deleted');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AdminLayout
      title="Announcements"
      subtitle="Publish store offers, sale alerts, and important updates straight to every customer's notification bell."
    >
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Send Announcement Form */}
        <div className="lg:col-span-5 bg-amber-50/50 border border-gray-500 rounded-2xl p-6 shadow-xs">
          <h2 className="text-lg font-extrabold text-[#131921] mb-4 flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-[#c45500]" />
            New Announcement
          </h2>
          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#565959] mb-1">
                Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekend Flash Sale — 30% Off!"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-gray-500 rounded-xl focus:outline-none focus:border-[#131921]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#565959] mb-1">
                Message *
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write the message customers will see in their notification bell..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-gray-500 rounded-xl focus:outline-none focus:border-[#131921]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-60 shadow-xs"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Sending...' : 'Send to All Customers'}
            </button>
          </form>
        </div>

        {/* History List */}
        <div className="lg:col-span-7 bg-white border border-gray-500 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-6 py-4 bg-[#232f3e] text-white flex items-center justify-between">
            <h2 className="text-sm font-bold">
              Sent Announcements ({announcements.length})
            </h2>
          </div>

          {loading ? (
            <div className="p-8">
              <LoadingSpinner label="Loading announcements..." />
            </div>
          ) : announcements.length === 0 ? (
            <div className="p-10 text-center text-[#565959]">
              <Megaphone className="h-9 w-9 mx-auto mb-2 text-[#bdb8ad]" />
              <p className="text-sm font-semibold">No announcements sent yet.</p>
              <p className="text-xs mt-1">
                Publish your first announcement on the left to notify all customers!
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#eee]">
              {announcements.map((a) => (
                <li
                  key={a._id}
                  className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-amber-50/40 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#232f3e] text-[#febd69] text-[10px] font-bold uppercase">
                        Live
                      </span>
                      <span className="text-[11px] text-[#8e8a80]">
                        {formatDateTime(a.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-extrabold text-[#131921] mt-1">{a.title}</p>
                    <p className="text-xs text-[#565959] mt-0.5 leading-relaxed">{a.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(a._id)}
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0"
                    aria-label="Delete announcement"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminAnnouncementsPage;
