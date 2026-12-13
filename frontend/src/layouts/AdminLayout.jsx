import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  Settings,
  Shirt,
  Users,
  X,
} from 'lucide-react';
import { BuihLogo } from '../components/BuihLogo';
import { BubbleDecor } from '../components/BubbleDecor';
import { useAuth } from '../context/AuthContext';

const ADMIN_BUBBLES = [
  { size: 30, top: '6%', right: '2%', opacity: 0.3, tone: 'aqua', duration: 14, drift: 10 },
  { size: 18, top: '38%', left: '1%', opacity: 0.35, tone: 'blue', delay: 1.2, duration: 11 },
  { size: 36, bottom: '8%', right: '3%', opacity: 0.25, tone: 'aqua', delay: 0.6, duration: 16, drift: -12 },
];

function WashingIllustration() {
  return (
    <svg
      viewBox="0 0 80 64"
      className="h-16 w-20 text-aqua"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      {/* buih naik dari mesin */}
      <circle className="machine-bubble" cx="44" cy="7" r="2.4" style={{ animationDelay: '0s' }} />
      <circle className="machine-bubble" cx="54" cy="5" r="1.8" style={{ animationDelay: '1.3s' }} />
      <circle className="machine-bubble" cx="62" cy="8" r="2.8" style={{ animationDelay: '2.4s' }} />
      <rect x="28" y="8" width="44" height="50" rx="5" />
      <line x1="28" y1="20" x2="72" y2="20" />
      <circle cx="50" cy="39" r="12" />
      <circle className="machine-drum" cx="50" cy="39" r="7" strokeDasharray="7 5" />
      <circle cx="36" cy="14" r="1.5" fill="currentColor" />
      <circle cx="42" cy="14" r="1.5" fill="currentColor" />
      <path d="M6 34h18l-2 22H8L6 34Z" />
    </svg>
  );
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/order', label: 'Order', icon: ClipboardList },
    { to: '/admin/order/baru', label: 'Order Walk-in', icon: PlusCircle },
    { to: '/admin/layanan', label: 'Layanan', icon: Shirt },
    { to: '/admin/pelanggan', label: 'Pelanggan', icon: Users },
    { to: '/admin/rekap', label: 'Rekap & Pembayaran', icon: BarChart3 },
    { to: '/admin/lainnya', label: 'Pengaturan', icon: Settings },
  ];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (quickSearch.trim()) {
      navigate(`/admin/order?search=${encodeURIComponent(quickSearch.trim())}`);
      setQuickSearch('');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-navy-deep text-white">
      <div>
        <div className="px-5 py-5 border-b border-white/10">
          <Link to="/admin" onClick={() => setSidebarOpen(false)}>
            <BuihLogo light subtitle="Laundry" />
          </Link>
        </div>

        <div className="px-4 pt-5 pb-2">
          <p className="px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-aqua/70">
            Menu Admin
          </p>
        </div>

        <nav className="space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-aqua text-navy shadow-sm'
                      : 'text-white/70 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Mesin cuci beranimasi & logout di bawah */}
      <div className="p-4 space-y-3 border-t border-white/10">
        <div className="hidden lg:flex items-center justify-center py-2 opacity-50">
          <WashingIllustration />
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 transition"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-soft">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full z-10">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 text-white/70 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-line/70 bg-white/85 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-lg p-2 text-deep hover:bg-sky"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-display text-xl font-semibold text-navy leading-tight">
                  Panel Operasional
                </h1>
                <p className="text-xs text-muted hidden sm:block">
                  Kelola seluruh operasional BUIH Laundry.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative">
                <Search className="h-4 w-4 text-muted absolute left-3" />
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Cari kode order / pelanggan..."
                  className="w-64 rounded-full border border-line bg-soft pl-9 pr-3 py-2 text-sm text-navy placeholder:text-muted/80 focus:border-aqua focus:bg-white focus:outline-none focus:ring-2 focus:ring-aqua/20"
                />
              </form>

              <Link
                to="/admin/order?status=Selesai"
                className="relative rounded-full border border-line bg-white p-2 text-deep transition-colors hover:border-aqua/60 hover:bg-sky/60"
                title="Lihat order siap diambil"
              >
                <Bell className="h-4.5 w-4.5" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-aqua" />
              </Link>

              <div className="flex items-center gap-2.5 pl-3 border-l border-line">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy font-display text-sm font-semibold text-white ring-2 ring-aqua/40">
                  {user?.nama?.charAt(0)?.toUpperCase() || 'K'}
                </div>
                <div className="hidden sm:block leading-tight">
                  <div className="text-sm font-bold text-navy">{user?.nama}</div>
                  <div className="text-[11px] font-medium text-muted">
                    {user?.jabatan || 'Karyawan'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="relative flex-1 overflow-hidden p-4 sm:p-6">
          <BubbleDecor items={ADMIN_BUBBLES} extra={5} seed={11} />
          <div className="relative z-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
