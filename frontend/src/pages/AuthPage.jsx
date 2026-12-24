import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const AuthPage = ({ initialMode = 'login' }) => {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || null;

  const [isRegister, setIsRegister] = useState(initialMode === 'register');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  // Register state
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    password: '',
    confirmPassword: '',
  });
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [regError, setRegError] = useState('');
  const [regBusy, setRegBusy] = useState(false);

  useEffect(() => {
    setIsRegister(initialMode === 'register');
  }, [initialMode]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    try {
      const user = await login(loginEmail, loginPassword);
      showToast(`Welcome back, ${user.name.split(' ')[0]}!`);
      if (redirectTo) {
        navigate(redirectTo, { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoginBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setRegError('');
    if (regForm.password.length < 6) {
      setRegError('Password must be at least 6 characters.');
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setRegError('Passwords do not match.');
      return;
    }
    setRegBusy(true);
    try {
      await register({
        name: regForm.name.trim(),
        email: regForm.email.trim(),
        phone: regForm.phone.trim(),
        password: regForm.password,
        address: regForm.city.trim() ? { city: regForm.city.trim(), country: 'India' } : {},
      });
      showToast('Account created! Welcome to Cartora.');
      navigate('/', { replace: true });
    } catch (err) {
      setRegError(err.message);
    } finally {
      setRegBusy(false);
    }
  };

  const switchMode = (toRegister) => {
    setIsRegister(toRegister);
    setLoginError('');
    setRegError('');
  };

  return (
    <div className="min-h-[82vh] bg-[#e3e6e6] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[880px]">
        {/* Mobile Toggle Tabs */}
        <div className="flex md:hidden mb-4 bg-white rounded-lg p-1 border border-[#ddd] shadow-xs">
          <button
            type="button"
            onClick={() => switchMode(false)}
            className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors ${
              !isRegister ? 'bg-[#131921] text-white' : 'text-[#565959]'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchMode(true)}
            className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors ${
              isRegister ? 'bg-[#131921] text-white' : 'text-[#565959]'
            }`}
          >
            Register
          </button>
        </div>

        {/* Sliding Dual-Panel Container (Register LEFT, Login RIGHT) */}
        <div className="relative bg-white rounded-xl border border-[#ddd] shadow-xl overflow-hidden md:min-h-[540px]">
          <div className="grid md:grid-cols-2">
            {/* LEFT: Register Form */}
            <div
              className={`p-7 sm:p-10 flex flex-col justify-center transition-all duration-700 ease-in-out ${
                !isRegister
                  ? 'hidden md:flex md:opacity-0 md:pointer-events-none'
                  : 'flex md:opacity-100'
              }`}
            >
              <Link to="/" className="inline-flex flex-col items-start mb-4">
                <span className="text-2xl font-extrabold tracking-tight text-[#131921]">
                  cartora<span className="text-[#e47911]">.in</span>
                </span>
                <span className="w-12 h-0.5 bg-[#f90] rounded-full" />
              </Link>

              <h1 className="text-2xl font-bold text-[#0f1111] mb-1">Create Account</h1>
              <p className="text-xs text-[#565959] mb-4">Register as a new Cartora customer</p>

              {regError && (
                <div className="mb-3 rounded border border-[#c40000] bg-[#fff5f5] p-2.5 text-xs text-[#c40000] flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{regError}</span>
                </div>
              )}

              <form onSubmit={handleRegister} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#0f1111] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={regForm.name}
                    onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    placeholder="First and last name"
                    className="w-full px-3 py-1.5 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600] focus:ring-2 focus:ring-[#f3a847]/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0f1111] mb-1">
                    Email address *
                  </label>
                  <input
                    type="email"
                    required
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full px-3 py-1.5 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600] focus:ring-2 focus:ring-[#f3a847]/40"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-[#0f1111] mb-1">
                      Mobile
                    </label>
                    <input
                      type="tel"
                      value={regForm.phone}
                      onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                      placeholder="+91 98765..."
                      className="w-full px-3 py-1.5 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0f1111] mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      value={regForm.city}
                      onChange={(e) => setRegForm({ ...regForm, city: e.target.value })}
                      placeholder="Mumbai"
                      className="w-full px-3 py-1.5 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-[#0f1111] mb-1">
                      Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showRegPwd ? 'text' : 'password'}
                        required
                        value={regForm.password}
                        onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                        placeholder="Min 6 chars"
                        className="w-full px-3 py-1.5 pr-8 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPwd((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[#565959]"
                        aria-label="Toggle password"
                      >
                        {showRegPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0f1111] mb-1">
                      Confirm *
                    </label>
                    <input
                      type={showRegPwd ? 'text' : 'password'}
                      required
                      value={regForm.confirmPassword}
                      onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                      placeholder="Re-enter"
                      className="w-full px-3 py-1.5 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={regBusy}
                  className="w-full py-2.5 rounded-lg bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-sm font-semibold text-[#0f1111] shadow-xs disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {regBusy ? 'Creating account...' : 'Register'}
                </button>
              </form>
            </div>

            {/* RIGHT: Login Form */}
            <div
              className={`p-7 sm:p-10 flex flex-col justify-center transition-all duration-700 ease-in-out ${
                isRegister
                  ? 'hidden md:flex md:opacity-0 md:pointer-events-none'
                  : 'flex md:opacity-100'
              }`}
            >
              <Link to="/" className="inline-flex flex-col items-start mb-5">
                <span className="text-2xl font-extrabold tracking-tight text-[#131921]">
                  cartora<span className="text-[#e47911]">.in</span>
                </span>
                <span className="w-12 h-0.5 bg-[#f90] rounded-full" />
              </Link>

              <h1 className="text-2xl font-bold text-[#0f1111] mb-1">Welcome Back</h1>
              <p className="text-xs text-[#565959] mb-5">Sign in to your Cartora account</p>

              {loginError && (
                <div className="mb-3 rounded border border-[#c40000] bg-[#fff5f5] p-2.5 text-xs text-[#c40000] flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0f1111] mb-1">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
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
                      type={showLoginPwd ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full px-3 py-2 pr-9 text-sm border border-[#a6a6a6] rounded focus:outline-none focus:border-[#e77600] focus:ring-2 focus:ring-[#f3a847]/40"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPwd((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#565959]"
                      aria-label="Toggle password"
                    >
                      {showLoginPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loginBusy}
                  className="w-full py-2.5 rounded-lg bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-sm font-semibold text-[#0f1111] shadow-xs disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {loginBusy ? 'Signing in...' : 'Login'}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-[#eee] flex items-center justify-between text-xs">
                <span className="text-[#565959]">Administrator?</span>
                <Link
                  to="/admin/login"
                  className="inline-flex items-center gap-1 font-medium text-[#0066c0] hover:underline"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Login
                </Link>
              </div>
            </div>
          </div>

          {/* Sliding Overlay Panel (Desktop) — colorful navbar-matched gradient */}
          <div
            className={`hidden md:flex flex-col items-center justify-center text-center p-10 text-white overflow-hidden bg-gradient-to-br from-[#131921] via-[#232f3e] to-[#c45500] absolute top-0 left-0 w-1/2 h-full z-20 transition-transform duration-700 ease-in-out ${
              isRegister ? 'translate-x-full' : 'translate-x-0'
            }`}
          >
            {/* Decorative glowing navbar-accent orbs */}
            <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-[#febd69]/25 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-16 -right-16 w-56 h-56 rounded-full bg-[#f08804]/35 blur-2xl pointer-events-none" />

            <div className="relative z-10 space-y-4 max-w-xs">
              {isRegister ? (
                <>
                  <h2 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-xs">
                    Already a <span className="text-[#febd69]">Member?</span>
                  </h2>
                  <p className="text-sm text-[#f3f3f3] leading-relaxed">
                    Sign in to access your orders, saved addresses, and faster checkout.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode(false)}
                    className="mt-2 px-8 py-2.5 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] text-[#131921] text-sm font-bold shadow-lg transition-all hover:scale-105 cursor-pointer"
                  >
                    Login →
                  </button>
                </>
              ) : (
                <>
                  <h2 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-xs">
                    New to <span className="text-[#febd69]">Cartora?</span>
                  </h2>
                  <p className="text-sm text-[#f3f3f3] leading-relaxed">
                    Create your free customer account in seconds and start shopping great deals.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode(true)}
                    className="mt-2 px-8 py-2.5 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] text-[#131921] text-sm font-bold shadow-lg transition-all hover:scale-105 cursor-pointer"
                  >
                    ← Register
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
