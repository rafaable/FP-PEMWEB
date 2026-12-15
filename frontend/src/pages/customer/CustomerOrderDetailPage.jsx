import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  MapPin,
  MessageSquare,
  Phone,
  Printer,
  ShoppingBag,
  Truck,
  User,
} from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { formatRupiah, formatTanggal, formatTanggalWaktu } from '../../utils/format';
import { isAntarJemput, labelStatus } from '../../utils/statusLabel';
import { StatusBadge, PaymentBadge } from '../../components/StatusBadge';
import { ErrorBanner, LoadingSpinner } from '../../components/StateViews';

export function CustomerOrderDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const createdSuccess = location.state?.createdSuccess || '';

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [attempt, setAttempt] = useState(0);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setOrder(null);
    setError('');
    setNotFound(false);
    apiFetch(`/orders/${id}`).then((res) => {
      if (active) setOrder(res.data);
    }).catch((err) => {
      if (!active) return;
      if ([403, 404].includes(err.status)) setNotFound(true);
      else setError(err.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [id, attempt]);

  if (loading) return <LoadingSpinner label="Memuat detail pesanan..." />;
  if (error) return <ErrorBanner message={error} onRetry={() => setAttempt((n) => n + 1)} />;
  if (notFound || !order) return (
    <div className="rounded-2xl border border-line bg-white p-6 text-navy">
      <h1 className="text-lg font-bold">Pesanan tidak ditemukan</h1>
      <p className="my-2 text-sm text-muted">Pesanan tidak tersedia atau bukan milik akun kamu.</p>
      <Link to="/app/pesanan" className="font-semibold underline">Kembali ke Pesanan Saya</Link>
    </div>
  );

  const steps = ['Diterima', 'Diproses', 'Selesai', 'Diambil'];
  const cancelled = order.status === 'Dibatalkan';
  const currentStep = cancelled ? 0 : steps.indexOf(order.status);
  const cancellation = [...(order.log_statuses || [])].reverse().find((log) => log.status_baru === 'Dibatalkan');

  return (
    <div className="space-y-5">
      {/* Header Breadcrumb */}
      <div className="rounded-2xl bg-gradient-to-r from-navy-deep via-navy to-deep px-6 py-5 text-white shadow-sm no-print">
        <div className="text-xs text-cyan-200 space-x-1.5">
          <Link to="/app" className="hover:underline">
            Beranda
          </Link>
          <span>›</span>
          <Link to="/app/pesanan" className="hover:underline">
            Pesanan Saya
          </Link>
          <span>›</span>
          <span className="text-white font-semibold">Detail Pesanan</span>
        </div>
        <h1 className="mt-1 text-2xl font-display font-semibold">Detail Pesanan</h1>
      </div>

      {createdSuccess && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          {createdSuccess}
        </div>
      )}

      {/* Late Fee Alert if applicable */}
      {order.denda > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
          <div>
            <strong>Denda Keterlambatan Pengambilan ({order.hari_terlambat} hari):</strong> Cucian
            melewati batas pengambilan ({formatTanggalWaktu(order.batas_pengambilan)}).
            Denda berjalan sebesar <strong>{formatRupiah(order.denda)}</strong>.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Status Top Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-200 bg-sky p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-aqua-deep shadow-card">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-lg font-display font-semibold text-navy">
                    Pesanan {order.kode_order}
                  </h2>
                  <StatusBadge status={order.status} order={order} />
                </div>
                <p className="text-sm text-deep mt-0.5">
                  {order.status === 'Selesai'
                    ? (isAntarJemput(order)
                        ? 'Cucian kamu sudah selesai dan akan diantar kurir ke alamatmu.'
                        : 'Cucian kamu sudah selesai dan siap diambil di outlet.')
                    : order.status === 'Diproses'
                    ? 'Cucian sedang dalam proses pengerjaan oleh tim BUIH.'
                    : order.status === 'Diterima'
                    ? 'Order telah diterima dan menunggu proses penimbangan/pencucian.'
                    : order.status === 'Diambil'
                    ? (isAntarJemput(order)
                        ? 'Cucian telah selesai dan diantar ke alamatmu.'
                        : 'Cucian telah selesai dan diambil pelanggan.')
                    : 'Order ini telah dibatalkan.'}
                </p>
              </div>
            </div>
          </div>

          <section className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
            <h3 className="font-display font-semibold text-navy">Progres Pesanan</h3>
            <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {steps.map((step, index) => (
                <li key={step} aria-current={!cancelled && index === currentStep ? 'step' : undefined}
                  className={`rounded-xl border p-3 text-center text-xs font-semibold ${index <= currentStep ? 'border-cyan-200 bg-sky text-navy' : 'border-line text-muted'}`}>
                  <span className="block mb-1">{index <= currentStep ? '✓' : index + 1}</span>{labelStatus(step, order)}
                </li>
              ))}
            </ol>
            {cancelled && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">Dibatalkan: {cancellation?.keterangan || 'Tidak ada keterangan pembatalan.'}</p>}
          </section>

          {/* Informasi Pesanan */}
          <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
            <h3 className="text-base font-display font-semibold text-navy">Informasi Pesanan</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <Calendar className="h-4 w-4 text-aqua-deep mt-0.5" />
                  <div>
                    <div className="text-xs text-muted">Tanggal Masuk</div>
                    <div className="font-semibold text-navy">
                      {formatTanggalWaktu(order.tgl_masuk)}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Calendar className="h-4 w-4 text-aqua-deep mt-0.5" />
                  <div>
                    <div className="text-xs text-muted">Estimasi Selesai</div>
                    <div className="font-semibold text-navy">
                      {formatTanggalWaktu(order.estimasi_selesai)}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Truck className="h-4 w-4 text-aqua-deep mt-0.5" />
                  <div>
                    <div className="text-xs text-muted">Metode Pengantaran</div>
                    <span className="mt-0.5 inline-block rounded-lg border border-cyan-200 bg-sky px-2.5 py-0.5 text-xs font-bold text-navy">
                      {order.metode_pengantaran}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-aqua-deep mt-0.5" />
                  <div>
                    <div className="text-xs text-muted">Outlet / Alamat</div>
                    <div className="font-semibold text-navy">
                      {order.alamat_jemput || 'BUIH Raya Kaliraya — Jl. Raya Kaliraya No. 12, Depok'}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <User className="h-4 w-4 text-aqua-deep mt-0.5" />
                  <div>
                    <div className="text-xs text-muted">Nama Pelanggan</div>
                    <div className="font-semibold text-navy">{order.pelanggan?.nama}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 text-aqua-deep mt-0.5" />
                  <div>
                    <div className="text-xs text-muted">Nomor WhatsApp</div>
                    <div className="font-semibold text-navy">{order.pelanggan?.no_hp}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MessageSquare className="h-4 w-4 text-aqua-deep mt-0.5" />
                  <div>
                    <div className="text-xs text-muted">Catatan</div>
                    <div className="font-semibold text-deep">
                      {order.catatan || 'Tidak ada catatan'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Rincian Layanan */}
          <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-3">
            <h3 className="text-base font-display font-semibold text-navy">Rincian Layanan</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-navy text-left text-white">
                    <th className="rounded-l-lg px-3 py-2.5 font-semibold">Layanan</th>
                    <th className="px-3 py-2.5 font-semibold">Jumlah</th>
                    <th className="px-3 py-2.5 font-semibold">Berat Aktual</th>
                    <th className="px-3 py-2.5 font-semibold">Harga</th>
                    <th className="rounded-r-lg px-3 py-2.5 font-semibold text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {order.detail_orders.map((d) => (
                    <tr key={d.id_detail}>
                      <td className="px-3 py-3 font-bold text-navy">
                        {d.layanan?.nama_layanan}{' '}
                        <span className="text-xs font-semibold text-aqua-deep">
                          ({d.layanan?.paket})
                        </span>
                      </td>
                      <td className="px-3 py-3 text-deep">
                        {d.jumlah} {d.layanan?.satuan}
                      </td>
                      <td className="px-3 py-3 text-deep">
                        {d.layanan?.tipe_layanan === 'Kiloan'
                          ? d.berat_aktual !== null
                            ? `${d.berat_aktual} kg`
                            : 'Menunggu penimbangan'
                          : '—'}
                      </td>
                      <td className="px-3 py-3 text-deep">
                        {formatRupiah(d.harga_satuan_saat_order)} / {d.layanan?.satuan}
                      </td>
                      <td className="px-3 py-3 text-right font-bold text-navy">
                        {formatRupiah(d.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Riwayat Status & Ringkasan Pembayaran */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
              <h3 className="text-base font-display font-semibold text-navy">Riwayat Status Pesanan</h3>
              <div className="space-y-3">
                {order.log_statuses.map((log, idx) => {
                  const isLast = idx === order.log_statuses.length - 1;
                  return (
                    <div
                      key={log.id_log}
                      className={`flex items-start gap-3 rounded-xl p-2.5 ${
                        isLast ? 'bg-emerald-50 border border-emerald-200' : ''
                      }`}
                    >
                      <CheckCircle2
                        className={`h-5 w-5 shrink-0 mt-0.5 ${
                          isLast ? 'text-emerald-600' : 'text-aqua-deep'
                        }`}
                      />
                      <div className="text-xs">
                        <div className="font-bold text-navy">{log.status_baru}</div>
                        <div className="text-muted">{formatTanggalWaktu(log.waktu_ubah)} · {log.karyawan?.nama || 'Pelanggan'}</div>
                        {log.keterangan && (
                          <div className="text-deep mt-0.5">{log.keterangan}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-3">
              <h3 className="text-base font-display font-semibold text-navy">Ringkasan Pembayaran</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal Layanan</span>
                  <span className="font-semibold text-navy">
                    {formatRupiah(order.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">
                    Denda Keterlambatan ({order.hari_terlambat} hari)
                  </span>
                  <span className={`font-semibold ${order.denda > 0 ? 'text-rose-600' : 'text-navy'}`}>
                    {formatRupiah(order.denda)}
                  </span>
                </div>
                <div className="flex justify-between rounded-xl bg-sky px-3 py-2 font-bold text-navy">
                  <span>Total Tagihan</span>
                  <span>{formatRupiah(order.total_tagihan)}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-muted">Sudah Dibayar</span>
                  <span className="font-bold text-emerald-700">
                    {formatRupiah(order.total_dibayar)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Sisa Pembayaran</span>
                  <span className="font-bold text-aqua-deep">
                    {formatRupiah(order.sisa_pembayaran)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-line/60">
                  <span className="text-muted">Status Pembayaran</span>
                  <PaymentBadge status={order.status_pembayaran} />
                </div>

                {order.pembayarans.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <div className="text-xs font-bold text-muted">Catatan Pembayaran:</div>
                    {order.pembayarans.map((p) => (
                      <div
                        key={p.id_pembayaran}
                        className="flex items-center justify-between rounded-lg bg-soft px-2.5 py-1.5 text-xs"
                      >
                        <span className="inline-flex items-center gap-1.5 font-semibold text-deep">
                          <CreditCard className="h-3.5 w-3.5 text-aqua-deep" />
                          {p.metode} ({formatTanggal(p.tgl_bayar)})
                        </span>
                        <span className="font-bold text-navy">
                          {formatRupiah(p.jumlah_bayar)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Nota Pengambilan */}
        <div className="lg:col-span-4 rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-base font-bold text-navy">
            <FileText className="h-5 w-5 text-aqua-deep" />
            Nota Pengambilan
          </div>
          <p className="text-xs text-muted">
            Tunjukkan nota atau kode QR ini saat pengambilan cucian di outlet.
          </p>

          <div className="rounded-2xl border-2 border-cyan-200 bg-soft p-4 space-y-4 text-center">
            <div>
              <div className="text-xl font-display font-semibold text-navy">BUIH</div>
              <div className="text-[11px] font-semibold text-muted">
                Laundry & Dry Cleaning
              </div>
              <div className="mt-1 text-xs font-bold text-aqua-deep">
                Nota Order / Nota Pengambilan
              </div>
            </div>

            <div className="space-y-1.5 border-y border-dashed border-line py-3 text-xs text-left">
              <div className="flex justify-between">
                <span className="text-muted">Kode Order</span>
                <span className="font-bold text-navy">{order.kode_order}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Nama Pelanggan</span>
                <span className="font-bold text-navy">{order.pelanggan?.nama}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Tanggal Order</span>
                <span className="font-semibold text-navy">{formatTanggal(order.tgl_masuk)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted">Status</span>
                <StatusBadge status={order.status} order={order} />
              </div>
            </div>

            <div className="grid grid-cols-2 items-center gap-3">
              <div className="rounded-xl bg-sky p-3 text-left">
                <div className="text-[11px] font-semibold text-muted">Total Tagihan</div>
                <div className="mt-1 text-lg font-display font-semibold text-navy">
                  {formatRupiah(order.total_tagihan)}
                </div>
              </div>
              <div className="flex flex-col items-center">
                <div className="rounded-xl bg-white p-2 border border-line">
                  <QRCodeSVG value={order.kode_order} size={72} />
                </div>
                <span className="mt-1.5 rounded-full bg-cyan-100 px-2.5 py-0.5 text-[11px] font-bold text-navy">
                  {order.kode_pengambilan}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 no-print">
            <Link
              to={`/app/riwayat/${order.id_order}/nota`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy py-2.5 text-xs font-bold text-white hover:bg-aqua-deep transition"
            >
              <FileText className="h-4 w-4" />
              Buka Nota
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-white py-2.5 text-xs font-bold text-navy hover:bg-sky/50 transition cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Cetak
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
