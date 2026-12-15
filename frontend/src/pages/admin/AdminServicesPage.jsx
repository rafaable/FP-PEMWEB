import { useEffect, useState } from 'react';
import { CheckCircle2, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { formatRupiah } from '../../utils/format';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/StateViews';

const EMPTY_FORM = {
  nama_layanan: '',
  tipe_layanan: 'Kiloan',
  paket: 'Reguler',
  harga_satuan: '',
  satuan: 'kg',
  estimasi_hari: '1',
  estimasi_jam: '24',
  estimasi_teks: '1 hari',
  status_aktif: true,
};

export function AdminServicesPage() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const [search, setSearch] = useState('');
  const [tipeFilter, setTipeFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Mengambil daftar layanan dari backend
  const loadServices = async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams({
        include_inactive: 'true',
      });

      if (tipeFilter !== 'all') {
        params.set('tipe_layanan', tipeFilter);
      }

      if (search.trim()) {
        params.set('search', search.trim());
      }

      const res = await apiFetch(
        `/layanan?${params.toString()}`
      );

      setServices(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, [search, tipeFilter]);

  // Membuka formulir tambah layanan
  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  // Membuka formulir edit layanan
  const openEdit = (srv) => {
    setEditingId(srv.id_layanan);

    setForm({
      nama_layanan: srv.nama_layanan,
      tipe_layanan: srv.tipe_layanan,
      paket: srv.paket,
      harga_satuan: String(srv.harga_satuan),
      satuan: srv.satuan,
      estimasi_hari: String(srv.estimasi_hari),
      estimasi_jam: String(
        srv.estimasi_jam || srv.estimasi_hari * 24
      ),
      estimasi_teks: srv.estimasi_teks,
      status_aktif: srv.status_aktif,
    });

    setFormError('');
    setModalOpen(true);
  };

  // Validasi dan penyimpanan layanan
  const handleSave = async (e) => {
    e.preventDefault();

    if (saving) return;

    setMsg('');
    setFormError('');

    const dialog = e.currentTarget.parentElement;
    if (dialog) dialog.scrollTop = 0;

    const nama = form.nama_layanan.trim();
    const satuan = form.satuan.trim();
    const label = form.estimasi_teks.trim();

    const harga = Number(form.harga_satuan);
    const hari = Number(form.estimasi_hari);
    const jam = Number(form.estimasi_jam);

    // Validasi nama layanan
    if (!nama) {
      return setFormError(
        'Nama layanan wajib diisi.'
      );
    }

    // Validasi satuan
    if (!satuan) {
      return setFormError(
        'Satuan wajib diisi.'
      );
    }

    // Validasi label estimasi
    if (!label) {
      return setFormError(
        'Label estimasi wajib diisi.'
      );
    }

    // Validasi harga satuan
    if (!Number.isFinite(harga) || harga <= 0) {
      return setFormError(
        'Harga satuan harus lebih dari 0.'
      );
    }

    if (
      harga > 9999999999.99 ||
      Number(harga.toFixed(2)) !== harga
    ) {
      return setFormError(
        'Harga maksimal Rp9.999.999.999,99 dengan dua angka desimal.'
      );
    }

    // Validasi bilangan bulat positif
    const valid = (n) =>
      Number.isInteger(n) &&
      n >= 1 &&
      n <= 2147483647;

    // Validasi estimasi hari
    if (!valid(hari)) {
      return setFormError(
        'Estimasi hari harus bilangan bulat minimal 1.'
      );
    }

    // Validasi estimasi jam
    if (!valid(jam)) {
      return setFormError(
        'Estimasi jam harus bilangan bulat minimal 1.'
      );
    }

    const payload = {
      ...form,
      nama_layanan: nama,
      satuan,
      estimasi_teks: label,
      harga_satuan: harga,
      estimasi_hari: hari,
      estimasi_jam: jam,
    };

    setSaving(true);

    try {
      const url = editingId
        ? `/layanan/${editingId}`
        : '/layanan';

      const res = await apiFetch(url, {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });

      setMsg(res.message);
      setModalOpen(false);

      await loadServices();
    } catch (err) {
      setFormError(
        err.message || 'Gagal menyimpan layanan.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Menghapus atau menonaktifkan layanan
  const handleDelete = async (srv) => {
    if (
      !window.confirm(
        `Hapus atau nonaktifkan layanan "${srv.nama_layanan} (${srv.paket})"?`
      )
    ) {
      return;
    }

    try {
      setError('');

      const res = await apiFetch(
        `/layanan/${srv.id_layanan}`,
        {
          method: 'DELETE',
        }
      );

      setMsg(res.message);
      await loadServices();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h2 className="text-2xl font-display font-semibold text-navy">
            Kelola Layanan
          </h2>

          <p className="text-sm text-muted">
            Atur layanan Kiloan & Satuan, paket Reguler & Express,
            harga, estimasi, dan status aktif.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-bold text-white hover:bg-aqua-deep cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Tambah Layanan
        </button>

      </div>

      {/* Pesan berhasil */}
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">

          <CheckCircle2 className="h-4 w-4 text-emerald-600" />

          {msg}

        </div>
      )}

      {error && (
        <ErrorBanner
          message={error}
          onRetry={loadServices}
        />
      )}

      {/* Filter layanan */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line/70 bg-white/90 p-4 shadow-card">

        <div className="inline-flex rounded-xl bg-sky p-1">

          {['all', 'Kiloan', 'Satuan'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTipeFilter(t)}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer ${
                tipeFilter === t
                  ? 'bg-navy text-white'
                  : 'text-deep'
              }`}
            >
              {t === 'all' ? 'Semua Tipe' : t}
            </button>
          ))}

        </div>

        {/* Pencarian layanan */}
        <div className="relative w-full sm:w-64">

          <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari layanan..."
            className="w-full rounded-xl border border-line bg-soft pl-9 pr-3 py-2 text-sm focus:border-aqua-deep focus:outline-none"
          />

        </div>

      </div>

      {/* Tabel layanan */}
      {loading ? (

        <LoadingSpinner label="Memuat data layanan..." />

      ) : services.length === 0 ? (

        <EmptyState
          title="Belum ada layanan"
          description="Tambahkan layanan baru untuk memulai transaksi laundry."
        />

      ) : (

        <div className="overflow-hidden rounded-3xl border border-line/70 bg-white/90 shadow-card">

          <div className="overflow-x-auto">

            <table className="w-full text-sm">

              <thead>
                <tr className="bg-navy text-left text-white">

                  <th className="px-4 py-3 font-semibold">
                    Nama Layanan
                  </th>

                  <th className="px-4 py-3 font-semibold">
                    Tipe
                  </th>

                  <th className="px-4 py-3 font-semibold">
                    Paket
                  </th>

                  <th className="px-4 py-3 font-semibold">
                    Harga
                  </th>

                  <th className="px-4 py-3 font-semibold">
                    Estimasi
                  </th>

                  <th className="px-4 py-3 font-semibold">
                    Status
                  </th>

                  <th className="px-4 py-3 font-semibold text-right">
                    Aksi
                  </th>

                </tr>
              </thead>

              <tbody className="divide-y divide-line/70">

                {services.map((s) => (
                  <tr
                    key={s.id_layanan}
                    className="hover:bg-sky/50"
                  >

                    <td className="px-4 py-3 font-bold text-navy">
                      {s.nama_layanan}
                    </td>

                    <td className="px-4 py-3 text-deep">
                      {s.tipe_layanan}
                    </td>

                    <td className="px-4 py-3">

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          s.paket === 'Express'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-cyan-100 text-cyan-800'
                        }`}
                      >
                        {s.paket}
                      </span>

                    </td>

                    <td className="px-4 py-3 font-bold text-aqua-deep">
                      {formatRupiah(s.harga_satuan)} / {s.satuan}
                    </td>

                    <td className="px-4 py-3 text-deep">
                      {s.estimasi_teks}
                    </td>

                    <td className="px-4 py-3">

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          s.status_aktif
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-sky text-muted'
                        }`}
                      >
                        {s.status_aktif ? 'Aktif' : 'Nonaktif'}
                      </span>

                    </td>

                    <td className="px-4 py-3 text-right space-x-2">

                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-bold text-navy hover:bg-sky cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(s)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>
          </div>
        </div>
      )}

      {/* Modal tambah dan edit layanan */}
      {modalOpen && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-4">

            <div className="flex items-center justify-between">

              <h3 className="text-lg font-display font-semibold text-navy">
                {editingId
                  ? 'Edit Layanan'
                  : 'Tambah Layanan Baru'}
              </h3>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-muted hover:text-deep cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

            </div>

            {/* Pesan validasi */}
            <div role="alert">
              <ErrorBanner message={formError} />
            </div>

            <form
              noValidate
              onSubmit={handleSave}
              className="space-y-3.5"
            >

              {/* Nama layanan */}
              <div>

                <label className="block text-xs font-bold uppercase text-muted mb-1">
                  Nama Layanan
                </label>

                <input
                  type="text"
                  required
                  value={form.nama_layanan}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      nama_layanan: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                />

              </div>

              <div className="grid grid-cols-2 gap-3">

                {/* Tipe layanan */}
                <div>

                  <label className="block text-xs font-bold uppercase text-muted mb-1">
                    Tipe Layanan
                  </label>

                  <select
                    value={form.tipe_layanan}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        tipe_layanan: e.target.value,
                        satuan:
                          e.target.value === 'Kiloan'
                            ? 'kg'
                            : 'pcs',
                      })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm font-semibold"
                  >

                    <option value="Kiloan">
                      Kiloan
                    </option>

                    <option value="Satuan">
                      Satuan
                    </option>

                  </select>

                </div>

                {/* Paket layanan */}
                <div>

                  <label className="block text-xs font-bold uppercase text-muted mb-1">
                    Paket
                  </label>

                  <select
                    value={form.paket}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paket: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm font-semibold"
                  >

                    <option value="Reguler">
                      Reguler
                    </option>

                    <option value="Express">
                      Express
                    </option>

                  </select>

                </div>

              </div>

              <div className="grid grid-cols-2 gap-3">

                {/* Harga satuan */}
                <div>

                  <label className="block text-xs font-bold uppercase text-muted mb-1">
                    Harga Satuan (Rp)
                  </label>

                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={form.harga_satuan}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        harga_satuan: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm font-bold"
                  />

                </div>

                {/* Satuan */}
                <div>

                  <label className="block text-xs font-bold uppercase text-muted mb-1">
                    Satuan
                  </label>

                  <input
                    type="text"
                    required
                    value={form.satuan}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        satuan: e.target.value,
                      })
                    }
                    placeholder="kg / pcs / lembar"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  />

                </div>

              </div>

              <div className="grid grid-cols-3 gap-3">

                {/* Estimasi hari */}
                <div>

                  <label className="block text-xs font-bold uppercase text-muted mb-1">
                    Est. Hari
                  </label>

                  <input
                    type="number"
                    min="1"
                    required
                    value={form.estimasi_hari}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        estimasi_hari: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  />

                </div>

                {/* Estimasi jam */}
                <div>

                  <label className="block text-xs font-bold uppercase text-muted mb-1">
                    Est. Jam
                  </label>

                  <input
                    type="number"
                    min="1"
                    required
                    value={form.estimasi_jam}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        estimasi_jam: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  />

                </div>

                {/* Label estimasi */}
                <div>

                  <label className="block text-xs font-bold uppercase text-muted mb-1">
                    Label Estimasi
                  </label>

                  <input
                    type="text"
                    required
                    value={form.estimasi_teks}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        estimasi_teks: e.target.value,
                      })
                    }
                    placeholder="6 jam / 1 hari"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  />

                </div>

              </div>

              {/* Status layanan */}
              <label className="flex items-center gap-2 text-sm font-semibold text-navy">

                <input
                  type="checkbox"
                  checked={form.status_aktif}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status_aktif: e.target.checked,
                    })
                  }
                />

                Layanan Aktif

              </label>

              {/* Tombol batal dan simpan */}
              <div className="flex justify-end gap-2 pt-2">

                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-sm font-bold text-deep cursor-pointer"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-aqua-deep cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}