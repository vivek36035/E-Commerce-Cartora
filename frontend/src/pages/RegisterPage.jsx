import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const RegisterPage = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    password: '',
    confirmPassword: '',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Passwords must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords must match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        address: form.city.trim() ? { city: form.city.trim(), country: 'India' } : {},
      });
      showToast('Account created! Welcome to Cartora.');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-white flex flex-col items-center justify-center px-4 py-10 text-[#0f1111]">
      <div className="w-full max-w-[380px]">
        {/* Brand Logo */}
        <div className="text-center mb-5">
          <Link to="/" className="inline-flex flex-col items-center">
            <span className="text-2xl font-extrabold tracking-tight text-[#131921]">
              cartora<span className="text-[#e47911]">.in</span>
            </span>
            <span className="w-16 h-1 bg-[#f90] rounded-full mt-0.5" />
          </Link>
        </div>

        {/* Register Card */}
        <div className="bg-white border border-[#ddd] rounded-lg p-6">
          <h1 className="text-[26px] font-normal text-[#0f1111] mb-4">Create account</h1>

          {error && (
            <div className="mb-4 rounded border border-[#c40000] bg-[#fff5f5] p-3 text-xs text-[#c40000] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#0f1111] mb-1">
                Your name *
              </label>
              <input
                type="text"
                name="name"
                required
                value={form.name}
                onChange={handleChange}
                placeholder="First and last name"
                className="w-full px-3 py-2 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600] focus:ring-2 focus:ring-[#f3a847]/40"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0f1111] mb-1">
                Email address *
              </label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full px-3 py-2 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600] focus:ring-2 focus:ring-[#f3a847]/40"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0f1111] mb-1">
                  Mobile number
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600] focus:ring-2 focus:ring-[#f3a847]/40"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0f1111] mb-1">
                  City
                </label>
                <input
                  type="text"
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="Mumbai"
                  className="w-full px-3 py-2 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600] focus:ring-2 focus:ring-[#f3a847]/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0f1111] mb-1">
                Password *
              </label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  name="password"
                  required
                  value={form.password}
                  onChange={handleChange}
                  placeholder="At least 6 characters"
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
              <p className="text-[11px] text-[#565959] mt-1">
                Passwords must be at least 6 characters.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0f1111] mb-1">
                Re-enter password *
              </label>
              <input
                type={showPwd ? 'text' : 'password'}
                name="confirmPassword"
                required
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm password"
                className="w-full px-3 py-2 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600] focus:ring-2 focus:ring-[#f3a847]/40"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 rounded-lg bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-sm font-medium text-[#0f1111] shadow-xs disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Creating account...' : 'Create your Cartora account'}
            </button>
          </form>

          <p className="text-[11px] text-[#565959] mt-4 leading-relaxed">
            By creating an account, you agree to Cartora&apos;s Conditions of Use and Privacy Notice.
          </p>

          <div className="mt-5 pt-4 border-t border-[#eee] text-xs">
            <span className="text-[#0f1111]">Already have an account? </span>
            <Link
              to="/login"
              className="text-[#0066c0] hover:text-[#c45500] hover:underline font-medium"
            >
              Sign in ▸
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
