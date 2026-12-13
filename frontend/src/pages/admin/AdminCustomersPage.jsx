import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Search, User, X } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { formatRupiah, formatTanggal, formatWhatsAppUrl } from '../../utils/format';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/StateViews';
import { StatusBadge } from '../../components/StatusBadge';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ limit: '50' });
      if (search.trim()) params.set('search', search.trim());
      const res = await apiFetch(`/pelanggan?${params.toString()}`);
      setCustomers(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [search]);

  const openDetail = async (id) => {
    try {
      setDetailLoading(true);
      const res = await apiFetch(`/pelanggan/${id}`);
      setSelectedDetail(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-semibold text-navy">Daftar Pelanggan</h2>
          <p className="text-sm text-muted">
            Data pelanggan, jumlah order, total belanja, serta akses cepat WhatsApp.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, atau no HP..."
            className="w-full rounded-xl border border-line bg-white pl-9 pr-3 py-2 text-sm focus:border-aqua-deep focus:outline-none"
          />
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadCustomers} />}

      {loading ? (
        <LoadingSpinner label="Memuat daftar pelanggan..." />
      ) : customers.length === 0 ? (
        <EmptyState
          title="Pelanggan tidak ditemukan"
          description="Coba ubah kata kunci pencarian."
        />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-line/70 bg-white/90 shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-navy text-left text-white">
                  <th className="px-4 py-3 font-semibold">Pelanggan</th>
                  <th className="px-4 py-3 font-semibold">WhatsApp</th>
                  <th className="px-4 py-3 font-semibold">Alamat</th>
                  <th className="px-4 py-3 font-semibold">Jumlah Order</th>
                  <th className="px-4 py-3 font-semibold">Total Belanja</th>
                  <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {customers.map((c) => (
                  <tr key={c.id_pelanggan} className="hover:bg-sky/50">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-navy">{c.nama}</div>
                      <div className="text-xs text-muted">{c.email}</div>
                    </td>
                    <td className="px-4 py-3.5 text-deep">{c.no_hp}</td>
                    <td className="px-4 py-3.5 text-muted max-w-xs truncate">
                      {c.alamat || '—'}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-navy">{c.jumlah_order}</td>
                    <td className="px-4 py-3.5 font-bold text-aqua-deep">
                      {formatRupiah(c.total_belanja)}
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <a
                        href={formatWhatsAppUrl(c.no_hp, `Halo ${c.nama} dari BUIH Laundry!`)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WA
                      </a>
                      <button
                        type="button"
                        onClick={() => openDetail(c.id_pelanggan)}
                        className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-1 text-xs font-bold text-white hover:bg-aqua-deep cursor-pointer"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {(selectedDetail || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-4">
            {detailLoading ? (
              <LoadingSpinner label="Memuat detail pelanggan..." />
            ) : (
              selectedDetail && (
                <>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-sky text-aqua-deep">
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-lg font-display font-semibold text-navy">
                          {selectedDetail.nama}
                        </h3>
                        <p className="text-xs text-muted">
                          {selectedDetail.email} · {selectedDetail.no_hp}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedDetail(null)}
                      className="text-muted hover:text-deep cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-soft p-3.5 text-sm">
                    <div>
                      <span className="text-xs text-muted">Total Order</span>
                      <div className="font-bold text-navy">
                        {selectedDetail.jumlah_order}
                      </div>
                    </div>
                    <div>
                      <span className="text-xs text-muted">Total Belanja</span>
                      <div className="font-bold text-aqua-deep">
                        {formatRupiah(selectedDetail.total_belanja)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-muted">
                      Riwayat Order Pelanggan
                    </div>
                    {selectedDetail.orders.length === 0 ? (
                      <p className="text-sm text-muted py-4 text-center">Belum ada order.</p>
                    ) : (
                      <div className="divide-y divide-line/70 border border-line rounded-xl">
                        {selectedDetail.orders.map((o) => (
                          <div
                            key={o.id_order}
                            className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                          >
                            <div>
                              <Link
                                to={`/admin/order/${o.id_order}`}
                                className="font-bold text-navy hover:text-aqua-deep"
                              >
                                {o.kode_order}
                              </Link>
                              <div className="text-xs text-muted">
                                {formatTanggal(o.tgl_masuk)}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <StatusBadge status={o.status} />
                              <span className="font-bold text-navy">
                                {formatRupiah(o.total_tagihan)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
