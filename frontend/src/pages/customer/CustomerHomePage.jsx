import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Plus,
  ShoppingBag,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { formatRupiah, formatTanggal, getGreeting } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge, PaymentBadge } from '../../components/StatusBadge';
import { BubbleDecor, WaveEdge } from '../../components/BubbleDecor';
import { STATUS_THEME, STATUS_ORDER } from '../../components/statusTheme';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/StateViews';

const HOME_BUBBLES = [
  { size: 40, top: '9%', left: '4%', opacity: 0.34, tone: 'white', duration: 13, drift: 12 },
  { size: 15, top: '30%', left: '46%', opacity: 0.5, tone: 'blue', delay: 0.8, duration: 9 },
  { size: 44, bottom: '14%', right: '4%', opacity: 0.26, tone: 'aqua', duration: 16, drift: -12 },
  { size: 20, top: '14%', right: '30%', opacity: 0.4, tone: 'aqua', delay: 1.4, duration: 10 },
];

export function CustomerHomePage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await apiFetch('/dashboard/customer');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const firstName = user?.nama?.split(' ')[0] || 'Pelanggan';

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="hero-atmosphere relative isolate overflow-hidden rounded-[32px] border border-white/80 shadow-card">
        <BubbleDecor items={HOME_BUBBLES} seed={7} />
        <div className="hero-dots absolute inset-0 opacity-40" aria-hidden="true" />
        <WaveEdge className="!h-10 sm:!h-12 lg:!h-14" />
        <div className="relative z-10 grid grid-cols-1 items-center gap-8 p-6 pb-14 sm:p-10 sm:pb-16 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1 text-xs font-semibold text-deep shadow-sm ring-1 ring-white">
              <Sparkles className="h-3.5 w-3.5 text-sun-deep" />
              Portal Pelanggan BUIH
            </span>
            <h1 className="font-display text-[32px] font-semibold leading-[1.1] text-navy sm:text-[42px]">
              Selamat {getGreeting()},{' '}
              <span className="aqua-underline text-aqua">{firstName}!</span>
            </h1>
            <p className="max-w-lg text-sm leading-7 text-deep/90 sm:text-base">
              Pantau status pesanan laundry kamu, lihat riwayat, dan kelola akun dengan mudah, semua
              dari satu tempat.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/app/order/baru"
                className="inline-flex items-center gap-2 rounded-full bg-sun px-5 py-3 text-sm font-bold text-navy shadow-[0_16px_34px_-22px_rgba(242,180,55,0.95)] transition-colors hover:bg-sun-deep"
              >
                <Plus className="h-4 w-4" />
                Buat Order Baru
              </Link>
              <Link
                to="/app/pesanan"
                className="inline-flex items-center gap-2 rounded-full border border-navy/15 bg-white/80 px-5 py-3 text-sm font-semibold text-navy transition-colors hover:border-navy hover:bg-white"
              >
                Lihat Pesanan Saya
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { icon: Clock, text: 'Status real-time', tone: 'text-sun-deep' },
                { icon: Bell, text: 'Pengingat ambil 7 hari', tone: 'text-aqua-deep' },
                { icon: FileText, text: 'Riwayat & nota', tone: 'text-emerald-600' },
              ].map((chip) => {
                const Icon = chip.icon;
                return (
                  <span
                    key={chip.text}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1.5 text-[11px] font-semibold text-deep ring-1 ring-white"
                  >
                    <Icon className={`h-3.5 w-3.5 ${chip.tone}`} />
                    {chip.text}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="pointer-events-none absolute inset-x-8 top-5 h-[78%] rotate-3 rounded-[10rem_10rem_2rem_2rem] bg-white/40" />
            <div className="foam-arch relative overflow-hidden border-[6px] border-white/85 bg-white shadow-[0_26px_60px_-45px_rgba(18,56,75,0.7)]">
              <img
                src="/images/hero-laundry.jpg"
                alt="BUIH Laundry"
                className="h-56 w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/40 via-transparent to-white/10" />
            </div>
          </div>
        </div>
      </section>

      {error && <ErrorBanner message={error} onRetry={loadDashboard} />}

      {loading ? (
        <LoadingSpinner label="Memuat ringkasan pesanan Anda..." />
      ) : (
        data && (
          <>
            {/* Ready for pickup notification */}
            {data.ready_for_pickup?.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-cyan-200 bg-sky p-5 shadow-card">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-aqua-deep shadow-card">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-base font-display font-semibold text-navy">Cucian Siap Diambil</h2>
                    <p className="text-xs font-bold text-aqua-deep mt-0.5">
                      Kode Order: {data.ready_for_pickup[0].kode_order}
                    </p>
                    <p className="text-sm text-deep mt-1">
                      Cucian kamu sudah selesai dan siap diambil. Batas pengambilan tanpa denda:{' '}
                      <strong>{formatTanggal(data.ready_for_pickup[0].batas_pengambilan)}</strong>.
                    </p>
                  </div>
                </div>
                <Link
                  to={`/app/pesanan/${data.ready_for_pickup[0].id_order}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-bold text-white hover:bg-aqua-deep transition shrink-0"
                >
                  <FileText className="h-4 w-4" />
                  Lihat Nota
                </Link>
              </div>
            )}

            {/* Perjalanan Cucianmu */}
            <section aria-label="Perjalanan cucian">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-navy">Perjalanan Cucianmu</h2>
                  <p className="text-xs text-muted">Dari diterima sampai kamu ambil, semua tahap di satu tempat.</p>
                </div>
                <span className="rounded-full bg-sky px-3 py-1 text-xs font-semibold text-deep">
                  Total {STATUS_ORDER.reduce((sum, k) => sum + (data.status_counts[k] || 0), 0)} pesanan
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
                {STATUS_ORDER.map((key, idx) => {
                  const theme = STATUS_THEME[key];
                  const Icon = theme.icon;
                  const count = data.status_counts[key] || 0;
                  const highlight = (key === 'Diproses' || key === 'Selesai') && count > 0;
                  return (
                    <div
                      key={key}
                      className={`relative rounded-3xl border bg-white/90 p-5 text-center shadow-card transition-all duration-200 hover:-translate-y-1 ${
                        highlight ? 'border-aqua/60 ring-4 ring-aqua/10' : 'border-line/70'
                      }`}
                    >
                      <span
                        className={`relative mx-auto flex h-14 w-14 items-center justify-center rounded-full shadow-[0_10px_22px_-12px_rgba(18,56,75,0.55)] ${theme.iconClass}`}
                      >
                        <Icon className="h-6 w-6" />
                        {highlight && (
                          <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aqua/70" />
                            <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-aqua" />
                          </span>
                        )}
                      </span>
                      <div className="mt-3 text-xs font-semibold text-muted">{key}</div>
                      <div className="font-display text-4xl font-semibold leading-tight text-navy">
                        {count}
                      </div>
                      <span className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-soft px-2 py-1 text-[11px] font-semibold text-deep">
                        <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
                        {theme.hint}
                      </span>
                      {idx < STATUS_ORDER.length - 1 && (
                        <span className="absolute -right-[19px] top-[34px] z-10 hidden h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-aqua-deep shadow-sm lg:flex">
                          <ChevronRight className="h-4 w-4" />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Active Orders & Recent Orders */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-display font-semibold text-navy">Pesanan Aktif</h2>
                    <p className="text-xs text-muted">Daftar pesanan kamu yang sedang berjalan.</p>
                  </div>
                  <Link
                    to="/app/pesanan"
                    className="text-xs font-bold text-aqua-deep hover:underline"
                  >
                    Lihat Semua Pesanan →
                  </Link>
                </div>

                {data.active_orders.length === 0 ? (
                  <EmptyState
                    title="Belum ada pesanan aktif"
                    description="Buat order laundry pertamamu sekarang dengan tarif transparan."
                    action={
                      <Link
                        to="/app/order/baru"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white"
                      >
                        <Plus className="h-4 w-4" /> Buat Order Baru
                      </Link>
                    }
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-navy text-left text-white">
                          <th className="rounded-l-lg px-3 py-2.5 font-semibold">Kode Order</th>
                          <th className="px-3 py-2.5 font-semibold">Layanan</th>
                          <th className="px-3 py-2.5 font-semibold">Status</th>
                          <th className="px-3 py-2.5 font-semibold">Total</th>
                          <th className="rounded-r-lg px-3 py-2.5 font-semibold text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line/70">
                        {data.active_orders.map((order) => (
                          <tr key={order.id_order} className="hover:bg-sky/50">
                            <td className="px-3 py-3 font-bold text-navy">
                              {order.kode_order}
                            </td>
                            <td className="px-3 py-3 text-deep">
                              {order.detail_orders?.[0]?.layanan?.nama_layanan}
                              {order.detail_orders?.length > 1
                                ? ` (+${order.detail_orders.length - 1} lainnya)`
                                : ''}
                            </td>
                            <td className="px-3 py-3">
                              <StatusBadge status={order.status} />
                            </td>
                            <td className="px-3 py-3 font-bold text-navy">
                              {formatRupiah(order.total_tagihan)}
                            </td>
                            <td className="px-3 py-3 text-right">
                              <Link
                                to={`/app/pesanan/${order.id_order}`}
                                className="rounded-lg border border-line px-3 py-1 text-xs font-bold text-navy hover:bg-sky"
                              >
                                Detail
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 3 Recent Orders */}
              <div className="lg:col-span-4 rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
                <div>
                  <h2 className="text-base font-display font-semibold text-navy">3 Pesanan Terbaru</h2>
                  <p className="text-xs text-muted">Ringkasan 3 pesanan terakhir kamu.</p>
                </div>
                {data.recent_orders.length === 0 ? (
                  <p className="text-sm text-muted py-6 text-center">Belum ada pesanan.</p>
                ) : (
                  <div className="space-y-3">
                    {data.recent_orders.map((order) => (
                      <Link
                        key={order.id_order}
                        to={`/app/pesanan/${order.id_order}`}
                        className="flex items-center justify-between rounded-xl border border-line/60 bg-soft p-3 hover:border-aqua-deep transition"
                      >
                        <div>
                          <div className="text-xs font-bold text-navy">
                            {order.kode_order}
                          </div>
                          <div className="text-[11px] text-muted mt-0.5">
                            {formatTanggal(order.tgl_masuk)}
                          </div>
                        </div>
                        <StatusBadge status={order.status} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Payment Summary Footer Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-8 rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky text-aqua-deep">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-navy">Ringkasan Pembayaran</div>
                    <div className="text-xs text-muted">Total transaksi bulan ini.</div>
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-muted">Pesanan Bulan Ini</div>
                  <div className="text-lg font-display font-semibold text-navy">
                    {data.payment_summary.total_pesanan_bulan_ini}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-muted">Total Dibayar</div>
                  <div className="text-lg font-display font-semibold text-aqua-deep">
                    {formatRupiah(data.payment_summary.total_dibayar_bulan_ini)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted mb-1">Status Tagihan</div>
                  {data.payment_summary.total_sisa_tagihan === 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Lunas
                    </span>
                  ) : (
                    <PaymentBadge status={`Sisa ${formatRupiah(data.payment_summary.total_sisa_tagihan)}`} />
                  )}
                </div>
              </div>

              <Link
                to="/app/order/baru"
                className="lg:col-span-4 flex items-center justify-center gap-2 rounded-2xl bg-sun p-5 text-base font-bold text-navy shadow-card hover:bg-sun-deep transition"
              >
                <Plus className="h-5 w-5" />
                Buat Order Baru
              </Link>
            </div>
          </>
        )
      )}
    </div>
  );
}
