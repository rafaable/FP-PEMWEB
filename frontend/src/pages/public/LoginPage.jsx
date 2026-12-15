import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ErrorBanner } from '../../components/StateViews';
import { BuihLogo } from '../../components/BuihLogo';
import { BubbleDecor } from '../../components/BubbleDecor';

const AUTH_BUBBLES = [
  { size: 42, top: '9%', left: '5%', opacity: 0.34, tone: 'white', duration: 13, drift: 12 },
  { size: 14, top: '25%', left: '15%', opacity: 0.54, tone: 'blue', delay: 0.8, duration: 9 },
  { size: 46, bottom: '4%', right: '3%', opacity: 0.24, tone: 'aqua', duration: 16, drift: -12 },
  { size: 19, bottom: '23%', right: '16%', opacity: 0.42, tone: 'white', delay: 1.2, duration: 10 },
  { size: 10, top: '42%', right: '38%', opacity: 0.46, tone: 'aqua', delay: 1.8, duration: 8 },
  { size: 32, top: '62%', left: '2%', opacity: 0.22, tone: 'blue', delay: 1.4, duration: 15, drift: 10 },
];

export function LoginPage() {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const expired = searchParams.get('expired') === '1';
  const notice = location.state?.notice || '';
  const redirectFrom = location.state?.from || '';

  useEffect(() => {
    if (!loading && user) {
      navigate(user.role === 'KARYAWAN' ? '/admin' : '/app', {
        replace: true,
      });
    }
  }, [loading, user, navigate]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(email, password);
      if (loggedUser.role === 'KARYAWAN') {
        navigate(redirectFrom.startsWith('/admin') ? redirectFrom : '/admin', { replace: true });
      } else {
        navigate(redirectFrom.startsWith('/app') ? redirectFrom : '/app', { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  if (loading || user) {
    return null;
  }

  return (
    <div className="hero-atmosphere relative flex min-h-[75vh] items-center overflow-hidden">
      <div className="hero-dots absolute inset-0 opacity-50" aria-hidden="true" />
      <BubbleDecor items={AUTH_BUBBLES} />

      <div className="buih-container relative z-10 w-full pb-28 pt-10 sm:pt-14 lg:pb-36 lg:pt-16">
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16">
          {/* Brand / intro */}
          <div>
            <div className="hidden lg:block">
              <BuihLogo />
            </div>
            <h1 className="font-display text-[34px] font-semibold leading-[1.08] text-navy sm:text-[42px] lg:mt-7 lg:text-[48px]">
              Masuk ke <span className="text-aqua">BUIH Laundry</span>
            </h1>
            <p className="mt-4 max-w-md text-base leading-7 text-deep/90">
              Masuk untuk pelanggan maupun karyawan menggunakan email dan password.
            </p>

            <div className="relative mt-8 hidden lg:block">
              <div className="pointer-events-none absolute inset-x-8 top-6 h-[78%] rotate-3 rounded-[10rem_10rem_2rem_2rem] bg-white/35" />
              <div className="foam-arch relative overflow-hidden border-[6px] border-white/80 bg-white shadow-[0_26px_60px_-45px_rgba(18,56,75,0.7)]">
                <img
                  src="/images/hero-laundry.jpg"
                  alt="BUIH Laundry - Handuk bersih terlipat rapi"
                  className="h-60 w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy/45 via-transparent to-white/10" />
                <span className="absolute bottom-4 left-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-navy backdrop-blur">
                  BUIH Laundry &amp; Dry Cleaning
                </span>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="rounded-[30px] border border-white/90 bg-white/78 p-5 shadow-[0_28px_70px_-48px_rgba(18,56,75,0.7)] backdrop-blur-md sm:p-7">
            {(notice || expired) && (
              <div className="mb-4 rounded-2xl border border-sun/50 bg-sun/15 px-4 py-3 text-center text-sm font-semibold text-navy">
                {expired ? 'Sesi berakhir. Silakan login kembali.' : notice}
              </div>
            )}

            <ErrorBanner message={error} />

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-deep">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full rounded-xl border border-line bg-white/80 py-2.5 pl-10 pr-3.5 text-sm text-navy placeholder:text-muted/80 focus:border-aqua focus:bg-white focus:outline-none focus:ring-2 focus:ring-aqua/25"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-deep">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full rounded-xl border border-line bg-white/80 py-2.5 pl-10 pr-11 text-sm text-navy placeholder:text-muted/80 focus:border-aqua focus:bg-white focus:outline-none focus:ring-2 focus:ring-aqua/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition-colors hover:bg-sky hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full cursor-pointer rounded-xl bg-navy py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy-deep active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua focus-visible:ring-offset-2"
              >
                {submitting ? 'Memproses...' : 'Masuk'}
              </button>
            </form>

            {/* Demo Quick Access */}
            <div className="mt-6 border-t border-line pt-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-deep">
                <Sparkles className="h-3.5 w-3.5 text-aqua-deep" />
                Akun Demo (Klik untuk isi otomatis)
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('nabila@mail.com', 'pelanggan123')}
                  className="cursor-pointer rounded-xl border border-line bg-white px-2.5 py-2 text-xs font-semibold text-navy transition-colors hover:border-aqua hover:bg-sky/40"
                >
                  Pelanggan (Nabila)
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('rizki@buihlaundry.id', 'karyawan123')}
                  className="cursor-pointer rounded-xl border border-line bg-white px-2.5 py-2 text-xs font-semibold text-navy transition-colors hover:border-aqua hover:bg-sky/40"
                >
                  Karyawan (Rizki)
                </button>
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-muted">
              Belum punya akun pelanggan?{' '}
              <Link
                to="/register"
                className="font-semibold text-navy underline-offset-2 hover:text-aqua-deep hover:underline"
              >
                Daftar di sini
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
