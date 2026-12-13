import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, LogOut, Save } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { ErrorBanner, LoadingSpinner } from '../../components/StateViews';

export function AdminSettingsPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await apiFetch('/pengaturan');
        setForm(res.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await apiFetch('/pengaturan', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setForm(res.data);
      setSuccess(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Memuat pengaturan..." />;
  if (!form) return <ErrorBanner message={error} />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-semibold text-navy">Pengaturan Sistem</h2>
          <p className="text-sm text-muted">
            Atur batas pengambilan, denda keterlambatan, informasi outlet, dan template WhatsApp.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>

      <ErrorBanner message={error} />
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
          <h3 className="text-base font-display font-semibold text-navy">
            Aturan Pengambilan & Denda
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-muted mb-1">
                Batas Pengambilan (Hari)
              </label>
              <input
                type="number"
                min="1"
                value={form.batas_pengambilan_hari}
                onChange={(e) =>
                  setForm({ ...form, batas_pengambilan_hari: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-line px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-muted mb-1">
                Denda per Hari (Rp)
              </label>
              <input
                type="number"
                min="0"
                value={form.denda_per_hari}
                onChange={(e) => setForm({ ...form, denda_per_hari: Number(e.target.value) })}
                className="w-full rounded-xl border border-line px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-muted mb-1">
                Maksimal Denda (% Subtotal)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.maks_denda_persen}
                onChange={(e) => setForm({ ...form, maks_denda_persen: Number(e.target.value) })}
                className="w-full rounded-xl border border-line px-3 py-2 text-sm font-bold"
              />
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
          <h3 className="text-base font-display font-semibold text-navy">Informasi Laundry</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-muted mb-1">
                Nama Laundry
              </label>
              <input
                type="text"
                value={form.nama_laundry}
                onChange={(e) => setForm({ ...form, nama_laundry: e.target.value })}
                className="w-full rounded-xl border border-line px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-muted mb-1">
                Nomor WhatsApp Outlet
              </label>
              <input
                type="text"
                value={form.no_whatsapp}
                onChange={(e) => setForm({ ...form, no_whatsapp: e.target.value })}
                className="w-full rounded-xl border border-line px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-muted mb-1">
                Alamat Lengkap
              </label>
              <input
                type="text"
                value={form.alamat}
                onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                className="w-full rounded-xl border border-line px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-muted mb-1">
                Jam Operasional
              </label>
              <input
                type="text"
                value={form.jam_operasional}
                onChange={(e) => setForm({ ...form, jam_operasional: e.target.value })}
                className="w-full rounded-xl border border-line px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card space-y-4">
          <h3 className="text-base font-display font-semibold text-navy">Template Pesan WhatsApp</h3>
          <div>
            <label className="block text-xs font-bold uppercase text-muted mb-1">
              Template Notifikasi Cucian Selesai
            </label>
            <textarea
              rows={2}
              value={form.template_wa_selesai}
              onChange={(e) => setForm({ ...form, template_wa_selesai: e.target.value })}
              className="w-full rounded-xl border border-line p-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-muted mb-1">
              Template Pengingat Pengambilan
            </label>
            <textarea
              rows={2}
              value={form.template_wa_pengingat}
              onChange={(e) => setForm({ ...form, template_wa_pengingat: e.target.value })}
              className="w-full rounded-xl border border-line p-2.5 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-navy px-6 py-3 text-sm font-bold text-white hover:bg-aqua-deep cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </button>
      </form>
    </div>
  );
}
