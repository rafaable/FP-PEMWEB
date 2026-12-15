import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  Calendar,
  ClipboardList,
  CreditCard,
  Scale,
  Wallet,
} from 'lucide-react';

import { useFetch } from '../../hooks/useFetch';
import { formatRupiah } from '../../utils/format';
import {
  EmptyState,
  ErrorBanner,
  LoadingSpinner,
} from '../../components/StateViews';

import {
  StatusBadge,
  PaymentBadge,
} from '../../components/StatusBadge';

// Pengaturan zona waktu Indonesia Barat
const zona = 'Asia/Jakarta';

const waktuBayar = new Intl.DateTimeFormat('id-ID', {
  timeZone: zona,
  dateStyle: 'medium',
  timeStyle: 'short',
});

const kartu =
  'rounded-3xl border border-line/70 bg-white/90 p-5 shadow-card';

export function AdminRekapPage() {

  // Mengambil tanggal hari ini berdasarkan WIB
  const [hariIni] = useState(() =>
    new Date().toLocaleDateString('sv-SE', {
      timeZone: zona,
    })
  );

  // State filter rekap
  const [mode, setMode] = useState('daily');
  const [date, setDate] = useState(hariIni);
  const [month, setMonth] = useState(hariIni.slice(0, 7));

  const harian = mode === 'daily';
  const pilihan = harian ? date : month;

  // Membentuk parameter untuk API backend
  const params = new URLSearchParams(
    harian ? { mode, date } : { mode, month }
  );

  return (
    <div className="space-y-6">

      {/* Header halaman rekap */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h2 className="text-2xl font-display font-semibold text-navy">
            Rekap &amp; Laporan Operasional
          </h2>

          <p className="text-sm text-muted">
            Order mengikuti tanggal masuk. Pembayaran mengikuti
            tanggal bayar (WIB).
          </p>
        </div>

        {/* Filter harian dan bulanan */}
        <div className="flex flex-wrap items-center gap-3">

          <div className="rounded-xl border border-line bg-white p-1">

            {['daily', 'monthly'].map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={mode === id}
                onClick={() => setMode(id)}
                className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
                  mode === id
                    ? 'bg-navy text-white'
                    : 'text-deep'
                }`}
              >
                {id === 'daily' ? 'Harian' : 'Bulanan'}
              </button>
            ))}

          </div>

          {/* Input tanggal dan bulan */}
          <label className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">

            <Calendar className="h-4 w-4 text-aqua-deep" />

            <input
              key={mode}
              type={harian ? 'date' : 'month'}
              aria-label={
                harian ? 'Tanggal rekap' : 'Bulan rekap'
              }
              value={pilihan}
              onChange={(e) =>
                harian
                  ? setDate(e.target.value)
                  : setMonth(e.target.value)
              }
              className="text-sm font-bold text-navy"
            />

          </label>
        </div>
      </div>

      {/* Menampilkan hasil rekap */}
      {pilihan ? (
        <HasilRekap
          key={params.toString()}
          params={params}
        />
      ) : (
        <p role="status">
          Pilih {harian ? 'tanggal' : 'bulan'} untuk melihat rekap.
        </p>
      )}

    </div>
  );
}

// Komponen untuk mengambil dan menampilkan data rekap
function HasilRekap({ params }) {

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(`/rekap?${params}`);

  // Kondisi ketika data sedang dimuat
  if (loading) {
    return (
      <LoadingSpinner label="Menghitung rekap..." />
    );
  }

  // Kondisi ketika pengambilan data gagal
  if (error) {
    return (
      <ErrorBanner
        message={error}
        onRetry={reload}
      />
    );
  }

  if (!data) return null;

  const {
    ringkasan: r,
    pembayaran_list,
    tunggakan_list,
  } = data;

  return (
    <>

      {/* Ringkasan rekap */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {/* Uang masuk */}
        <Kartu
          icon={Wallet}
          judul="Uang Masuk"
          warna="text-aqua-deep"
        >
          {formatRupiah(r.total_uang_masuk)}
        </Kartu>

        {/* Jumlah dan nilai order */}
        <Kartu
          icon={ClipboardList}
          judul="Order (tanpa pembatalan)"
        >
          {r.jumlah_order}

          <p className="mt-1 text-sm text-muted">
            Nilai Order {formatRupiah(r.total_nilai_order)}
          </p>
        </Kartu>

        {/* Volume cucian */}
        <Kartu
          icon={Scale}
          judul="Volume Cucian"
        >
          {r.total_kiloan_kg.toLocaleString('id-ID')} kg
          {' · '}
          {r.total_satuan_pcs} pcs
        </Kartu>

        {/* Total tunggakan */}
        <Kartu
          icon={Banknote}
          judul="Tunggakan Semua Periode"
          warna="text-rose-600"
        >
          {formatRupiah(r.total_tunggakan)}
        </Kartu>

      </div>

      {/* Ringkasan metode pembayaran */}
      <div className="grid gap-4 md:grid-cols-3">

        {['Tunai', 'QRIS', 'Transfer'].map((metode) => (
          <Kartu
            key={metode}
            icon={CreditCard}
            judul={metode}
          >
            {formatRupiah(r.metode_totals[metode] ?? 0)}
          </Kartu>
        ))}

      </div>

      {/* Tabel daftar pembayaran */}
      <Tabel
        judul="Daftar Pembayaran Masuk"
        kolom={[
          'Waktu',
          'Kode Order',
          'Pelanggan',
          'Metode',
          'Nominal',
        ]}
        kosong="Belum ada pembayaran pada periode ini"
      >

        {pembayaran_list.map((p) => (
          <tr
            key={p.id_pembayaran}
            className="hover:bg-sky/50"
          >

            <td>
              {waktuBayar.format(new Date(p.tgl_bayar))} WIB
            </td>

            <td>
              <Link
                className="font-bold text-navy hover:underline"
                to={`/admin/order/${p.id_order}`}
              >
                {p.kode_order}
              </Link>
            </td>

            <td>{p.nama_pelanggan}</td>

            <td>{p.metode}</td>

            <td className="font-bold text-emerald-700">
              {formatRupiah(p.jumlah_bayar)}
            </td>

          </tr>
        ))}

      </Tabel>

      {/* Tabel daftar tunggakan */}
      <Tabel
        judul="Tunggakan Semua Periode"
        kolom={[
          'Kode Order',
          'Pelanggan',
          'Status Order',
          'Pembayaran',
          'Sisa Tagihan',
          'Aksi',
        ]}
        kosong="Tidak ada tunggakan"
      >

        {tunggakan_list.map((o) => (
          <tr
            key={o.id_order}
            className="hover:bg-sky/50"
          >

            <td className="font-bold text-navy">
              {o.kode_order}
            </td>

            <td>{o.pelanggan?.nama}</td>

            <td>
              <StatusBadge status={o.status} />
            </td>

            <td>
              <PaymentBadge status={o.status_pembayaran} />
            </td>

            <td className="font-bold text-rose-600">
              {formatRupiah(o.sisa_pembayaran)}
            </td>

            <td>
              <Link
                className="rounded-lg bg-navy px-3 py-2 text-xs font-bold text-white"
                to={`/admin/order/${o.id_order}`}
              >
                Tagih / Bayar
              </Link>
            </td>

          </tr>
        ))}

      </Tabel>

    </>
  );
}

// Komponen kartu ringkasan
function Kartu({
  icon: Icon,
  judul,
  warna = 'text-navy',
  children,
}) {
  return (
    <div className={kartu}>

      <div className="flex items-center gap-2 text-xs font-bold text-muted">

        <Icon className="h-4 w-4 text-aqua-deep" />

        {judul}

      </div>

      <div
        className={`mt-2 break-words text-xl font-display font-semibold ${warna}`}
      >
        {children}
      </div>

    </div>
  );
}

// Komponen tabel pembayaran dan tunggakan
function Tabel({
  judul,
  kolom,
  kosong,
  children,
}) {
  return (
    <section className={kartu}>

      <h3 className="mb-3 font-display font-semibold text-navy">
        {judul} ({children.length})
      </h3>

      {children.length === 0 ? (

        <EmptyState
          title={kosong}
          description=""
        />

      ) : (

        <div className="overflow-x-auto">

          <table className="w-full whitespace-nowrap text-left text-sm [&_td]:p-3">

            <thead className="bg-navy text-white">

              <tr>
                {kolom.map((nama) => (
                  <th
                    key={nama}
                    scope="col"
                    className="p-3"
                  >
                    {nama}
                  </th>
                ))}
              </tr>

            </thead>

            <tbody className="divide-y divide-line/70">
              {children}
            </tbody>

          </table>

        </div>
      )}

    </section>
  );
}