import { useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatRupiah } from '../utils/format';

// Pemilik: Anggota 1. Halaman detail hanya memasang komponen dan menerima hasilnya.
export function PaymentSection({ order, busy, onBusyChange, onStart, onSuccess, onError }) {
  // Payment form
  const [payMetode, setPayMetode] = useState('Tunai');
  const [payJumlah, setPayJumlah] = useState('');
  const [payCatatan, setPayCatatan] = useState('');

  useEffect(() => {
    setPayJumlah(order.sisa_pembayaran > 0 ? String(order.sisa_pembayaran) : '');
  }, [order]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    onStart();
    onBusyChange(true);
    try {
      const res = await apiFetch(`/orders/${order.id_order}/pembayaran`, {
        method: 'POST',
        body: JSON.stringify({
          metode: payMetode,
          jumlah_bayar: Number(payJumlah),
          catatan: payCatatan,
        }),
      });
      setPayCatatan('');
      onSuccess(res.data, res.message);
    } catch (err) {
      onError(err.message);
    } finally {
      onBusyChange(false);
    }
  };

  if (order.status === 'Dibatalkan' || order.sisa_pembayaran <= 0) return null;

  return (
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
  );
}
