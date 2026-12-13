import { useState } from 'react';
import { CheckCircle2, Lock, MapPin, Phone, User } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { ErrorBanner } from '../../components/StateViews';

export function CustomerProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    nama: user?.nama || '',
    no_hp: user?.no_hp || '',
    alamat: user?.alamat || '',
    password_lama: '',
    password_baru: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const payload = {
        nama: form.nama,
        no_hp: form.no_hp,
        alamat: form.alamat,
      };
      if (form.password_baru) {
        payload.password_lama = form.password_lama;
        payload.password_baru = form.password_baru;
      }
      const res = await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setUser(res.user);
      setForm((prev) => ({ ...prev, password_lama: '', password_baru: '' }));
      setSuccess(res.message || 'Profil berhasil diperbarui.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-display font-semibold text-navy">Profil Saya</h1>
        <p className="text-sm text-muted">
          Perbarui nama, nomor WhatsApp, alamat antar-jemput, atau password akun Anda.
        </p>
      </div>

      <ErrorBanner message={error} />
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-line/70 bg-white/90 p-6 shadow-card space-y-4"
      >
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
            Email (Tidak dapat diubah)
          </label>
          <input
            type="email"
            disabled
            value={user?.email || ''}
            className="w-full rounded-xl border border-line bg-sky px-3.5 py-2.5 text-sm text-muted"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
            Nama Lengkap
          </label>
          <div className="relative">
            <User className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="w-full rounded-xl border border-line bg-soft pl-10 pr-3.5 py-2.5 text-sm focus:border-aqua-deep focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
            Nomor WhatsApp
          </label>
          <div className="relative">
            <Phone className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              required
              value={form.no_hp}
              onChange={(e) => setForm({ ...form, no_hp: e.target.value })}
              className="w-full rounded-xl border border-line bg-soft pl-10 pr-3.5 py-2.5 text-sm focus:border-aqua-deep focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
            Alamat
          </label>
          <div className="relative">
            <MapPin className="h-4 w-4 text-muted absolute left-3.5 top-3" />
            <textarea
              rows={2}
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              className="w-full rounded-xl border border-line bg-soft pl-10 pr-3.5 py-2 text-sm focus:border-aqua-deep focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="border-t border-line/60 pt-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-muted">
            Ubah Password (Opsional)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <Lock className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={form.password_lama}
                onChange={(e) => setForm({ ...form, password_lama: e.target.value })}
                placeholder="Password lama"
                className="w-full rounded-xl border border-line bg-soft pl-10 pr-3.5 py-2.5 text-sm focus:border-aqua-deep focus:bg-white focus:outline-none"
              />
            </div>
            <div className="relative">
              <Lock className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={form.password_baru}
                onChange={(e) => setForm({ ...form, password_baru: e.target.value })}
                placeholder="Password baru (min. 6 karakter)"
                className="w-full rounded-xl border border-line bg-soft pl-10 pr-3.5 py-2.5 text-sm focus:border-aqua-deep focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-navy px-6 py-2.5 text-sm font-bold text-white hover:bg-aqua-deep disabled:opacity-60 transition cursor-pointer"
        >
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </form>
    </div>
  );
}
