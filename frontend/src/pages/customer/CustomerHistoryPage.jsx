import { useEffect, useState } from 'react';                          
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';           
import { formatRupiah, formatTanggal } from '../../utils/format';
import { StatusBadge, PaymentBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/StateViews';

export function CustomerHistoryPage() {
  const [period, setPeriod] = useState('all');
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({
    status: 'riwayat',
    period,
    sort: 'newest',
    page: String(page),
    limit: '8',
  });
  const { data, loading, error, reload } = useFetch(`/orders?${params.toString()}`);

  const orders = data?.data || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  useEffect(() => {
    if (!loading && !error && data && pagination.page === page && page > pagination.totalPages) {
      setPage(pagination.totalPages);
    }
  }, [loading, error, data, page, pagination.page, pagination.totalPages]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold text-navy">Riwayat Pesanan</h1>
          <p className="text-sm text-muted">
            Daftar pesanan yang sudah diambil atau dibatalkan beserta nota transaksi.
          </p>
        </div>

        <select
          value={period}
          onChange={(e) => {
            setPage(1);
            setPeriod(e.target.value);
          }}
          className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-navy shadow-card focus:border-aqua-deep focus:outline-none"
        >
          <option value="all">Semua Periode</option>
          <option value="7d">7 Hari Terakhir</option>
          <option value="30d">30 Hari Terakhir</option>
          <option value="month">Bulan Ini</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={reload} />}

      {loading ? (
        <LoadingSpinner label="Memuat riwayat pesanan..." />
      ) : error ? null : orders.length === 0 ? (
        <EmptyState
          title="Belum ada riwayat pesanan"
          description="Pesanan yang telah Diambil atau Dibatalkan akan muncul di halaman ini."
        />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-line/70 bg-white/90 shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-navy text-left text-white">
                  <th className="px-4 py-3 font-semibold">Kode Order</th>
                  <th className="px-4 py-3 font-semibold">Tanggal Masuk</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Pembayaran</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {orders.map((order) => (
                  <tr key={order.id_order} className="hover:bg-sky/50">
                    <td className="px-4 py-3.5 font-bold text-navy">
                      {order.kode_order}
                    </td>
                    <td className="px-4 py-3.5 text-deep">{formatTanggal(order.tgl_masuk)}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={order.status} order={order} />
                    </td>
                    <td className="px-4 py-3.5">
                      <PaymentBadge status={order.status_pembayaran} />
                    </td>
                    <td className="px-4 py-3.5 font-bold text-navy">
                      {formatRupiah(order.total_tagihan)}
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-2">
                      <Link
                        to={`/app/pesanan/${order.id_order}`}
                        className="rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-navy hover:bg-sky"
                      >
                        Detail
                      </Link>
                      <Link
                        to={`/app/riwayat/${order.id_order}/nota`}
                        className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-1.5 text-xs font-bold text-white hover:bg-aqua-deep"
                      >
                        <FileText className="h-3.5 w-3.5" /> Nota
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-line/60 px-4 py-3 text-xs text-muted">
            <span>
              Halaman {pagination.page} dari {pagination.totalPages} ({pagination.total} riwayat)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 font-semibold disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 font-semibold disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
