import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Printer } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { formatRupiah, formatTanggalWaktu } from '../../utils/format';
import { StatusBadge, PaymentBadge } from '../../components/StatusBadge';
import { ErrorBanner, LoadingSpinner } from '../../components/StateViews';
import { BuihLogo } from '../../components/BuihLogo';

export function OrderReceiptPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await apiFetch(`/orders/${id}`);
        setOrder(res.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <LoadingSpinner label="Menyiapkan nota..." />;
  if (error) return <ErrorBanner message={error} />;
  if (!order) return null;

  const batal = order.status === 'Dibatalkan';
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between no-print">
        <Link
          to={`/app/pesanan/${order.id_order}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-navy hover:text-aqua-deep"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Detail Pesanan
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-aqua-deep cursor-pointer"
        >
          <Printer className="h-4 w-4" /> Cetak Nota
        </button>
      </div>

      <div className="rounded-3xl border border-line/70 bg-white/90 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <BuihLogo subtitle="Laundry & Dry Cleaning" />
            <p className="mt-2 text-xs text-muted">
              Jl. Raya Kaliraya No. 12, Kec. Beji, Kota Depok · +62 812-3456-7890
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold uppercase tracking-wider text-muted">
              Nota Resmi Transaksi
            </div>
            <div className="text-lg font-display font-semibold text-navy">{order.kode_order}</div>
            <div className="mt-1">
              <StatusBadge status={order.status} order={order} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
          <div>
            <div className="text-muted">Pelanggan</div>
            <div className="font-bold text-navy">{order.pelanggan?.nama}</div>
            <div className="text-deep">{order.pelanggan?.no_hp}</div>
          </div>
          <div className="text-right">
            <div className="text-muted">Tanggal Masuk</div>
            <div className="font-semibold text-navy">
              {formatTanggalWaktu(order.tgl_masuk)}
            </div>
            {order.tgl_diambil && (
              <div className="text-muted text-xs mt-0.5">
                Diambil: {formatTanggalWaktu(order.tgl_diambil)}
              </div>
            )}
          </div>
        </div>

        <table className="w-full text-sm border-y border-line">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase text-muted">
              <th className="py-2.5">Layanan</th>
              <th className="py-2.5">Jumlah</th>
              <th className="py-2.5">Harga</th>
              <th className="py-2.5 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {order.detail_orders.map((d) => (
              <tr key={d.id_detail}>
                <td className="py-2.5 font-semibold text-navy">
                  {d.layanan?.nama_layanan} ({d.layanan?.paket})
                </td>
                <td className="py-2.5 text-deep">
                  {d.berat_aktual ?? d.jumlah} {d.layanan?.satuan}
                  {d.layanan?.tipe_layanan === 'Kiloan' && d.berat_aktual == null && ' (estimasi)'}
                </td>
                <td className="py-2.5 text-deep">{formatRupiah(d.harga_satuan_saat_order)}</td>
                <td className="py-2.5 text-right font-bold text-navy">
                  {formatRupiah(d.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <section className="space-y-2 text-sm">
          <h2 className="font-bold text-navy">Riwayat Pembayaran</h2>
          {order.pembayarans?.length ? order.pembayarans.map((p) => (
            <div key={p.id_pembayaran} className="flex flex-wrap justify-between gap-2">
              <span>{formatTanggalWaktu(p.tgl_bayar)} - {p.metode}</span>
              <strong>{formatRupiah(p.jumlah_bayar)}</strong>
            </div>
          )) : <p>Belum ada pembayaran.</p>}
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
          <div className="sm:col-span-4 flex flex-col items-center rounded-xl bg-soft p-4">
            {batal ? (
              <p>Order dibatalkan. Tidak ada tagihan.</p>
            ) : (
              <>
                <QRCodeSVG value={order.kode_order} size={88} />
                <span className="mt-2 text-xs font-bold text-navy">
                  Kode: {order.kode_pengambilan}
                </span>
              </>
            )}
          </div>

          <div className="sm:col-span-8 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal Layanan</span>
              <span className="font-semibold">{formatRupiah(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">
                Denda Keterlambatan ({order.hari_terlambat} hari)
              </span>
              <span className="font-semibold">{formatRupiah(order.denda)}</span>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-navy">
              <span>{batal ? 'Nilai sebelum pembatalan' : 'Total Tagihan'}</span>
              <span>{formatRupiah(order.total_tagihan)}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-bold">
              <span>Total Pembayaran</span>
              <span>{formatRupiah(order.total_dibayar)}</span>
            </div>
            <div className="flex justify-between font-bold text-aqua-deep">
              <span>Sisa Pembayaran</span>
              <span>{formatRupiah(batal ? 0 : order.sisa_pembayaran)}</span>
            </div>
            <div className="flex justify-between items-center pt-1">
              <span className="text-muted">Status Pembayaran</span>
              <PaymentBadge status={order.status_pembayaran} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
