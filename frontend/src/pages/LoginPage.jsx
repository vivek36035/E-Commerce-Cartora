import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const LoginPage = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || null;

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
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name.split(' ')[0]}!`);
      if (redirectTo) {
        navigate(redirectTo, { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPwd) => {
    setEmail(demoEmail);
    setPassword(demoPwd);
    setError('');
  };

  return (
    <div className="min-h-[82vh] bg-white flex flex-col items-center justify-center px-4 py-10 text-[#0f1111]">
      <div className="w-full max-w-[360px]">
        {/* Brand Logo */}
        <div className="text-center mb-5">
          <Link to="/" className="inline-flex flex-col items-center">
            <span className="text-2xl font-extrabold tracking-tight text-[#131921]">
              cartora<span className="text-[#e47911]">.in</span>
            </span>
            <span className="w-16 h-1 bg-[#f90] rounded-full mt-0.5" />
          </Link>
        </div>

        {/* Sign-In Card */}
        <div className="bg-white border border-[#ddd] rounded-lg p-6">
          <h1 className="text-[26px] font-normal text-[#0f1111] mb-4">Sign in</h1>

          {error && (
            <div className="mb-4 rounded border border-[#c40000] bg-[#fff5f5] p-3 text-xs text-[#c40000] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#0f1111] mb-1">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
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
                  placeholder="Enter your password"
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
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="text-[11px] text-[#565959] mt-4 leading-relaxed">
            By continuing, you agree to Cartora&apos;s Conditions of Use and Privacy Notice.
          </p>

          {/* Quick Demo Credentials */}
          <div className="mt-5 pt-4 border-t border-[#eee]">
            <p className="text-[11px] font-semibold text-[#565959] mb-2">
              Quick-fill Demo Accounts:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('aarav.mehta@example.com', 'User@123')}
                className="px-2.5 py-2 rounded border border-[#d5d9d9] bg-[#f7fafa] hover:bg-[#edfdff] text-left transition-colors"
              >
                <p className="text-xs font-bold text-[#0f1111]">Customer</p>
                <p className="text-[10px] text-[#565959] truncate">aarav.mehta@example.com</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@cartora.in', 'Admin@123')}
                className="px-2.5 py-2 rounded border border-[#f0c14b] bg-[#fef8e7] hover:bg-[#fdf0cc] text-left transition-colors"
              >
                <p className="text-xs font-bold text-[#0f1111]">Admin</p>
                <p className="text-[10px] text-[#565959] truncate">admin@cartora.in</p>
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#eee] flex items-center justify-between text-xs">
            <span className="text-[#565959]">Store Administrator?</span>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1 font-medium text-[#0066c0] hover:text-[#c45500] hover:underline"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Sign-In
            </Link>
          </div>
        </div>

        {/* Divider + Create Account */}
        <div className="relative my-5 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#e7e7e7]" />
          </div>
          <span className="relative bg-white px-2 text-xs text-[#767676]">
            New to Cartora?
          </span>
        </div>

        <Link
          to="/register"
          className="block w-full text-center py-2 rounded-lg bg-[#f7fafa] hover:bg-[#edfdff] border border-[#d5d9d9] text-sm font-medium text-[#0f1111] shadow-xs transition-colors"
        >
          Create your Cartora account
        </Link>
      </div>
    </div>
  );
};

export default LoginPage;
