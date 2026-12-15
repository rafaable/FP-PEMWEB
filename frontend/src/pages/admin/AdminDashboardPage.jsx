import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import {
  AlertCircle,
  AlertTriangle,
  Banknote,
  BarChart3,
  CalendarDays,
  ClipboardList,
  Eye,
  Plus,
  Scale,
  Shirt,
  Users,
  Wallet,
} from 'lucide-react';
import { formatRupiah, formatTanggalLengkap, getGreeting } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/StatusBadge';
import { BubbleDecor } from '../../components/BubbleDecor';
import { STATUS_THEME, STATUS_ORDER } from '../../components/statusTheme';
import { ErrorBanner, LoadingSpinner } from '../../components/StateViews';

const HERO_BUBBLES = [
  { size: 34, top: '12%', left: '44%', opacity: 0.3, tone: 'white', duration: 13, drift: 12 },
  { size: 16, top: '58%', left: '6%', opacity: 0.4, tone: 'aqua', delay: 0.8, duration: 9 },
  { size: 24, top: '20%', right: '30%', opacity: 0.32, tone: 'blue', delay: 1.5, duration: 11, drift: -10 },
];

function SevenDayChart({ data }) {
  if (!data || data.length === 0) return null;
  const maxVal = Math.ceil(Math.max(4, ...data.map((d) => d.count)) / 2) * 2;
  const width = 540;
  const height = 180;
  const padX = 36;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = data.map((d, idx) => {
    const x = padX + (idx / Math.max(1, data.length - 1)) * innerW;
    const y = padY + innerH - (d.count / maxVal) * innerH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padY + innerH} L ${points[0].x} ${padY + innerH} Z`;
  const today = points[points.length - 1];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 overflow-visible">
      <defs>
        <linearGradient id="buihChartGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#28C4BD" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#28C4BD" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((ratio) => {
        const y = padY + innerH - ratio * innerH;
        const val = Math.round(ratio * maxVal);
        return (
          <g key={ratio}>
            <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#D5E5ED" strokeDasharray="3 4" />
            <text x={padX - 8} y={y + 4} textAnchor="end" className="fill-muted text-[10px]">
              {val}
            </text>
          </g>
        );
      })}
      <path d={areaPath} fill="url(#buihChartGrad)" />
      <path d={linePath} fill="none" stroke="#1FA8A2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {/* buih berdenyut di titik hari ini */}
      <circle cx={today.x} cy={today.y} r="11" className="fill-aqua/20">
        <animate attributeName="r" values="8;14;8" dur="2.6s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.9;0.2;0.9" dur="2.6s" repeatCount="indefinite" />
      </circle>
      {points.map((p) => (
        <g key={p.date}>
          <circle cx={p.x} cy={p.y} r="4.5" fill="#fff" stroke="#1FA8A2" strokeWidth="2.5" />
          <text x={p.x} y={height - 2} textAnchor="middle" className="fill-muted text-[10px]">
            {p.label}
          </text>
          <text x={p.x} y={p.y - 10} textAnchor="middle" className="fill-navy font-display text-[11px] font-semibold">
            {p.count}
          </text>
        </g>
      ))}
    </svg>
  );
}

function StatusDonut({ total, counts }) {
  const items = [...new Set([...STATUS_ORDER, 'Dibatalkan'])].map((label) => ({
    label,
    value: counts[label] || 0,
    color: STATUS_THEME[label]?.color ?? '#E11D48',
  }));
  const sum = items.reduce((a, b) => a + b.value, 0) || 1;
  const r = 46;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative flex items-center justify-center">
        <svg width="136" height="136" viewBox="0 0 128 128" className="-rotate-90">
          <circle cx="64" cy="64" r={r} fill="none" stroke="#EAF4FD" strokeWidth="18" />
          {items.map((item) => {
            const len = (item.value / sum) * c;
            const seg = (
              <circle
                key={item.label}
                cx="64"
                cy="64"
                r={r}
                fill="none"
                stroke={item.color}
                strokeWidth="18"
                strokeLinecap="butt"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return seg;
          })}
        </svg>
        <div className="absolute text-center">
          <div className="font-display text-3xl font-semibold leading-none text-navy">{total}</div>
          <div className="mt-1 text-[11px] font-semibold text-muted">Order</div>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5 text-xs">
        {items.map((item) => {
          const pct = total > 0 ? (100 * item.value / total).toLocaleString('id-ID', { maximumFractionDigits: 1 }) : 0;
          return (
            <div key={item.label} className="flex items-center justify-between rounded-xl bg-soft px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="font-semibold text-deep">{item.label}</span>
              </div>
              <span className="font-bold text-navy">
                {item.value} <span className="font-medium text-muted">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, iconClass, label, value, hint, className = '' }) {
  return (
    <div
      className={`rounded-3xl border border-line/70 bg-white/90 p-4 shadow-card transition-transform duration-200 hover:-translate-y-0.5 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3 ${className}`}
    >
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-[0_8px_18px_-10px_rgba(18,56,75,0.5)] ${iconClass}`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-muted">{label}</div>
        <div className="font-display text-3xl font-semibold leading-tight text-navy">{value}</div>
        {hint && <div className="text-[11px] font-semibold text-aqua-deep">{hint}</div>}
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const { user } = useAuth();

  const { data: summary, loading, error, reload } = useFetch('/dashboard/summary', {
    interval: 10000,
  });

  if (loading && !summary) return <LoadingSpinner label="Memuat dashboard operasional..." />;
  if (error && !summary) return <ErrorBanner message={error} onRetry={reload} />;  
  if (!summary) return null;

  const batas = summary.pengaturan?.batas_pengambilan_hari ?? 7;
  const tarif = summary.pengaturan?.denda_per_hari ?? 2000;
  const maksimum = summary.pengaturan?.maks_denda_persen ?? 50;
  const firstName = user?.nama?.split(' ')[0] || 'Admin';

  return (
    <div className="space-y-6">
      {error && (
        <div role="status" className="rounded-xl bg-amber-50 p-3 text-sm">
          Pembaruan gagal. Data terakhir masih ditampilkan.{' '}
          <button type="button" className="underline" onClick={reload}>Coba lagi</button>
        </div>
      )}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br from-navy-deep via-navy to-deep text-white shadow-card">
          <BubbleDecor items={HERO_BUBBLES} extra={5} tones={['white', 'aqua', 'blue']} seed={21} />
          {/* air di dasar banner */}
          <svg
            viewBox="0 0 1440 96"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] block h-14 w-full text-aqua"
          >
            <path
              fill="currentColor"
              opacity="0.14"
              d="M0,40 C240,92 480,4 760,44 C1020,80 1240,12 1440,52 L1440,96 L0,96 Z"
            />
            <path
              fill="currentColor"
              opacity="0.22"
              d="M0,56 C200,10 420,92 720,52 C1000,14 1220,86 1440,40 L1440,96 L0,96 Z"
            />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-5 p-6 pb-12 sm:p-7 sm:pb-14">
            <div className="min-w-0 flex-1 space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-cyan-100 ring-1 ring-white/10">
                <CalendarDays className="h-3.5 w-3.5 text-sun" />
                {formatTanggalLengkap()}
              </span>
              <h2 className="font-display text-[28px] font-semibold leading-tight sm:text-[34px]">
                Selamat {getGreeting()}, <span className="text-aqua">{firstName}!</span>
              </h2>
              <p className="text-xs leading-6 text-slate-200 sm:text-sm">
                Kelola order, layanan, pembayaran, dan operasional laundry dengan lebih mudah dan
                efisien.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-100">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aqua/70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-aqua" />
                  </span>
                  {error ? 'Menunggu pembaruan' : 'Live - refresh 10 detik'}
                </span>
                <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-100">
                  Masuk hari ini: {summary.order_masuk_hari_ini} order
                </span>
                {summary.overdue_count > 0 && (
                  <Link
                    to="/admin/order?status=Selesai"
                    className="inline-flex items-center gap-1.5 rounded-full bg-sun px-3 py-1.5 text-[11px] font-bold text-navy transition-colors hover:bg-sun-deep"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {summary.overdue_count} order lewat batas ambil
                  </Link>
                )}
              </div>
            </div>
            <img
              src="/images/hero-laundry.jpg"
              alt="BUIH Laundry"
              className="hidden h-36 w-52 shrink-0 rotate-2 rounded-[2.5rem_2.5rem_1rem_1rem] border-4 border-white/80 object-cover shadow-xl sm:block"
            />
          </div>
        </div>

        <div className="xl:col-span-5 flex flex-col rounded-[28px] border border-line/70 bg-white/90 p-5 shadow-card">
          <h3 className="font-display text-lg font-semibold text-navy mb-3">Akses Cepat</h3>
          <div className="grid flex-1 grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { to: '/admin/order/baru', label: 'Buat Order', icon: Plus, tone: 'bg-sun/40 text-[#8a5a00]' },
              { to: '/admin/layanan', label: 'Kelola Layanan', icon: Shirt, tone: 'bg-aqua/25 text-aqua-deep' },
              { to: '/admin/pelanggan', label: 'Data Pelanggan', icon: Users, tone: 'bg-[#cfe6fb] text-navy' },
              { to: '/admin/rekap', label: 'Lihat Laporan', icon: BarChart3, tone: 'bg-emerald-100 text-emerald-700' },
            ].map((a) => {
              const Icon = a.icon;
              return (
                <Link
                  key={a.to}
                  to={a.to}
                  className="group flex flex-col items-center justify-center rounded-2xl border border-line/60 bg-soft p-3 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-aqua-deep hover:bg-sky"
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110 ${a.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="mt-2 text-[11px] font-bold text-navy leading-tight">{a.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ringkasan order */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <MetricCard
          icon={ClipboardList}
          iconClass="bg-sky text-aqua-deep"
          label="Total Order"
          value={summary.total_orders}
          hint="Semua order"
        />
        <MetricCard {...STATUS_THEME.Diterima} label="Diterima" value={summary.status_counts.Diterima} />
        <MetricCard
          icon={STATUS_THEME.Diproses.icon}
          iconClass={STATUS_THEME.Diproses.iconClass}
          label="Diproses"
          value={summary.status_counts.Diproses}
          hint={STATUS_THEME.Diproses.hint}
        />
        <MetricCard
          icon={STATUS_THEME.Selesai.icon}
          iconClass={STATUS_THEME.Selesai.iconClass}
          label="Selesai (Belum Diambil)"
          value={summary.belum_diambil_count}
          hint={STATUS_THEME.Selesai.hint}
        />
        <MetricCard
          icon={STATUS_THEME.Diambil.icon}
          iconClass={STATUS_THEME.Diambil.iconClass}
          label="Diambil"
          value={summary.status_counts.Diambil}
          hint={STATUS_THEME.Diambil.hint}
        />
        <MetricCard label="Dibatalkan" icon={AlertCircle} iconClass="bg-rose-100 text-rose-700"
          value={summary.status_counts.Dibatalkan ?? 0} hint="Tanpa tagihan" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-line/70 bg-white/90 p-4 shadow-card transition-transform duration-200 hover:-translate-y-0.5 flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy text-white shadow-[0_8px_18px_-10px_rgba(18,56,75,0.6)]">
            <Wallet className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-muted">Pendapatan Bulan Ini</div>
            <div className="font-display text-xl font-semibold leading-tight text-navy">
              {formatRupiah(summary.pendapatan_bulan_ini)}
            </div>
            <div className="text-[11px] font-semibold text-emerald-600">
              Hari ini: {formatRupiah(summary.pendapatan_hari_ini)}
            </div>
          </div>
        </div>
        <Link to="/admin/rekap" className="rounded-3xl border border-line bg-white p-4 shadow-card">
          <div className="text-xs font-semibold text-muted">Tunggakan Semua Periode</div>
          <div className="font-display text-xl font-semibold leading-tight text-navy">{formatRupiah(summary.total_tunggakan)}</div>
          <div className="text-xs font-semibold text-aqua-deep">Lihat rincian</div>
        </Link>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-[28px] border border-line/70 bg-white/90 p-5 shadow-card">
          <h3 className="font-display text-lg font-semibold text-navy mb-3">
            Grafik Order 7 Hari Terakhir
          </h3>
          <SevenDayChart data={summary.chart_7_hari} />
        </div>

        <div className="lg:col-span-5 rounded-[28px] border border-line/70 bg-white/90 p-5 shadow-card">
          <h3 className="font-display text-lg font-semibold text-navy mb-4">
            Distribusi Status Order
          </h3>
          <StatusDonut total={summary.total_orders} counts={summary.status_counts} />
        </div>
      </div>

      {/* Bottom: Recent Orders & Important Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-[28px] border border-line/70 bg-white/90 p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-navy">Order Terbaru</h3>
            <Link to="/admin/order" className="text-xs font-bold text-aqua-deep hover:underline">
              Lihat Semua →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-navy text-left text-white">
                  <th className="rounded-l-xl px-3 py-2.5 font-semibold">No. Order</th>
                  <th className="px-3 py-2.5 font-semibold">Pelanggan</th>
                  <th className="px-3 py-2.5 font-semibold">Layanan</th>
                  <th className="px-3 py-2.5 font-semibold">Total</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="rounded-r-xl px-3 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {summary.recent_orders.length === 0 && (
                  <tr><td colSpan={6} className="py-6 text-center">Belum ada order.</td></tr>
                )}
                {summary.recent_orders.map((order) => (
                  <tr key={order.id_order} className="hover:bg-sky/50">
                    <td className="px-3 py-2.5 font-bold text-navy">{order.kode_order}</td>
                    <td className="px-3 py-2.5 text-deep">{order.pelanggan?.nama}</td>
                    <td className="px-3 py-2.5 text-deep">
                      {order.detail_orders?.[0]?.layanan?.nama_layanan}
                    </td>
                    <td className="px-3 py-2.5 font-bold text-navy">
                      {formatRupiah(order.total_tagihan)}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={order.status} order={order} />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Link
                        to={`/admin/order/${order.id_order}`}
                        className="inline-flex items-center justify-center rounded-full border border-line p-1.5 text-deep transition-colors hover:border-aqua-deep hover:bg-sky hover:text-aqua-deep"
                        title="Lihat Detail"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-[28px] border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
          <div className="flex items-center gap-2 font-display text-lg font-semibold text-navy">
            <AlertCircle className="h-5 w-5 text-aqua-deep" />
            Informasi Penting
          </div>
          <div className="space-y-3 text-sm">
            {[
              {
                icon: CalendarDays,
                tone: 'bg-sun/40 text-[#8a5a00]',
                title: 'Batas pengambilan',
                text: `Maksimal ${batas} hari setelah tanggal selesai. (${summary.overdue_count} order melewati batas)`,
              },
              {
                icon: Scale,
                tone: 'bg-aqua/25 text-aqua-deep',
                title: 'Batas kiloan',
                text: 'Maksimal 50 kg per order (minimal 1 kg).',
              },
              {
                icon: Banknote,
                tone: 'bg-[#cfe6fb] text-navy',
                title: 'Denda keterlambatan',
                text: 'Mulai hari ke-' + (batas + 1) + ' sebesar ' + formatRupiah(tarif) + '/hari (maks. ' + maksimum + '% subtotal).',
              },
            ].map((info) => {
              const Icon = info.icon;
              return (
                <div key={info.title} className="flex items-start gap-3 rounded-2xl bg-soft p-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${info.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="font-bold text-navy">{info.title}</div>
                    <div className="text-xs leading-5 text-muted">{info.text}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
