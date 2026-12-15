import express from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { DEFAULT_RULES, enrichOrder, toNumber } from '../utils/orderCalculations.js';
import customerDashboardRoutes from './dashboard.customer.js';
import { periodeWib, tanggalWib } from './rekap.js';

const router = express.Router();
router.use(authenticate);
router.use(customerDashboardRoutes);

const SATU_HARI = 86400000;

router.get('/summary', requireRole('KARYAWAN'), async (_req, res, next) => {
try {
const now = new Date();
const hari = periodeWib('daily', null, now);
const bulan = periodeWib('monthly', null, now);
const awalGrafik = hari.start.getTime() - 6 * SATU_HARI;

// Pakai satu snapshot. Rincian layanan dan pelanggan hanya diperlukan untuk 5 order terbaru.
const [orders, terbaru, pembayaran, pengaturan] = await prisma.$transaction([
  prisma.order.findMany({
    select: {
      id_order: true, status: true, tgl_masuk: true, tgl_selesai: true,
      tgl_diambil: true, total_harga: true,
      pembayarans: { select: { jumlah_bayar: true } },
    },
  }),
  prisma.order.findMany({
    take: 5,
    orderBy: [{ tgl_masuk: 'desc' }, { id_order: 'desc' }],
    include: {
      pelanggan: { select: { id_pelanggan: true, nama: true, no_hp: true } },
      detail_orders: { include: { layanan: true } },
      pembayarans: true,
    },
  }),
  prisma.pembayaran.findMany({
    where: { tgl_bayar: { gte: bulan.start, lt: bulan.end } },
    select: { tgl_bayar: true, jumlah_bayar: true },
  }),
  prisma.pengaturan.findUnique({
    where: { id_pengaturan: 1 },
    select: { batas_pengambilan_hari: true, denda_per_hari: true, maks_denda_persen: true },
  }),
], { isolationLevel: 'RepeatableRead' });

const aturan = pengaturan ?? DEFAULT_RULES;
const jumlah = { Diterima: 0, Diproses: 0, Selesai: 0, Diambil: 0, Dibatalkan: 0 };
const grafik = Array.from({ length: 7 }, (_, i) => {
  const day = new Date(awalGrafik + i * SATU_HARI);
  return {
    date: tanggalWib(day),
    label: day.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' }),
    count: 0,
  };
});

let terlambat = 0;
let tunggakan = 0;
for (const order of orders) {
  jumlah[order.status]++;
  const indeks = Math.floor((order.tgl_masuk.getTime() - awalGrafik) / SATU_HARI);
  if (indeks >= 0 && indeks < grafik.length) grafik[indeks].count++;
  // Semua status masuk ke grafik aktivitas. Pembatalan tidak menambah tagihan.
  if (order.status === 'Dibatalkan') continue;
  const hasil = enrichOrder(order, aturan);
  if (order.status === 'Selesai' && hasil.hari_terlambat > 0) terlambat++;
  tunggakan += hasil.sisa_pembayaran;
}

let masukHari = 0;
let masukBulan = 0;
for (const p of pembayaran) {
  const nominal = toNumber(p.jumlah_bayar);
  masukBulan += nominal;
  if (p.tgl_bayar >= hari.start && p.tgl_bayar < hari.end) masukHari += nominal;
}

return res.json({
  total_orders: orders.length,
  status_counts: jumlah,
  order_masuk_hari_ini: grafik[6].count,
  belum_diambil_count: jumlah.Selesai,
  overdue_count: terlambat,
  pendapatan_hari_ini: masukHari,
  pendapatan_bulan_ini: masukBulan,
  total_tunggakan: tunggakan,
  chart_7_hari: grafik,
  recent_orders: terbaru.map((order) => enrichOrder(order, aturan)),
  pengaturan: { ...aturan, denda_per_hari: toNumber(aturan.denda_per_hari) },
  updated_at: now.toISOString(),
});

} catch (err) {
return next(err);
}
});

export default router;