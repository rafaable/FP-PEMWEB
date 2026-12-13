import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, MapPin, Phone, Clock } from 'lucide-react';
import { BuihLogo } from '../components/BuihLogo';
import { BubbleDecor } from '../components/BubbleDecor';
import { useAuth } from '../context/AuthContext';

const FOOTER_BUBBLES = [
  { size: 44, top: '-4%', right: '3%', opacity: 0.8, tone: 'white', duration: 16, drift: -8, rise: -16 },
  { size: 20, top: '30%', right: '1.5%', opacity: 0.85, tone: 'aqua', delay: 1.1, duration: 11, rise: -14 },
  { size: 14, bottom: '28%', right: '5%', opacity: 0.85, tone: 'navy', delay: 0.4, duration: 9 },
  { size: 36, bottom: '-6%', left: '2%', opacity: 0.8, tone: 'blue', duration: 15, drift: 8, rise: -14 },
  { size: 16, top: '16%', left: '1.5%', opacity: 0.85, tone: 'aqua', delay: 1.7, duration: 10 },
  { size: 12, bottom: '10%', left: '49%', opacity: 0.9, tone: 'blue', delay: 2.1, duration: 8 },
  { size: 24, bottom: '6%', right: '24%', opacity: 0.75, tone: 'aqua', delay: 1.3, duration: 11 },
];

