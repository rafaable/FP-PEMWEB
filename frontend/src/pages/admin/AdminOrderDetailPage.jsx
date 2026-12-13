import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MessageCircle,
  Play,
  Scale,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { formatRupiah, formatTanggalWaktu, formatWhatsAppUrl } from '../../utils/format';
import { StatusBadge, PaymentBadge } from '../../components/StatusBadge';
import { ErrorBanner, LoadingSpinner } from '../../components/StateViews';

export function AdminOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  // Actual weight edits map: { [id_detail]: string }
  const [weights, setWeights] = useState({});
  const [catatan, setCatatan] = useState('');

  // Payment form
  const [payMetode, setPayMetode] = useState('Tunai');
  const [payJumlah, setPayJumlah] = useState('');
  const [payCatatan, setPayCatatan] = useState('');

  const loadOrder = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await apiFetch(`/orders/${id}`);
      const ord = res.data;
      setOrder(ord);
      const wMap = {};
      for (const d of ord.detail_orders) {
        if (d.layanan?.tipe_layanan === 'Kiloan') {
          wMap[d.id_detail] = String(d.berat_aktual ?? d.jumlah);
        }
      }
      setWeights(wMap);
      setCatatan(ord.catatan || '');
      if (ord.sisa_pembayaran > 0) {
        setPayJumlah(String(ord.sisa_pembayaran));
      } else {
        setPayJumlah('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const handleSaveWeights = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionMsg('');
    setBusy(true);
    try {
      const details = Object.entries(weights).map(([id_detail, val]) => ({
        id_detail: Number(id_detail),
        berat_aktual: Number(val),
      }));
      const res = await apiFetch(`/orders/${order.id_order}`, {
        method: 'PUT',
        body: JSON.stringify({ details, catatan }),
      });
      setOrder(res.data);
      setActionMsg(res.message);
      if (res.data.sisa_pembayaran > 0) {
        setPayJumlah(String(res.data.sisa_pembayaran));
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStatusTransition = async (endpoint, body = {}) => {
    setActionError('');
    setActionMsg('');
    setBusy(true);
    try {
      const res = await apiFetch(`/orders/${order.id_order}/${endpoint}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      setOrder(res.data);
      setActionMsg(res.message);
      if (res.data.sisa_pembayaran > 0) {
        setPayJumlah(String(res.data.sisa_pembayaran));
      } else {
        setPayJumlah('');
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionMsg('');
    setBusy(true);
    try {
      const res = await apiFetch(`/orders/${order.id_order}/pembayaran`, {
        method: 'POST',
        body: JSON.stringify({
          metode: payMetode,
          jumlah_bayar: Number(payJumlah),
          catatan: payCatatan,
        }),
      });
      setOrder(res.data);
      setPayCatatan('');
      setPayJumlah(res.data.sisa_pembayaran > 0 ? String(res.data.sisa_pembayaran) : '');
      setActionMsg(res.message);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingSpinner label="Memuat detail order..." />;
  if (error) return <ErrorBanner message={error} onRetry={loadOrder} />;
  if (!order) return null;

  const hasKiloan = order.detail_orders.some((d) => d.layanan?.tipe_layanan === 'Kiloan');
  const canEditDetails = ['Diterima', 'Diproses'].includes(order.status);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/order"
            className="rounded-xl border border-line bg-white p-2 text-deep hover:text-navy"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-2xl font-display font-semibold text-navy">{order.kode_order}</h2>
              <StatusBadge status={order.status} />
              <PaymentBadge status={order.status_pembayaran} />
            </div>
            <p className="text-xs text-muted mt-0.5">
              Masuk: {formatTanggalWaktu(order.tgl_masuk)} · Metode: {order.metode_pengantaran}
            </p>
          </div>
        </div>

        {order.pelanggan?.no_hp && (
          <a
            href={formatWhatsAppUrl(
              order.pelanggan.no_hp,
              `Halo ${order.pelanggan.nama}, informasi order BUIH Laundry ${order.kode_order}: status saat ini ${order.status}. Total tagihan ${formatRupiah(order.total_tagihan)}.`
            )}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 transition"
          >
            <MessageCircle className="h-4 w-4" />
            Hubungi Pelanggan (WA)
          </a>
        )}
      </div>

      {actionMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {actionMsg}
        </div>
      )}
      <ErrorBanner message={actionError} />

      {/* Action Transition Panel */}
      <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-muted">
            Kontrol Alur Status Order
          </div>
          <div className="text-sm font-bold text-navy mt-0.5">
            {order.status === 'Diterima' &&
              'Order baru diterima. Mulai pengerjaan atau batalkan jika diperlukan.'}
            {order.status === 'Diproses' &&
              'Order sedang diproses. Hanya dapat berpindah ke Selesai melalui Tandai Selesai.'}
            {order.status === 'Selesai' &&
              'Cucian selesai dan siap diambil. Catat pengambilan ketika pelanggan datang.'}
            {order.status === 'Diambil' && 'Order telah selesai dan diambil oleh pelanggan.'}
            {order.status === 'Dibatalkan' && 'Order telah dibatalkan (status akhir).'}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {order.status === 'Diterima' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatusTransition('proses')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-aqua-deep px-4 py-2.5 text-sm font-bold text-white hover:bg-navy disabled:opacity-50 cursor-pointer"
              >
                <Play className="h-4 w-4" /> Mulai Proses
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatusTransition('batal')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
              >
                <XCircle className="h-4 w-4" /> Batalkan Order
              </button>
            </>
          )}

          {order.status === 'Diproses' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleStatusTransition('selesai')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" /> Tandai Selesai
            </button>
          )}

          {order.status === 'Selesai' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleStatusTransition('ambil')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-5 py-2.5 text-sm font-bold text-white hover:bg-aqua-deep disabled:opacity-50 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" /> Catat Diambil
            </button>
          )}
        </div>
      </div>

      {/* Denda Alert */}
      {order.denda > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
          <div>
            <strong>Denda Keterlambatan ({order.hari_terlambat} hari):</strong> Cucian selesai
            lebih dari 7 hari lalu. Denda berjalan: <strong>{formatRupiah(order.denda)}</strong>.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Data Pelanggan, Rincian & Penimbangan */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-2">
            <h3 className="text-base font-display font-semibold text-navy">Data Pelanggan</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-1">
              <div>
                <span className="text-xs text-muted">Nama</span>
                <div className="font-bold text-navy">{order.pelanggan?.nama}</div>
              </div>
              <div>
                <span className="text-xs text-muted">No. WhatsApp</span>
                <div className="font-semibold text-navy">{order.pelanggan?.no_hp}</div>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-muted">Alamat / Pengantaran</span>
                <div className="text-deep">
                  {order.alamat_jemput || order.pelanggan?.alamat || 'Antar langsung di outlet'}
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSaveWeights}
            className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="h-4.5 w-4.5 text-aqua-deep" />
                <h3 className="text-base font-display font-semibold text-navy">
                  Rincian Layanan & Penimbangan Aktual
                </h3>
              </div>
              {hasKiloan && (
                <span className="text-xs font-semibold text-muted">Maks 50 kg total</span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-navy text-left text-white">
                    <th className="rounded-l-lg px-3 py-2 font-semibold">Layanan</th>
                    <th className="px-3 py-2 font-semibold">Order Awal</th>
                    <th className="px-3 py-2 font-semibold">Berat Aktual</th>
                    <th className="rounded-r-lg px-3 py-2 text-right font-semibold">Subtotal</th>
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
                        <div className="text-[11px] font-normal text-muted">
                          {formatRupiah(d.harga_satuan_saat_order)} / {d.layanan?.satuan}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-deep">
                        {d.jumlah} {d.layanan?.satuan}
                      </td>
                      <td className="px-3 py-3">
                        {d.layanan?.tipe_layanan === 'Kiloan' && canEditDetails ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.1"
                              min="0.1"
                              max="50"
                              value={weights[d.id_detail] ?? ''}
                              onChange={(e) =>
                                setWeights((prev) => ({ ...prev, [d.id_detail]: e.target.value }))
                              }
                              className="w-20 rounded-lg border border-line px-2 py-1 text-sm font-bold text-navy"
                            />
                            <span className="text-xs text-muted">kg</span>
                          </div>
                        ) : d.layanan?.tipe_layanan === 'Kiloan' ? (
                          <span>{d.berat_aktual ?? d.jumlah} kg</span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-bold text-navy">
                        {formatRupiah(d.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {canEditDetails && (
              <div className="space-y-3 pt-2 border-t border-line/60">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                    Catatan Order
                  </label>
                  <input
                    type="text"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Tambahkan catatan penimbangan / pengerjaan..."
                    className="w-full rounded-xl border border-line bg-soft px-3 py-2 text-sm focus:border-aqua-deep focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-aqua-deep disabled:opacity-50 cursor-pointer"
                >
                  Simpan Penimbangan & Catatan
                </button>
              </div>
            )}
          </form>

          {/* Riwayat Log_Status */}
          <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-3">
            <h3 className="text-base font-display font-semibold text-navy">Riwayat Log Status</h3>
            <div className="space-y-2.5">
              {order.log_statuses.map((log) => (
                <div
                  key={log.id_log}
                  className="flex items-start justify-between gap-3 rounded-xl bg-soft p-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-navy">
                      {log.status_lama === '-' ? 'Order Masuk' : log.status_lama} →{' '}
                      <span className="text-aqua-deep">{log.status_baru}</span>
                    </div>
                    {log.keterangan && <div className="text-deep mt-0.5">{log.keterangan}</div>}
                    <div className="text-muted mt-1">
                      Oleh: {log.karyawan?.nama || 'Pelanggan'}
                    </div>
                  </div>
                  <div className="text-right text-muted shrink-0">
                    {formatTanggalWaktu(log.waktu_ubah)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Pembayaran & Ringkasan Tagihan */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-3">
            <h3 className="text-base font-display font-semibold text-navy">Ringkasan Tagihan</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal Layanan</span>
                <span className="font-semibold">{formatRupiah(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">
                  Denda Keterlambatan ({order.hari_terlambat} hari)
                </span>
                <span className={`font-semibold ${order.denda > 0 ? 'text-rose-600' : ''}`}>
                  {formatRupiah(order.denda)}
                </span>
              </div>
              <div className="flex justify-between rounded-xl bg-sky px-3 py-2 font-bold text-navy">
                <span>Total Tagihan</span>
                <span>{formatRupiah(order.total_tagihan)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Sudah Dibayar</span>
                <span>{formatRupiah(order.total_dibayar)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-aqua-deep border-t border-line/60 pt-2">
                <span>Sisa Pembayaran</span>
                <span>{formatRupiah(order.sisa_pembayaran)}</span>
              </div>
            </div>

            {order.pembayarans.length > 0 && (
              <div className="pt-3 border-t border-line/60 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-muted">
                  Riwayat Pembayaran
                </div>
                {order.pembayarans.map((p) => (
                  <div
                    key={p.id_pembayaran}
                    className="flex items-center justify-between rounded-xl bg-soft px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-navy">{p.metode}</div>
                      <div className="text-muted">{formatTanggalWaktu(p.tgl_bayar)}</div>
                    </div>
                    <div className="font-bold text-emerald-700">
                      {formatRupiah(p.jumlah_bayar)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {order.status !== 'Dibatalkan' && order.sisa_pembayaran > 0 && (
            <form
              onSubmit={handleRecordPayment}
              className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-3.5"
            >
              <div className="flex items-center gap-2 text-base font-bold text-navy">
                <CreditCard className="h-4.5 w-4.5 text-aqua-deep" />
                Catat Pembayaran
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                  Metode Pembayaran
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['Tunai', 'QRIS', 'Transfer'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayMetode(m)}
                      className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                        payMetode === m
                          ? 'border-navy bg-navy text-white'
                          : 'border-line bg-soft text-deep'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  Jumlah Bayar (Rp)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max={order.sisa_pembayaran}
                  value={payJumlah}
                  onChange={(e) => setPayJumlah(e.target.value)}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm font-bold text-navy focus:border-aqua-deep focus:outline-none"
                />
                <div className="mt-1 flex justify-between text-[11px] text-muted">
                  <span>Bisa bayar sebagian (DP) atau lunas</span>
                  <button
                    type="button"
                    onClick={() => setPayJumlah(String(order.sisa_pembayaran))}
                    className="font-bold text-aqua-deep hover:underline cursor-pointer"
                  >
                    Isi Lunas ({formatRupiah(order.sisa_pembayaran)})
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={payCatatan}
                  onChange={(e) => setPayCatatan(e.target.value)}
                  placeholder="Misal: DP awal / Pelunasan"
                  className="w-full rounded-xl border border-line bg-soft px-3 py-2 text-sm focus:border-aqua-deep focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-sun py-2.5 text-sm font-bold text-navy hover:bg-sun-deep disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Menyimpan...' : 'Simpan Pembayaran'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
