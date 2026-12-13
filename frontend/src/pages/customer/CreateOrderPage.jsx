import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { formatRupiah } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { ErrorBanner, LoadingSpinner } from '../../components/StateViews';

export function CreateOrderPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedId = searchParams.get('layanan');

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Multi-step state: 1 = Pilih layanan, 2 = Isi jumlah, 3 = Konfirmasi tambah, 4 = Ringkasan
  const [step, setStep] = useState(1);

  // Selection state for current item being added
  const [selectedTipe, setSelectedTipe] = useState('Kiloan');
  const [selectedPaket, setSelectedPaket] = useState('Reguler');
  const [selectedLayananId, setSelectedLayananId] = useState('');
  const [jumlahInput, setJumlahInput] = useState('3');

  // Temporary cart state in React (persisted in parent state only until Simpan Order)
  const [cart, setCart] = useState([]);
  const [metodePengantaran, setMetodePengantaran] = useState('Antar di Tempat');
  const [alamatJemput, setAlamatJemput] = useState(user?.alamat || '');
  const [catatan, setCatatan] = useState('');

  const [stepError, setStepError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        setLoading(true);
        setLoadError('');
        const res = await apiFetch('/layanan');
        const list = res.data || [];
        setServices(list);

        if (preselectedId) {
          const found = list.find((s) => String(s.id_layanan) === String(preselectedId));
          if (found) {
            setSelectedTipe(found.tipe_layanan);
            setSelectedPaket(found.paket);
            setSelectedLayananId(String(found.id_layanan));
            setJumlahInput(found.tipe_layanan === 'Kiloan' ? '3' : '1');
          }
        }
      } catch (err) {
        setLoadError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, [preselectedId]);

  const filteredServices = useMemo(
    () =>
      services.filter(
        (s) => s.tipe_layanan === selectedTipe && s.paket === selectedPaket
      ),
    [services, selectedTipe, selectedPaket]
  );

  useEffect(() => {
    if (filteredServices.length > 0) {
      const stillExists = filteredServices.some(
        (s) => String(s.id_layanan) === String(selectedLayananId)
      );
      if (!stillExists) {
        setSelectedLayananId(String(filteredServices[0].id_layanan));
      }
    } else {
      setSelectedLayananId('');
    }
  }, [filteredServices, selectedLayananId]);

  const currentService = useMemo(
    () => services.find((s) => String(s.id_layanan) === String(selectedLayananId)),
    [services, selectedLayananId]
  );

  const totalKiloanInCart = useMemo(
    () =>
      cart
        .filter((item) => item.layanan.tipe_layanan === 'Kiloan')
        .reduce((sum, item) => sum + Number(item.jumlah), 0),
    [cart]
  );

  const hasKiloanInCart = useMemo(
    () => cart.some((item) => item.layanan.tipe_layanan === 'Kiloan'),
    [cart]
  );

  const totalHargaCart = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + Math.round(Number(item.jumlah) * Number(item.layanan.harga_satuan)),
        0
      ),
    [cart]
  );

  const estimasiTerlama = useMemo(() => {
    if (cart.length === 0) return '—';
    let maxItem = cart[0];
    for (const item of cart) {
      if ((item.layanan.estimasi_jam || 24) > (maxItem.layanan.estimasi_jam || 24)) {
        maxItem = item;
      }
    }
    return maxItem.layanan.estimasi_teks;
  }, [cart]);

  const handleGoToStep2 = () => {
    setStepError('');
    if (!currentService) {
      setStepError('Silakan pilih layanan terlebih dahulu.');
      return;
    }
    setJumlahInput(currentService.tipe_layanan === 'Kiloan' ? '3' : '1');
    setStep(2);
  };

  const handleConfirmQuantity = () => {
    setStepError('');
    const qty = Number(jumlahInput);
    if (Number.isNaN(qty) || qty <= 0) {
      setStepError('Jumlah harus lebih dari 0.');
      return;
    }
    if (currentService.tipe_layanan === 'Satuan' && !Number.isInteger(qty)) {
      setStepError('Jumlah layanan satuan harus berupa bilangan bulat.');
      return;
    }

    // Check kiloan limits when adding to cart
    if (currentService.tipe_layanan === 'Kiloan') {

      const projectedTotal = totalKiloanInCart + qty;
      if (projectedTotal > 50) {
        setStepError(
          `Total layanan kiloan akan menjadi ${projectedTotal} kg, melebihi batas maksimal 50 kg per order.`
        );
        return;
      }
    }

    // Add to temporary cart
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.layanan.id_layanan === currentService.id_layanan);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          jumlah: Number(copy[idx].jumlah) + qty,
        };
        return copy;
      }
      return [...prev, { layanan: currentService, jumlah: qty }];
    });

    setStep(3);
  };

  const handleUpdateCartQty = (idLayanan, newQtyRaw) => {
    setStepError('');
    const qty = Number(newQtyRaw);
    if (newQtyRaw === '' || Number.isNaN(qty)) return;
    const target = cart.find((i) => i.layanan.id_layanan === idLayanan);
    if (!target) return;

    if (qty <= 0) {
      setStepError('Jumlah harus lebih dari 0.');
    } else if (target.layanan.tipe_layanan === 'Satuan' && !Number.isInteger(qty)) {
      setStepError(`Jumlah ${target.layanan.nama_layanan} harus bilangan bulat.`);
    } else if (target.layanan.tipe_layanan === 'Kiloan') {
      const projected = totalKiloanInCart - Number(target.jumlah) + qty;
      if (projected > 50) {
        setStepError(`Total kiloan akan menjadi ${projected} kg, melebihi batas 50 kg.`);
      }
    }
    setCart((prev) =>
      prev.map((item) => (item.layanan.id_layanan === idLayanan ? { ...item, jumlah: qty } : item))
    );
  };


  const handleRemoveCartItem = (idLayanan) => {
    setStepError('');
    setCart((prev) => prev.filter((item) => item.layanan.id_layanan !== idLayanan));
  };

  const bad = cart.find(
    (c) => c.layanan.tipe_layanan === 'Satuan' && !Number.isInteger(Number(c.jumlah))
  );
  if (bad) {
    setStepError(`Jumlah ${bad.layanan.nama_layanan} harus bilangan bulat.`);
    return;
  }

  const handleSaveOrder = async () => {
    setStepError('');
    if (cart.length === 0) {
      setStepError('Keranjang order masih kosong.');
      return;
    }

    if (cart.some((c) => Number(c.jumlah) <= 0 || Number.isNaN(Number(c.jumlah)))) {
      setStepError('Jumlah setiap layanan harus lebih dari 0.');
      return;
    }
    const badSatuan = cart.find(
      (c) => c.layanan.tipe_layanan === 'Satuan' && !Number.isInteger(Number(c.jumlah))
    );
    if (badSatuan) {
      setStepError(`Jumlah ${badSatuan.layanan.nama_layanan} harus bilangan bulat.`);
      return;
    }

    if (hasKiloanInCart && totalKiloanInCart < 1) {
      setStepError('Minimal total berat layanan kiloan adalah 1 kg.');
      return;
    }
    if (totalKiloanInCart > 50) {
      setStepError(`Total berat layanan kiloan (${totalKiloanInCart} kg) melebihi batas maksimal 50 kg.`);
      return;
    }
    if (metodePengantaran === 'Antar-Jemput' && !alamatJemput.trim()) {
      setStepError('Alamat jemput wajib diisi untuk metode Antar-Jemput.');
      return;
    }

    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const res = await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((c) => ({
            id_layanan: c.layanan.id_layanan,
            jumlah: Number(c.jumlah),
          })),
          metode_pengantaran: metodePengantaran,
          alamat_jemput: metodePengantaran === 'Antar-Jemput' ? alamatJemput : null,
          catatan,
        }),
      });
      navigate(`/app/pesanan/${res.data.id_order}`, {
        state: { createdSuccess: `Order ${res.data.kode_order} berhasil dibuat!` },
      });
    } catch (err) {
      setStepError(err.message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Memuat daftar layanan..." />;
  if (loadError) return <ErrorBanner message={loadError} />;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold text-navy">Buat Order Baru</h1>
          <p className="text-sm text-muted">
            Pilih layanan kiloan maupun satuan dalam satu pesanan. Maksimal 50 kg untuk kiloan.
          </p>
        </div>
        {cart.length > 0 && step !== 4 && (
          <button
            type="button"
            onClick={() => setStep(4)}
            className="inline-flex items-center gap-2 rounded-xl bg-sky px-4 py-2 text-xs font-bold text-navy border border-cyan-200 hover:bg-cyan-100 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 text-aqua-deep" />
            Ringkasan ({cart.length} layanan · {formatRupiah(totalHargaCart)})
          </button>
        )}
      </div>

      {/* Stepper Indicator */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { num: 1, label: '1. Pilih Layanan' },
          { num: 2, label: '2. Isi Jumlah' },
          { num: 3, label: '3. Tambah Lain?' },
          { num: 4, label: '4. Ringkasan' },
        ].map((s) => (
          <div
            key={s.num}
            className={`rounded-xl px-3 py-2 text-center text-xs font-bold border ${step === s.num
              ? 'bg-navy text-white border-navy'
              : step > s.num
                ? 'bg-sky text-aqua-deep border-cyan-200'
                : 'bg-white text-muted border-line'
              }`}
          >
            {s.label}
          </div>
        ))}
      </div>

      <ErrorBanner message={stepError} />

      {/* STEP 1: Pilih Layanan */}
      {step === 1 && (
        <div className="rounded-3xl border border-line/70 bg-white/90 p-6 shadow-card space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
                Tipe Layanan
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['Kiloan', 'Satuan'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedTipe(t)}
                    className={`rounded-xl border py-2.5 text-sm font-bold transition cursor-pointer ${selectedTipe === t
                      ? 'border-navy bg-navy text-white'
                      : 'border-line bg-soft text-deep hover:bg-sky'
                      }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
                Paket Pengerjaan
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['Reguler', 'Express'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedPaket(p)}
                    className={`rounded-xl border py-2.5 text-sm font-bold transition cursor-pointer ${selectedPaket === p
                      ? 'border-aqua-deep bg-aqua-deep text-white'
                      : 'border-line bg-soft text-deep hover:bg-sky'
                      }`}
                  >
                    {p === 'Express' ? '⚡ Express' : 'Reguler'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
              Pilih Layanan ({selectedTipe} - {selectedPaket})
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredServices.map((s) => {
                const active = String(s.id_layanan) === String(selectedLayananId);
                return (
                  <button
                    key={s.id_layanan}
                    type="button"
                    onClick={() => setSelectedLayananId(String(s.id_layanan))}
                    className={`flex items-center justify-between rounded-xl border p-4 text-left transition cursor-pointer ${active
                      ? 'border-aqua-deep bg-sky/70 ring-2 ring-aqua-deep/20'
                      : 'border-line bg-white hover:border-line'
                      }`}
                  >
                    <div>
                      <div className="font-bold text-navy">{s.nama_layanan}</div>
                      <div className="text-xs text-muted mt-0.5">
                        Estimasi: {s.estimasi_teks}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-aqua-deep">
                        {formatRupiah(s.harga_satuan)}
                      </div>
                      <div className="text-[11px] text-muted">per {s.satuan}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {cart.length > 0 ? (
              <button
                type="button"
                onClick={() => setStep(4)}
                className="text-sm font-bold text-aqua-deep hover:underline cursor-pointer"
              >
                Lihat Ringkasan ({cart.length} item)
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={handleGoToStep2}
              className="inline-flex items-center gap-2 rounded-xl bg-navy px-6 py-2.5 text-sm font-bold text-white hover:bg-aqua-deep transition cursor-pointer"
            >
              Lanjut Isi Jumlah
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Isi Jumlah */}
      {step === 2 && currentService && (
        <div className="rounded-3xl border border-line/70 bg-white/90 p-6 shadow-card space-y-5">
          <div className="rounded-xl bg-soft p-4 border border-line/80 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-aqua-deep">
                {currentService.tipe_layanan} · {currentService.paket}
              </div>
              <div className="text-lg font-display font-semibold text-navy">
                {currentService.nama_layanan}
              </div>
            </div>
            <div className="text-right">
              <div className="text-lg font-display font-semibold text-aqua-deep">
                {formatRupiah(currentService.harga_satuan)} / {currentService.satuan}
              </div>
              <div className="text-xs text-muted">Estimasi: {currentService.estimasi_teks}</div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-navy mb-1.5">
              {currentService.tipe_layanan === 'Kiloan'
                ? 'Masukkan Perkiraan Berat (kg)'
                : `Masukkan Jumlah (${currentService.satuan})`}
            </label>
            <input
              type="number"
              step={currentService.tipe_layanan === 'Kiloan' ? '0.5' : '1'}
              min={currentService.tipe_layanan === 'Kiloan' ? '0.5' : '1'}
              max={currentService.tipe_layanan === 'Kiloan' ? '50' : '999'}
              value={jumlahInput}
              onChange={(e) => setJumlahInput(e.target.value)}
              className="w-full sm:w-64 rounded-xl border border-line px-4 py-2.5 text-lg font-bold text-navy focus:border-aqua-deep focus:outline-none"
            />
            {currentService.tipe_layanan === 'Kiloan' && (
              <p className="mt-2 text-xs text-muted">
                Minimal 1 kg per order · Sisa kuota kiloan tersedia:{' '}
                <strong>{Math.max(0, 50 - totalKiloanInCart)} kg</strong> dari batas maksimal 50 kg.
              </p>
            )}
          </div>

          <div className="rounded-xl bg-sky px-4 py-3 flex items-center justify-between">
            <span className="text-sm font-semibold text-navy">Perkiraan Subtotal Item</span>
            <span className="text-lg font-display font-semibold text-aqua-deep">
              {formatRupiah(
                Math.max(0, Number(jumlahInput || 0)) * Number(currentService.harga_satuan)
              )}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-deep hover:bg-sky/50 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" /> Kembali
            </button>
            <button
              type="button"
              onClick={handleConfirmQuantity}
              className="inline-flex items-center gap-2 rounded-xl bg-navy px-6 py-2.5 text-sm font-bold text-white hover:bg-aqua-deep transition cursor-pointer"
            >
              Tambahkan ke Order
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Konfirmasi Tambah Layanan Lain? */}
      {step === 3 && (
        <div className="rounded-3xl border border-line/70 bg-white/90 p-8 shadow-card text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-xl font-display font-semibold text-navy">Layanan Ditambahkan!</h2>
            <p className="mt-1 text-sm text-deep">
              Saat ini ada <strong>{cart.length} layanan</strong> di keranjang Anda dengan
              perkiraan total <strong>{formatRupiah(totalHargaCart)}</strong>.
            </p>
          </div>

          <div className="rounded-xl bg-soft p-4 max-w-md mx-auto border border-line">
            <p className="text-base font-bold text-navy">Tambah layanan lain?</p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-2 rounded-xl border border-aqua-deep bg-white px-5 py-2.5 text-sm font-bold text-aqua-deep hover:bg-sky transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Ya, Tambah Layanan
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-bold text-white hover:bg-aqua-deep transition cursor-pointer"
              >
                Tidak, Lanjut ke Ringkasan
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: Ringkasan & Simpan Order */}
      {step === 4 && (
        <div className="space-y-5">
          <div className="rounded-3xl border border-line/70 bg-white/90 p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-semibold text-navy">Ringkasan Layanan</h2>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky px-3.5 py-1.5 text-xs font-bold text-aqua-deep hover:bg-cyan-100 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Layanan
              </button>
            </div>

            {totalKiloanInCart > 50 && (
              <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
                <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
                Total layanan kiloan saat ini {totalKiloanInCart} kg — melebihi batas maksimal 50
                kg per order! Silakan kurangi berat.
              </div>
            )}

            {cart.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted">
                Keranjang kosong.{' '}
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="font-bold text-aqua-deep underline cursor-pointer"
                >
                  Pilih layanan sekarang
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-navy text-left text-white">
                      <th className="rounded-l-lg px-3 py-2.5 font-semibold">Layanan</th>
                      <th className="px-3 py-2.5 font-semibold">Paket</th>
                      <th className="px-3 py-2.5 font-semibold">Jumlah</th>
                      <th className="px-3 py-2.5 font-semibold">Harga</th>
                      <th className="px-3 py-2.5 font-semibold">Subtotal</th>
                      <th className="rounded-r-lg px-3 py-2.5 text-right">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {cart.map((item) => (
                      <tr key={item.layanan.id_layanan}>
                        <td className="px-3 py-3 font-bold text-navy">
                          {item.layanan.nama_layanan}
                          <div className="text-[11px] font-normal text-muted">
                            Est. {item.layanan.estimasi_teks}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-bold ${item.layanan.paket === 'Express'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-cyan-100 text-cyan-800'
                              }`}
                          >
                            {item.layanan.paket}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              step={item.layanan.tipe_layanan === 'Kiloan' ? '0.5' : '1'}
                              min={item.layanan.tipe_layanan === 'Kiloan' ? '0.5' : '1'}
                              value={item.jumlah}
                              onChange={(e) =>
                                handleUpdateCartQty(item.layanan.id_layanan, e.target.value)
                              }
                              className="w-20 rounded-lg border border-line px-2 py-1 text-sm font-bold text-navy"
                            />
                            <span className="text-xs text-muted">{item.layanan.satuan}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-deep">
                          {formatRupiah(item.layanan.harga_satuan)}
                        </td>
                        <td className="px-3 py-3 font-bold text-aqua-deep">
                          {formatRupiah(
                            Math.round(Number(item.jumlah) * Number(item.layanan.harga_satuan))
                          )}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveCartItem(item.layanan.id_layanan)}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"
                            title="Hapus item"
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

          {/* Delivery & Notes + Totals */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-7 rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
              <h3 className="text-base font-display font-semibold text-navy">Pengantaran & Catatan</h3>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
                  Metode Pengantaran
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Antar di Tempat', 'Antar-Jemput'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMetodePengantaran(m)}
                      className={`rounded-xl border py-2.5 text-sm font-bold cursor-pointer ${metodePengantaran === m
                        ? 'border-navy bg-navy text-white'
                        : 'border-line bg-soft text-deep'
                        }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {metodePengantaran === 'Antar-Jemput' && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                    Alamat Penjemputan / Pengantaran
                  </label>
                  <textarea
                    rows={2}
                    value={alamatJemput}
                    onChange={(e) => setAlamatJemput(e.target.value)}
                    placeholder="Masukkan alamat lengkap Anda..."
                    className="w-full rounded-xl border border-line bg-soft p-3 text-sm focus:border-aqua-deep focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Misal: Pisahkan baju putih, jangan pakai pewangi menyengat..."
                  className="w-full rounded-xl border border-line bg-soft p-3 text-sm focus:border-aqua-deep focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-5 rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <h3 className="text-base font-display font-semibold text-navy">Perkiraan Biaya</h3>
                {hasKiloanInCart && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">Total Berat Kiloan</span>
                    <span
                      className={`font-bold ${totalKiloanInCart > 50 ? 'text-rose-600' : 'text-navy'
                        }`}
                    >
                      {totalKiloanInCart} / 50 kg
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted">Estimasi Terlama</span>
                  <span className="font-bold text-navy">{estimasiTerlama}</span>
                </div>
                <div className="border-t border-line/60 pt-2.5 flex justify-between items-center">
                  <span className="font-bold text-navy">Perkiraan Total</span>
                  <span className="text-2xl font-display font-semibold text-aqua-deep">
                    {formatRupiah(totalHargaCart)}
                  </span>
                </div>
                <p className="text-[11px] text-muted">
                  *Berat akhir layanan kiloan akan diverifikasi saat penimbangan di outlet.
                </p>
              </div>

              <button
                type="button"
                disabled={submitting || cart.length === 0 || totalKiloanInCart > 50}
                onClick={handleSaveOrder}
                className="w-full rounded-xl bg-sun py-3.5 text-sm font-bold text-navy shadow-sm hover:bg-sun-deep disabled:opacity-50 transition cursor-pointer"
              >
                {submitting ? 'Menyimpan Order...' : 'Simpan Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
