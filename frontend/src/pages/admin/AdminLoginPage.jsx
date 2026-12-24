import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const AdminLoginPage = () => {
  const { adminLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await adminLogin(email, password);
      showToast(`Signed in as Admin (${user.name})`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f3f3] flex flex-col items-center justify-between py-8 px-4 text-[#0f1111]">
      <div className="w-full max-w-[360px]">
        {/* Brand Header */}
        <div className="text-center mb-5">
          <Link to="/" className="inline-flex flex-col items-center group">
            <span className="text-2xl font-extrabold tracking-tight text-[#131921]">
              cartora<span className="text-[#e47911]">.admin</span>
            </span>
            <span className="w-16 h-1 bg-[#f90] rounded-full mt-0.5" />
          </Link>
        </div>

        {/* Admin Card */}
        <div className="bg-white border border-[#ddd] rounded-lg p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#eee]">
            <div className="h-8 w-8 rounded bg-[#232f3e] text-[#febd69] flex items-center justify-center">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-[#0f1111] leading-tight">
                Admin Central Sign-In
              </h1>
              <p className="text-[11px] text-[#565959]">
                Authorized store administrators only
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded border border-[#c40000] bg-[#fff5f5] p-3 text-xs text-[#c40000] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#0f1111] mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@cartora.in"
                className="w-full px-3 py-2 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600] focus:ring-2 focus:ring-[#f3a847]/40"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0f1111] mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full px-3 py-2 pr-9 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600] focus:ring-2 focus:ring-[#f3a847]/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#565959] hover:text-[#0f1111]"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 rounded-lg bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-sm font-medium text-[#0f1111] shadow-xs disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Verifying Admin...' : 'Sign in to Admin Console'}
            </button>
          </form>
        </div>

        <div className="mt-5 text-center space-y-2">
          <p className="text-xs text-[#565959]">
            Shopping as a customer?{' '}
            <Link to="/login" className="text-[#0066c0] hover:text-[#c45500] hover:underline font-medium">
              Customer Sign In
            </Link>
          </p>
          <Link to="/" className="inline-block text-xs text-[#0066c0] hover:underline">
            ← Back to Cartora
          </Link>
        </div>
      </div>

      <footer className="mt-10 text-center text-[11px] text-[#565959]">
        © {new Date().getFullYear()} Cartora Admin Central · MERN Stack
      </footer>
    </div>
  );
};

export default AdminLoginPage;
