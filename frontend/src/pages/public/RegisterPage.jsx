import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, MapPin, Phone, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ErrorBanner } from '../../components/StateViews';
import { BuihLogo } from '../../components/BuihLogo';
import { BubbleDecor } from '../../components/BubbleDecor';

const AUTH_BUBBLES = [
  { size: 42, top: '8%', left: '5%', opacity: 0.32, tone: 'white', duration: 13, drift: 12 },
  { size: 14, top: '24%', left: '15%', opacity: 0.52, tone: 'blue', delay: 0.8, duration: 9 },
  { size: 47, bottom: '3%', right: '3%', opacity: 0.22, tone: 'aqua', duration: 16, drift: -12 },
  { size: 19, bottom: '21%', right: '16%', opacity: 0.4, tone: 'white', delay: 1.2, duration: 10 },
  { size: 10, top: '40%', right: '38%', opacity: 0.44, tone: 'aqua', delay: 1.8, duration: 8 },
  { size: 33, top: '58%', left: '1%', opacity: 0.2, tone: 'blue', delay: 1.4, duration: 15, drift: 10 },
];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nama: '',
    email: '',
    no_hp: '',
    alamat: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-line bg-white/80 py-2.5 pl-10 pr-3.5 text-sm text-navy placeholder:text-muted/80 focus:border-aqua focus:bg-white focus:outline-none focus:ring-2 focus:ring-aqua/25';
  const labelClass = 'mb-1 block text-xs font-semibold uppercase tracking-wider text-deep';

  return (
    <div className="hero-atmosphere relative flex min-h-[80vh] items-center overflow-hidden">
      <div className="hero-dots absolute inset-0 opacity-50" aria-hidden="true" />
      <BubbleDecor items={AUTH_BUBBLES} />

      <div className="buih-container relative z-10 w-full pb-28 pt-10 sm:pt-14 lg:pb-36 lg:pt-16">
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16">
          {/* Brand / intro */}
          <div>
            <div className="hidden lg:block">
              <BuihLogo />
            </div>
            <h1 className="font-display text-[34px] font-semibold leading-[1.08] text-navy sm:text-[42px] lg:mt-7 lg:text-[48px]">
              Daftar Akun <span className="text-aqua">Pelanggan</span>
            </h1>
            <p className="mt-4 max-w-md text-base leading-7 text-deep/90">
              Buat akun untuk memesan laundry dan memantau progres cucian secara real-time.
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
            <ErrorBanner message={error} />

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className={labelClass}>Nama Lengkap</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={form.nama}
                    onChange={handleChange('nama')}
                    placeholder="Contoh: Nabila Putri"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange('email')}
                    placeholder="nama@email.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Nomor WhatsApp</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="tel"
                    required
                    autoComplete="tel"
                    value={form.no_hp}
                    onChange={handleChange('no_hp')}
                    placeholder="081234567890"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Alamat (Untuk Antar-Jemput)</label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-muted" />
                  <textarea
                    rows={2}
                    autoComplete="street-address"
                    value={form.alamat}
                    onChange={handleChange('alamat')}
                    placeholder="Jl. Margonda Raya No. 88, Depok"
                    className={`${inputClass} py-2`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Password (min. 6 karakter)</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={handleChange('password')}
                    placeholder="Minimal 6 karakter"
                    className={`${inputClass} pr-11`}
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
                {submitting ? 'Mendaftarkan...' : 'Daftar Sekarang'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              Sudah punya akun?{' '}
              <Link
                to="/login"
                className="font-semibold text-navy underline-offset-2 hover:text-aqua-deep hover:underline"
              >
                Masuk di sini
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
