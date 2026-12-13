import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, User, X } from 'lucide-react';
import { BuihLogo } from '../components/BuihLogo';
import { BubbleDecor } from '../components/BubbleDecor';
import { useAuth } from '../context/AuthContext';

const CUSTOMER_BUBBLES = [
  { size: 30, top: '8%', right: '2%', opacity: 0.3, tone: 'aqua', duration: 14, drift: 10 },
  { size: 18, top: '34%', left: '1%', opacity: 0.35, tone: 'blue', delay: 1.2, duration: 11 },
  { size: 36, bottom: '10%', right: '3%', opacity: 0.25, tone: 'aqua', delay: 0.6, duration: 16, drift: -12 },
];

export function CustomerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navClass = ({ isActive }) =>
    `relative pb-1.5 text-[15px] font-semibold transition-colors duration-200 after:absolute after:-bottom-0.5 after:left-0 after:h-[2px] after:rounded-full after:bg-aqua after:transition-all after:duration-300 ${
      isActive
        ? 'text-navy after:w-full'
        : 'text-muted after:w-0 hover:text-navy hover:after:w-full'
    }`;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-soft">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-white/90 backdrop-blur-md no-print">
        <div className="buih-container flex h-16 items-center justify-between gap-4 lg:h-[72px]">
          <Link to="/app" className="flex shrink-0 items-center" onClick={() => setMobileOpen(false)}>
            <BuihLogo subtitle="Laundry & Dry Cleaning" />
          </Link>

          <nav className="hidden items-center gap-7 lg:flex">
            <NavLink to="/app" end className={navClass}>
              Beranda
            </NavLink>
            <NavLink to="/app/layanan" className={navClass}>
              Layanan
            </NavLink>
            <NavLink to="/app/pesanan" className={navClass}>
              Pesanan Saya
            </NavLink>
            <NavLink to="/app/riwayat" className={navClass}>
              Riwayat
            </NavLink>
            <NavLink to="/app/profil" className={navClass}>
              Profil
            </NavLink>
          </nav>

          <div className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex cursor-pointer items-center gap-2.5 rounded-full border border-line bg-soft py-1.5 pl-2 pr-3 transition-colors hover:border-aqua/60 hover:bg-sky/60"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                {user?.nama?.charAt(0)?.toUpperCase() || 'P'}
              </div>
              <span className="text-sm font-semibold text-navy">{user?.nama}</span>
              <ChevronDown className="h-4 w-4 text-muted" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-3xl border border-line/70 bg-white/90 py-1.5 shadow-[0_18px_40px_-20px_rgba(18,56,75,0.35)]">
                <Link
                  to="/app/profil"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-deep transition-colors hover:bg-sky/60 hover:text-navy"
                >
                  <User className="h-4 w-4" />
                  Profil Saya
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm text-rose-600 transition-colors hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Keluar
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="rounded-xl p-2 text-deep transition-colors hover:bg-sky lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-line bg-white px-4 py-3 lg:hidden">
            <nav className="space-y-1">
              <Link
                to="/app"
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-deep hover:bg-sky/70 hover:text-navy"
              >
                Beranda
              </Link>
              <Link
                to="/app/layanan"
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-deep hover:bg-sky/70 hover:text-navy"
              >
                Layanan
              </Link>
              <Link
                to="/app/pesanan"
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-deep hover:bg-sky/70 hover:text-navy"
              >
                Pesanan Saya
              </Link>
              <Link
                to="/app/riwayat"
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-deep hover:bg-sky/70 hover:text-navy"
              >
                Riwayat
              </Link>
              <Link
                to="/app/profil"
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-deep hover:bg-sky/70 hover:text-navy"
              >
                Profil
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="block w-full cursor-pointer border-t border-line px-3 pt-3 pb-1 text-left text-sm font-semibold text-rose-600"
              >
                Keluar
              </button>
            </nav>
          </div>
        )}
      </header>

      <div className="relative flex-1 overflow-hidden">
        <BubbleDecor items={CUSTOMER_BUBBLES} extra={5} seed={13} />
        <main className="buih-container relative z-10 py-6 sm:py-8">
          <Outlet />
        </main>
      </div>

      <footer className="relative mt-20 no-print">
        <svg
          className="block h-[48px] w-full text-sky sm:h-[64px]"
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M0 44C160 10 330 2 520 20s380 54 560 36 240-38 360-30v54H0V44Z"
          />
        </svg>
        <div className="bg-sky">
          <div className="buih-container pb-8 pt-10">
            <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <BuihLogo subtitle="Laundry & Dry Cleaning" />
                <p className="mt-4 max-w-xs text-sm leading-6 text-deep/80">
                  Solusi laundry praktis, bersih, dan tepat waktu untuk keseharianmu.
                </p>
              </div>
              <div>
                <h4 className="text-sm font-bold text-navy">Navigasi</h4>
                <ul className="mt-4 space-y-2.5 text-sm text-deep/80">
                  <li>
                    <Link to="/app" className="transition-colors hover:text-navy">
                      Beranda
                    </Link>
                  </li>
                  <li>
                    <Link to="/app/layanan" className="transition-colors hover:text-navy">
                      Layanan
                    </Link>
                  </li>
                  <li>
                    <Link to="/app/pesanan" className="transition-colors hover:text-navy">
                      Pesanan Saya
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-bold text-navy">Bantuan</h4>
                <ul className="mt-4 space-y-2.5 text-sm text-deep/80">
                  <li>
                    <Link to="/#faq" className="transition-colors hover:text-navy">
                      FAQ
                    </Link>
                  </li>
                  <li>
                    <Link to="/#cara-kerja" className="transition-colors hover:text-navy">
                      Cara Pemesanan
                    </Link>
                  </li>
                  <li>
                    <Link to="/#ketentuan" className="transition-colors hover:text-navy">
                      Syarat &amp; Ketentuan
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-bold text-navy">Kontak</h4>
                <ul className="mt-4 space-y-2.5 text-sm text-deep/80">
                  <li>Jl. Raya Kaliraya No. 12, Depok</li>
                  <li>+62 812-3456-7890</li>
                  <li>Senin – Sabtu, 08.00 – 20.00 WIB</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
