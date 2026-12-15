import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import app from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { signToken } from '../src/middleware/auth.js';
import { periodeWib, tanggalWib } from '../src/routes/rekap.js';

// Tes integrasi hanya membaca data. Jalankan pada PostgreSQL pengembangan milik sendiri.
let server;
let url;
let token;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port + '/api';
  token = signToken({ id: 1, role: 'KARYAWAN' });
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  await prisma.$disconnect();
});

async function get(path) {
  const response = await fetch(url + path, { headers: { Authorization: 'Bearer ' + token } });
  const data = await response.json();
  assert.equal(response.status, 200, data.message || path);
  return data;
}

test('Pukul 02.00 WIB tanggal 1 masuk hari dan bulan yang baru', () => {
  const jam = new Date('2026-11-30T19:00:00Z');
  assert.equal(tanggalWib(jam), '2026-12-01');
  const hari = periodeWib('daily', undefined, jam);
  assert.equal(hari.start.toISOString(), '2026-11-30T17:00:00.000Z');
  assert.equal(hari.end.toISOString(), '2026-12-01T17:00:00.000Z');
  assert.deepEqual(periodeWib('monthly', undefined, jam).start, hari.start);
});

test('Rekap bulanan tepat untuk bulan 28, 29, 30 dan 31 hari', () => {
  for (const [bulan, hari] of [['2026-02', 28], ['2024-02', 29], ['2026-04', 30], ['2026-12', 31]]) {
    const { start, end } = periodeWib('monthly', bulan);
    assert.equal((end - start) / 86400000, hari);
  }
  assert.equal(periodeWib('daily', '2026-02-29'), null);
});

test('Jumlah per status sama dengan seluruh halaman order, termasuk yang batal', async () => {
  const dashboard = await get('/dashboard/summary');
  const jumlah = { Diterima: 0, Diproses: 0, Selesai: 0, Diambil: 0, Dibatalkan: 0 };
  const ids = new Set();
  let halaman = 1;
  let terakhir;
  do {
    const { data, pagination } = await get('/orders?limit=5&page=' + halaman);
    terakhir = pagination.totalPages;
    for (const order of data) {
      assert.ok(!ids.has(order.id_order), 'Ada order ganda lintas halaman');
      ids.add(order.id_order);
      jumlah[order.status]++;
    }
    halaman++;
  } while (halaman <= terakhir);
  assert.deepEqual(dashboard.status_counts, jumlah);
  assert.equal(dashboard.total_orders, ids.size);
  assert.equal(dashboard.recent_orders.length, Math.min(ids.size, 5));
  assert.equal(dashboard.chart_7_hari.length, 7);
});

test('Jumlah dan nilai order bulanan sama-sama mengecualikan pembatalan', async () => {
  const batal = await prisma.order.findFirst({
    where: { status: 'Dibatalkan' }, select: { tgl_masuk: true },
  });
  const bulan = tanggalWib(batal?.tgl_masuk).slice(0, 7);
  const { start, end } = periodeWib('monthly', bulan);
  const data = await get('/rekap?mode=monthly&month=' + bulan);
  const agregat = await prisma.order.aggregate({
    where: { tgl_masuk: { gte: start, lt: end }, status: { not: 'Dibatalkan' } },
    _count: { id_order: true }, _sum: { total_harga: true },
  });
  assert.equal(data.ringkasan.jumlah_order, agregat._count.id_order);
  assert.equal(data.ringkasan.total_nilai_order.toFixed(2), Number(agregat._sum.total_harga || 0).toFixed(2));
});

test('Uang masuk berdasarkan tanggal bayar dan tunggakan lintas periode cocok', async () => {
  const dashboard = await get('/dashboard/summary');
  const tanggal = tanggalWib(new Date(dashboard.updated_at));
  const harian = await get('/rekap?mode=daily&date=' + tanggal);
  const bulanan = await get('/rekap?mode=monthly&month=' + tanggal.slice(0, 7));
  const { start, end } = periodeWib('daily', tanggal);
  const bayar = await prisma.pembayaran.aggregate({
    where: { tgl_bayar: { gte: start, lt: end } }, _sum: { jumlah_bayar: true },
  });
  assert.equal(dashboard.pendapatan_hari_ini.toFixed(2), Number(bayar._sum.jumlah_bayar || 0).toFixed(2));
  assert.equal(harian.ringkasan.total_uang_masuk, dashboard.pendapatan_hari_ini);
  assert.equal(bulanan.ringkasan.total_uang_masuk, dashboard.pendapatan_bulan_ini);
  assert.equal(harian.ringkasan.total_tunggakan, dashboard.total_tunggakan);
  assert.equal(bulanan.ringkasan.total_tunggakan, dashboard.total_tunggakan);
  assert.ok(harian.tunggakan_list.every(o => o.status !== 'Dibatalkan' && o.sisa_pembayaran > 0));
});

test('Grafik 7 hari WIB dan 5 order terbaru sesuai tanggal masuk', async () => {
  const dashboard = await get('/dashboard/summary');
  const { start } = periodeWib('daily', null, new Date(dashboard.updated_at));
  for (const [i, titik] of dashboard.chart_7_hari.entries()) {
    const awal = new Date(start.getTime() - (6 - i) * 86400000);
    const akhir = new Date(awal.getTime() + 86400000);
    assert.equal(titik.date, tanggalWib(awal));
    assert.equal(titik.count, await prisma.order.count({
      where: { tgl_masuk: { gte: awal, lt: akhir } },
    }));
  }
  assert.equal(dashboard.order_masuk_hari_ini, dashboard.chart_7_hari[6].count);
  const terbaru = await prisma.order.findMany({
    orderBy: [{ tgl_masuk: 'desc' }, { id_order: 'desc' }],
    take: 5, select: { id_order: true },
  });
  assert.deepEqual(dashboard.recent_orders.map(o => o.id_order), terbaru.map(o => o.id_order));
  assert.equal(dashboard.belum_diambil_count, dashboard.status_counts.Selesai);
});

test('Dashboard admin dan rekap hanya dapat diakses karyawan', async () => {
  const pelanggan = signToken({ id: 1, role: 'PELANGGAN' });
  for (const path of ['/dashboard/summary', '/rekap']) {
    const anonim = await fetch(url + path);
    assert.equal(anonim.status, 401);
    const response = await fetch(url + path, { headers: { Authorization: 'Bearer ' + pelanggan } });
    assert.equal(response.status, 403);
  }
});

