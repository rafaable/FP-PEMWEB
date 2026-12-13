import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { formatRupiah } from '../../utils/format';
import { ErrorBanner, LoadingSpinner } from '../../components/StateViews';

export function AdminWalkinOrderPage() {
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [customerMode, setCustomerMode] = useState('existing'); // existing | new
  const [selectedPelangganId, setSelectedPelangganId] = useState('');
  const [newCustomer, setNewCustomer] = useState({ nama: '', no_hp: '', alamat: '', email: '' });

  // Item adder
  const [selectedLayananId, setSelectedLayananId] = useState('');
  const [qtyInput, setQtyInput] = useState('3');
  const [cart, setCart] = useState([]);

  const [metodePengantaran, setMetodePengantaran] = useState('Antar di Tempat');
  const [catatan, setCatatan] = useState('');
  const [payNow, setPayNow] = useState(false);
  const [payMetode, setPayMetode] = useState('Tunai');
  const [payAmount, setPayAmount] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [srvRes, custRes] = await Promise.all([
          apiFetch('/layanan'),
          apiFetch('/pelanggan?limit=100'),
        ]);
        const srvList = srvRes.data || [];
        const custList = custRes.data || [];
        setServices(srvList);
        setCustomers(custList);
        if (srvList.length > 0) setSelectedLayananId(String(srvList[0].id_layanan));
        if (custList.length > 0) setSelectedPelangganId(String(custList[0].id_pelanggan));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalKiloan = useMemo(
    () =>
      cart
        .filter((i) => i.layanan.tipe_layanan === 'Kiloan')
        .reduce((s, i) => s + Number(i.jumlah), 0),
    [cart]
  );

  const totalHarga = useMemo(
    () =>
      cart.reduce(
        (s, i) => s + Math.round(Number(i.jumlah) * Number(i.layanan.harga_satuan)),
        0
      ),
    [cart]
  );

  const handleAddItem = () => {
    setError('');
    const srv = services.find((s) => String(s.id_layanan) === String(selectedLayananId));
    if (!srv) return;
    const qty = Number(qtyInput);
    if (Number.isNaN(qty) || qty <= 0) {
      setError('Jumlah layanan harus lebih dari 0.');
      return;
    }
    if (srv.tipe_layanan === 'Satuan' && !Number.isInteger(qty)) {
      setError('Jumlah layanan satuan harus berupa bilangan bulat.');
      return;
    }
    if (srv.tipe_layanan === 'Satuan' && !Number.isInteger(qty)) {
      setError('Jumlah layanan satuan harus berupa bilangan bulat.');
      return;
    }
    if (srv.tipe_layanan === 'Kiloan' && totalKiloan + qty > 50) {
      setError(`Total kiloan tidak boleh melebihi 50 kg (saat ini ${totalKiloan + qty} kg).`);
      return;
    }

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.layanan.id_layanan === srv.id_layanan);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], jumlah: Number(copy[idx].jumlah) + qty };
        return copy;
      }
      return [...prev, { layanan: srv, jumlah: qty }];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (cart.length === 0) {
      setError('Tambahkan minimal satu layanan terlebih dahulu.');
      return;
    }

    const hasKiloan = cart.some((c) => c.layanan.tipe_layanan === 'Kiloan');
    if (hasKiloan && totalKiloan < 1) {
      setError('Minimal total kiloan adalah 1 kg.');
      return;
    }
    if (totalKiloan > 50) {
      setError('Total kiloan melebihi batas maksimal 50 kg.');
      return;
    }

    if (payNow && Number(payAmount) > totalHarga) {
      setError('Pembayaran awal tidak boleh melebihi total tagihan.');
      return;
    }

    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const payload = {
        items: cart.map((c) => ({
          id_layanan: c.layanan.id_layanan,
          jumlah: Number(c.jumlah),
          berat_aktual: c.layanan.tipe_layanan === 'Kiloan' ? Number(c.jumlah) : null,
        })),
        metode_pengantaran: metodePengantaran,
        catatan,
      };

      if (customerMode === 'existing') {
        payload.id_pelanggan = Number(selectedPelangganId);
      } else {
        payload.pelanggan_baru = newCustomer;
      }

      if (payNow && Number(payAmount) > 0) {
        payload.pembayaran_awal = {
          metode: payMetode,
          jumlah_bayar: Number(payAmount),
        };
      }

      const res = await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      navigate(`/admin/order/${res.data.id_order}`);
    } catch (err) {
      setError(err.message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Mempersiapkan form walk-in..." />;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h2 className="text-2xl font-display font-semibold text-navy">Buat Order Walk-in</h2>
        <p className="text-sm text-muted">
          Catat order langsung di outlet atas nama pelanggan terdaftar maupun pelanggan baru.
        </p>
      </div>

      <ErrorBanner message={error} />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Customer Selection */}
          <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-semibold text-navy">1. Data Pelanggan</h3>
              <div className="inline-flex rounded-xl bg-sky p-1">
                <button
                  type="button"
                  onClick={() => setCustomerMode('existing')}
                  className={`rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${customerMode === 'existing' ? 'bg-navy text-white' : 'text-deep'
                    }`}
                >
                  Pelanggan Terdaftar
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerMode('new')}
                  className={`rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${customerMode === 'new' ? 'bg-navy text-white' : 'text-deep'
                    }`}
                >
                  Pelanggan Baru
                </button>
              </div>
            </div>

            {customerMode === 'existing' ? (
              <select
                value={selectedPelangganId}
                onChange={(e) => setSelectedPelangganId(e.target.value)}
                className="w-full rounded-xl border border-line bg-soft px-3 py-2.5 text-sm font-semibold text-navy focus:border-aqua-deep focus:outline-none"
              >
                {customers.map((c) => (
                  <option key={c.id_pelanggan} value={c.id_pelanggan}>
                    {c.nama} — {c.no_hp} ({c.email})
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Nama pelanggan *"
                  value={newCustomer.nama}
                  onChange={(e) => setNewCustomer({ ...newCustomer, nama: e.target.value })}
                  className="rounded-xl border border-line bg-soft px-3 py-2 text-sm focus:border-aqua-deep focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  placeholder="No. WhatsApp *"
                  value={newCustomer.no_hp}
                  onChange={(e) => setNewCustomer({ ...newCustomer, no_hp: e.target.value })}
                  className="rounded-xl border border-line bg-soft px-3 py-2 text-sm focus:border-aqua-deep focus:outline-none"
                />
                <input
                  type="email"
                  placeholder="Email (opsional)"
                  value={newCustomer.email}
                  onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                  className="rounded-xl border border-line bg-soft px-3 py-2 text-sm focus:border-aqua-deep focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Alamat (opsional)"
                  value={newCustomer.alamat}
                  onChange={(e) => setNewCustomer({ ...newCustomer, alamat: e.target.value })}
                  className="rounded-xl border border-line bg-soft px-3 py-2 text-sm focus:border-aqua-deep focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Add Service Item */}
          <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
            <h3 className="text-base font-display font-semibold text-navy">2. Tambah Layanan</h3>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <select
                value={selectedLayananId}
                onChange={(e) => setSelectedLayananId(e.target.value)}
                className="sm:col-span-7 rounded-xl border border-line bg-soft px-3 py-2.5 text-sm font-semibold text-navy"
              >
                {services.map((s) => (
                  <option key={s.id_layanan} value={s.id_layanan}>
                    [{s.tipe_layanan} · {s.paket}] {s.nama_layanan} — {formatRupiah(s.harga_satuan)}/{s.satuan}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={qtyInput}
                onChange={(e) => setQtyInput(e.target.value)}
                className="sm:col-span-2 rounded-xl border border-line bg-soft px-3 py-2.5 text-sm font-bold text-navy"
              />
              <button
                type="button"
                onClick={handleAddItem}
                className="sm:col-span-3 inline-flex items-center justify-center gap-1 rounded-xl bg-aqua-deep px-3 py-2.5 text-xs font-bold text-white hover:bg-navy cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Tambah
              </button>
            </div>

            {totalKiloan > 50 && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                <AlertTriangle className="h-4 w-4" />
                Total kiloan {totalKiloan} kg melebihi batas 50 kg!
              </div>
            )}

            {cart.length > 0 && (
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-navy text-left text-white">
                      <th className="rounded-l-lg px-3 py-2 font-semibold">Layanan</th>
                      <th className="px-3 py-2 font-semibold">Qty</th>
                      <th className="px-3 py-2 font-semibold">Subtotal</th>
                      <th className="rounded-r-lg px-3 py-2 text-right">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {cart.map((item) => (
                      <tr key={item.layanan.id_layanan}>
                        <td className="px-3 py-2.5 font-bold text-navy">
                          {item.layanan.nama_layanan} ({item.layanan.paket})
                        </td>
                        <td className="px-3 py-2.5">
                          {item.jumlah} {item.layanan.satuan}
                        </td>
                        <td className="px-3 py-2.5 font-bold text-aqua-deep">
                          {formatRupiah(item.jumlah * item.layanan.harga_satuan)}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setCart((prev) =>
                                prev.filter((c) => c.layanan.id_layanan !== item.layanan.id_layanan)
                              )
                            }
                            className="text-rose-500 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right: Payment & Submit */}
        <div className="lg:col-span-5 rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
          <h3 className="text-base font-display font-semibold text-navy">3. Ringkasan & Pembayaran Awal</h3>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
              Metode Pengantaran
            </label>
            <select
              value={metodePengantaran}
              onChange={(e) => setMetodePengantaran(e.target.value)}
              className="w-full rounded-xl border border-line bg-soft px-3 py-2 text-sm font-semibold"
            >
              <option value="Antar di Tempat">Antar di Tempat</option>
              <option value="Antar-Jemput">Antar-Jemput</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
              Catatan
            </label>
            <textarea
              rows={2}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Catatan khusus cucian..."
              className="w-full rounded-xl border border-line bg-soft p-2.5 text-sm"
            />
          </div>

          <div className="rounded-xl bg-sky p-3.5 space-y-1">
            <div className="flex justify-between text-xs text-deep">
              <span>Total Kiloan</span>
              <span className="font-bold">{totalKiloan} / 50 kg</span>
            </div>
            <div className="flex justify-between text-base font-bold text-navy">
              <span>Total Harga</span>
              <span className="text-aqua-deep">{formatRupiah(totalHarga)}</span>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-navy cursor-pointer">
            <input
              type="checkbox"
              checked={payNow}
              onChange={(e) => {
                setPayNow(e.target.checked);
                if (e.target.checked) setPayAmount(String(totalHarga));
              }}
              className="rounded border-line"
            />
            Catat pembayaran awal (DP / Lunas)
          </label>

          {payNow && (
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={payMetode}
                onChange={(e) => setPayMetode(e.target.value)}
                className="rounded-xl border border-line bg-soft px-3 py-2 text-sm font-semibold"
              >
                <option value="Tunai">Tunai</option>
                <option value="QRIS">QRIS</option>
                <option value="Transfer">Transfer</option>
              </select>
              <input
                type="number"
                min="1"
                max={totalHarga}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="Nominal Rp"
                className="rounded-xl border border-line px-3 py-2 text-sm font-bold"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || cart.length === 0 || totalKiloan > 50}
            className="w-full rounded-xl bg-sun py-3 text-sm font-bold text-navy hover:bg-sun-deep disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Order Walk-in'}
          </button>
        </div>
      </form>
    </div>
  );
}