export function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');

  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveSection('');
      return;
    }

    const sectionIds = ['tentang-kami', 'hubungi-kami'];

    const computeActive = () => {
      if (window.scrollY < 180) {
        setActiveSection('');
        return;
      }
      let current = '';
      sectionIds.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.42) current = id;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8) {
        current = 'hubungi-kami';
      }
      setActiveSection(current);
    };

    computeActive();
    window.addEventListener('scroll', computeActive, { passive: true });
    window.addEventListener('resize', computeActive);
    return () => {
      window.removeEventListener('scroll', computeActive);
      window.removeEventListener('resize', computeActive);
    };
  }, [location.pathname, location.hash]);

  const isHome = location.pathname === '/';
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const activeBeranda = isHome && activeSection === '';
  const activeTentang = isHome && activeSection === 'tentang-kami';
  const activeHubungi = isHome && activeSection === 'hubungi-kami';
  const activeLayanan = location.pathname.startsWith('/layanan');

  const navClass = (active) =>
    `relative pb-1.5 text-[15px] font-semibold transition-colors duration-200 after:absolute after:-bottom-0.5 after:left-0 after:h-[2px] after:rounded-full after:bg-aqua after:transition-all after:duration-300 ${
      active
        ? 'text-navy after:w-full'
        : 'text-muted after:w-0 hover:text-navy hover:after:w-full'
    }`;

  const mobileNavClass = (active) =>
    `block rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
      active ? 'bg-sky text-navy' : 'text-deep hover:bg-sky/70 hover:text-navy'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-soft">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-white/90 backdrop-blur-md">
        <div className="buih-container flex h-16 items-center justify-between gap-4 lg:h-[72px]">
          <Link to="/" className="flex shrink-0 items-center" onClick={() => setMobileOpen(false)}>
            <BuihLogo subtitle="Laundry & Dry Cleaning" />
          </Link>

          <nav className="hidden items-center gap-9 lg:flex">
            <Link to="/" className={navClass(activeBeranda)}>
              Beranda
            </Link>
            <Link to="/layanan" className={navClass(activeLayanan)}>
              Layanan
            </Link>
            <Link to="/#tentang-kami" className={navClass(activeTentang)}>
              Tentang Kami
            </Link>
            <Link to="/#hubungi-kami" className={navClass(activeHubungi)}>
              Hubungi Kami
            </Link>
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            {user ? (
              <Link
                to={user.role === 'KARYAWAN' ? '/admin' : '/app'}
                className="inline-flex items-center rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-navy-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua focus-visible:ring-offset-2"
              >
                {user.role === 'KARYAWAN' ? 'Panel Admin' : 'Portal Pelanggan'}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-navy transition-colors duration-200 hover:border-navy hover:bg-sky/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua focus-visible:ring-offset-2"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-navy-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua focus-visible:ring-offset-2"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="rounded-xl p-2 text-deep transition-colors hover:bg-sky lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-line bg-white px-4 pb-4 pt-3 lg:hidden">
            <nav className="space-y-1">
              <Link to="/" onClick={() => setMobileOpen(false)} className={mobileNavClass(activeBeranda)}>
                Beranda
              </Link>
              <Link
                to="/layanan"
                onClick={() => setMobileOpen(false)}
                className={mobileNavClass(activeLayanan)}
              >
                Layanan
              </Link>
              <Link
                to="/#tentang-kami"
                onClick={() => setMobileOpen(false)}
                className={mobileNavClass(activeTentang)}
              >
                Tentang Kami
              </Link>
              <Link
                to="/#hubungi-kami"
                onClick={() => setMobileOpen(false)}
                className={mobileNavClass(activeHubungi)}
              >
                Hubungi Kami
              </Link>
            </nav>
            <div className="mt-3 flex gap-2 border-t border-line pt-3">
              {user ? (
                <Link
                  to={user.role === 'KARYAWAN' ? '/admin' : '/app'}
                  onClick={() => setMobileOpen(false)}
                  className="w-full rounded-full bg-navy px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Buka Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-full border border-line px-4 py-2.5 text-center text-sm font-semibold text-navy"
                  >
                    Masuk
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-full bg-navy px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <div className={`relative z-20 ${isAuthPage ? '-mt-12 sm:-mt-16 lg:-mt-24' : ''}`}>
      <svg
        viewBox="0 0 1440 96"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none -mb-px block h-12 w-full text-sky sm:h-16 lg:h-24"
      >
        <path
          fill="currentColor"
          opacity="0.55"
          d="M0,40 C240,92 480,4 760,44 C1020,80 1240,12 1440,52 L1440,96 L0,96 Z"
        />
        <path
          fill="currentColor"
          d="M0,56 C200,10 420,92 720,52 C1000,14 1220,86 1440,40 L1440,96 L0,96 Z"
        />
      </svg>
      <footer className="relative overflow-hidden bg-sky">
        <BubbleDecor items={FOOTER_BUBBLES} />
        <div className="buih-container relative z-10 pb-5 pt-4 sm:pt-6">
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 md:grid-cols-[1.35fr_0.9fr_1.1fr_1.2fr] md:gap-8">
            <div>
              <div className="[&>img]:h-11">
                <BuihLogo subtitle="Laundry & Dry Cleaning" />
              </div>
              <p className="mt-3 max-w-[17rem] text-[13px] leading-6 text-deep/80">
                Solusi laundry praktis, bersih, dan tepat waktu untuk keseharianmu.
              </p>
            </div>

            <div>
              <h4 className="text-[13px] font-bold uppercase tracking-[0.12em] text-navy">Navigasi</h4>
              <ul className="mt-3 space-y-1.5 text-[13px] text-deep/80">
                <li>
                  <Link to="/" className="transition-colors hover:text-navy">
                    Beranda
                  </Link>
                </li>
                <li>
                  <Link to="/layanan" className="transition-colors hover:text-navy">
                    Layanan
                  </Link>
                </li>
                <li>
                  <Link to="/#tentang-kami" className="transition-colors hover:text-navy">
                    Tentang Kami
                  </Link>
                </li>
                <li>
                  <Link to="/#faq" className="transition-colors hover:text-navy">
                    FAQ
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-[13px] font-bold uppercase tracking-[0.12em] text-navy">Layanan</h4>
              <ul className="mt-3 space-y-1.5 text-[13px] text-deep/80">
                <li>
                  <Link to="/layanan?tipe=Kiloan" className="transition-colors hover:text-navy">
                    Kiloan (Reguler &amp; Express)
                  </Link>
                </li>
                <li>
                  <Link to="/layanan?tipe=Satuan" className="transition-colors hover:text-navy">
                    Satuan (Jas, Bedcover, dll)
                  </Link>
                </li>
                <li>
                  <Link to="/#cara-kerja" className="transition-colors hover:text-navy">
                    Antar di Tempat &amp; Antar-Jemput
                  </Link>
                </li>
              </ul>
            </div>

            <div id="hubungi-kami">
              <h4 className="text-[13px] font-bold uppercase tracking-[0.12em] text-navy">Kontak</h4>
              <ul className="mt-3 space-y-2 text-[13px] text-deep/80">
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-aqua-deep" />
                  <span>Jl. Raya Kaliraya No. 12, Kec. Beji, Kota Depok</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-aqua-deep" />
                  <span>+62 812-3456-7890</span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-aqua-deep" />
                  <span>Senin – Sabtu, 08.00 – 20.00 WIB</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-1 border-t border-navy/10 pt-4 text-[11px] text-deep/75 sm:flex-row sm:items-center sm:justify-between">
            <span>
              &copy; {new Date().getFullYear()} By BUIH Laundry.
            </span>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
