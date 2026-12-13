import { useState } from 'react';                          
import { Link, useSearchParams } from 'react-router-dom';
import { Info, Search, Sparkles } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';         
import { formatRupiah } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/StateViews';
import { BubbleDecor } from '../../components/BubbleDecor';

const PUBLIC_SERVICES_BUBBLES = [
  { size: 37, top: '10%', right: '6%', opacity: 0.35, tone: 'white', duration: 13, drift: -10 },
  { size: 13, top: '32%', right: '24%', opacity: 0.5, tone: 'aqua', delay: 0.9, duration: 9 },
  { size: 46, bottom: '-18%', left: '2%', opacity: 0.22, tone: 'blue', duration: 16, drift: 12 },
  { size: 10, top: '18%', left: '38%', opacity: 0.45, tone: 'white', delay: 1.5, duration: 8 },
];

export function PublicServicesPage({ isCustomerPortal = false }) {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialTipe = searchParams.get('tipe') || 'Kiloan';

  const [tipe, setTipe] = useState(['Kiloan', 'Satuan'].includes(initialTipe) ? initialTipe : 'Kiloan');
  const [paket, setPaket] = useState('Reguler');
  const [search, setSearch] = useState('');
  const params = new URLSearchParams({ tipe_layanan: tipe, paket });
  if (search.trim()) params.set('search', search.trim());
  const { data, loading, error, reload } = useFetch(`/layanan?${params.toString()}`);
  const services = data?.data || [];

  const pageHeader = (
    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
      <div>
        <h1 className="font-display text-[28px] font-semibold leading-tight text-navy sm:text-4xl lg:text-[42px]">
          Daftar Layanan &amp; <span className={isCustomerPortal ? '' : 'aqua-underline text-aqua'}>Tarif</span>
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted sm:text-base">
          Pilih tipe layanan Kiloan atau Satuan dengan pilihan paket Reguler maupun Express.
        </p>
      </div>
      {user?.role === 'PELANGGAN' ? (
        <Link
          to="/app/order/baru"
          className="inline-flex items-center gap-2 self-start rounded-full bg-sun px-5 py-3 text-sm font-semibold text-navy transition-all duration-200 hover:bg-sun-deep active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2"
        >
          <Sparkles className="h-4 w-4" />
          Buat Order Sekarang
        </Link>
      ) : !user ? (
        <Link
          to="/login"
          state={{ from: '/app/order/baru', notice: 'Kamu harus login terlebih dahulu^^' }}
          className="inline-flex items-center gap-2 self-start rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy-deep active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua focus-visible:ring-offset-2"
        >
          Login untuk Pesan
        </Link>
      ) : null}
    </div>
  );

  const pageBody = (
    <>
      {/* Info Rule Banner */}
      <div
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm leading-6 text-deep ${
          isCustomerPortal
            ? 'border-aqua/30 bg-sky'
            : 'border-white/80 bg-white/60 backdrop-blur-sm'
        }`}
      >
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-aqua-deep" />
        <div>
          <strong className="text-navy">Ketentuan Order Kiloan:</strong> Minimal pencucian{' '}
          <strong className="text-navy">1 kg</strong> dan total berat seluruh layanan kiloan dalam
          satu order maksimal <strong className="text-navy">50 kg</strong>. Layanan satuan dihitung
          per item tanpa batas berat.
        </div>
      </div>

      {/* Controls */}
      <div
        className={`flex flex-col justify-between gap-4 rounded-[24px] border p-4 sm:flex-row sm:items-center ${
          isCustomerPortal
            ? 'border-line bg-white shadow-[0_18px_50px_-46px_rgba(18,56,75,0.6)]'
            : 'border-white/80 bg-white/65 shadow-[0_20px_55px_-48px_rgba(18,56,75,0.7)] backdrop-blur-sm'
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Tab Tipe */}
          <div className="inline-flex rounded-full bg-sky p-1">
            {['Kiloan', 'Satuan'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTipe(t)}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-200 ${
                  tipe === t ? 'bg-navy text-white shadow-sm' : 'text-muted hover:text-navy'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Toggle Reguler / Express */}
          <div className="inline-flex rounded-full border border-line bg-white p-1">
            {['Reguler', 'Express'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPaket(p)}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-200 ${
                  paket === p ? 'bg-aqua text-white shadow-sm' : 'text-muted hover:text-navy'
                }`}
              >
                {p === 'Express' ? '⚡ Express' : 'Reguler'}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama layanan..."
            className="w-full rounded-full border border-line bg-sky/50 py-2.5 pl-9 pr-4 text-sm text-navy placeholder:text-muted focus:border-aqua focus:bg-white focus:outline-none focus:ring-2 focus:ring-aqua/30"
          />
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={reload} />}

      {loading ? (
        <LoadingSpinner label="Memuat daftar layanan..." />
      ) : services.length === 0 ? (
        <EmptyState
          title="Layanan tidak ditemukan"
          description="Coba ubah kata kunci pencarian atau filter tipe/paket layanan."
        />
      ) : (
        <>
          {!isCustomerPortal && (
            <div className="space-y-3 md:hidden">
              {services.map((s) => (
                <div
                  key={s.id_layanan}
                  className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-[0_18px_45px_-46px_rgba(18,56,75,0.7)] backdrop-blur-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="font-semibold leading-snug text-navy">{s.nama_layanan}</h3>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-sky px-2.5 py-0.5 text-[11px] font-semibold text-deep">
                          {s.tipe_layanan}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            s.paket === 'Express' ? 'bg-sun/25 text-navy' : 'bg-aqua/15 text-deep'
                          }`}
                        >
                          {s.paket}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-bold leading-tight text-navy">
                        {formatRupiah(s.harga_satuan)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">/ {s.satuan}</p>
                    </div>
                  </div>
                  <p className="mt-3 border-t border-line/70 pt-2.5 text-xs text-muted">
                    Estimasi {s.estimasi_teks}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div
            className={`overflow-hidden rounded-[24px] border ${
              isCustomerPortal
                ? 'border-line bg-white shadow-[0_18px_50px_-46px_rgba(18,56,75,0.6)]'
                : 'hidden border-white/80 bg-white/65 shadow-[0_20px_55px_-48px_rgba(18,56,75,0.7)] backdrop-blur-sm md:block'
            }`}
          >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-sky text-left text-xs uppercase tracking-wide text-deep">
                  <th className="px-5 py-3.5 font-semibold">Nama Layanan</th>
                  <th className="px-5 py-3.5 font-semibold">Tipe</th>
                  <th className="px-5 py-3.5 font-semibold">Paket</th>
                  <th className="px-5 py-3.5 font-semibold">Harga</th>
                  <th className="px-5 py-3.5 font-semibold">Estimasi Pengerjaan</th>
                  {isCustomerPortal && (
                    <th className="px-5 py-3.5 text-right font-semibold">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {services.map((s) => (
                  <tr
                    key={s.id_layanan}
                    className="border-b border-line/60 transition-colors last:border-0 hover:bg-sky/40"
                  >
                    <td className="px-5 py-3.5 font-semibold text-navy">{s.nama_layanan}</td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-full bg-sky px-2.5 py-1 text-xs font-semibold text-deep">
                        {s.tipe_layanan}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          s.paket === 'Express'
                            ? 'bg-sun/25 text-navy'
                            : 'bg-aqua/15 text-deep'
                        }`}
                      >
                        {s.paket}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-deep">
                      {formatRupiah(s.harga_satuan)} / {s.satuan}
                    </td>
                    <td className="px-5 py-3.5 text-muted">{s.estimasi_teks}</td>
                    {isCustomerPortal && (
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/app/order/baru?layanan=${s.id_layanan}`}
                          className="inline-flex items-center rounded-full bg-navy px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-aqua-deep"
                        >
                          Pesan
                        </Link>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </>
      )}
    </>
  );

  if (isCustomerPortal) {
    return (
      <div className="space-y-6">
        {pageHeader}
        {pageBody}
      </div>
    );
  }

  return (
    <div className="public-canvas relative overflow-hidden">
      <section className="relative overflow-hidden">
        <BubbleDecor items={PUBLIC_SERVICES_BUBBLES} />
        <div className="buih-container relative z-10 pb-10 pt-12 sm:pb-12 sm:pt-16">
          {pageHeader}
        </div>
      </section>
      <div className="buih-container relative z-10 space-y-6 pb-16 sm:pb-20">{pageBody}</div>
    </div>
  );
}
