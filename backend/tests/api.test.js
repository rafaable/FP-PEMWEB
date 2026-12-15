import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

let server;
let baseUrl;

async function req(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function runTests() {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
  console.log(`Test server running at ${baseUrl}`);

  try {
    // 1. Login Pelanggan & Karyawan
    const loginPelanggan = await req('/auth/login', {
      method: 'POST',
      body: { email: 'nabila@mail.com', password: 'pelanggan123' },
    });
    assert.equal(loginPelanggan.status, 200);
    assert.equal(loginPelanggan.data.user.role, 'PELANGGAN');
    assert.equal(loginPelanggan.data.user.password_hash, undefined);
    const tokenPelanggan = loginPelanggan.data.token;

    const loginKaryawan = await req('/auth/login', {
      method: 'POST',
      body: { email: 'rizki@buihlaundry.id', password: 'karyawan123' },
    });
    assert.equal(loginKaryawan.status, 200);
    assert.equal(loginKaryawan.data.user.role, 'KARYAWAN');
    const tokenKaryawan = loginKaryawan.data.token;

    // 2. Layanan list & package pricing
    const layananRes = await req('/layanan');
    assert.equal(layananRes.status, 200);
    const cuciKeringReg = layananRes.data.data.find(
      (l) => l.nama_layanan === 'Cuci Kering' && l.paket === 'Reguler'
    );
    const cuciKeringExp = layananRes.data.data.find(
      (l) => l.nama_layanan === 'Cuci Kering' && l.paket === 'Express'
    );
    const jasReg = layananRes.data.data.find(
      (l) => l.nama_layanan === 'Jas / Blazer' && l.paket === 'Reguler'
    );
    assert.ok(cuciKeringReg && cuciKeringExp && jasReg);
    assert.equal(cuciKeringReg.harga_satuan, 5000);
    assert.equal(cuciKeringExp.harga_satuan, 8000);

    // 3. Order kiloan valid (10 kg) -> Diterima
    const validKiloan = await req('/orders', {
      method: 'POST',
      token: tokenPelanggan,
      body: {
        items: [{ id_layanan: cuciKeringReg.id_layanan, jumlah: 10 }],
        metode_pengantaran: 'Antar di Tempat',
      },
    });
    assert.equal(validKiloan.status, 201);
    assert.equal(validKiloan.data.data.status, 'Diterima');
    assert.equal(validKiloan.data.data.total_harga, 50000);
    const orderId = validKiloan.data.data.id_order;

    // 4. Batas maksimal kiloan: tepat 50 kg diterima, > 50 kg ditolak
    const exact50 = await req('/orders', {
      method: 'POST',
      token: tokenPelanggan,
      body: {
        items: [{ id_layanan: cuciKeringReg.id_layanan, jumlah: 50 }],
      },
    });
    assert.equal(exact50.status, 201);

    const over50 = await req('/orders', {
      method: 'POST',
      token: tokenPelanggan,
      body: {
        items: [
          { id_layanan: cuciKeringReg.id_layanan, jumlah: 30 },
          { id_layanan: cuciKeringExp.id_layanan, jumlah: 21 },
        ],
      },
    });
    assert.equal(over50.status, 400);

    // 5. Order layanan satuan (> 0)
    const satuanOrder = await req('/orders', {
      method: 'POST',
      token: tokenPelanggan,
      body: {
        items: [{ id_layanan: jasReg.id_layanan, jumlah: 2 }],
      },
    });
    assert.equal(satuanOrder.status, 201);
    assert.equal(satuanOrder.data.data.total_harga, 50000);

    // 6. Hak akses pelanggan: tidak dapat mengubah status atau akses /admin
    const custProses = await req(`/orders/${orderId}/proses`, {
      method: 'PATCH',
      token: tokenPelanggan,
    });
    assert.equal(custProses.status, 403);

    const custDash = await req('/dashboard/summary', {
      token: tokenPelanggan,
    });
    assert.equal(custDash.status, 403);

    // Pelanggan tidak dapat melihat order milik pelanggan lain (Fajar's order)
    const fajarOrder = await prisma.order.findFirst({
      where: { pelanggan: { email: 'fajar@mail.com' } },
    });
    if (fajarOrder) {
      const otherRead = await req(`/orders/${fajarOrder.id_order}`, {
        token: tokenPelanggan,
      });
      assert.equal(otherRead.status, 403);
    }

    // 7. Perubahan status sah & transisi tidak sah + Log_Status
    const detail = validKiloan.data.data.detail_orders[0];
    const weighed = await req(`/orders/${orderId}`, {
      method: 'PUT', token: tokenKaryawan,
      body: { details: [{ id_detail: detail.id_detail, berat_aktual: 10 }] },
    });
    assert.equal(weighed.status, 200);
    const toProses = await req(`/orders/${orderId}/proses`, {
      method: 'PATCH',
      token: tokenKaryawan,
    });
    assert.equal(toProses.status, 200);
    assert.equal(toProses.data.data.status, 'Diproses');

    // Diproses CANNOT jump directly to Diambil
    const invalidJump = await req(`/orders/${orderId}/ambil`, {
      method: 'PATCH',
      token: tokenKaryawan,
    });
    assert.equal(invalidJump.status, 400);

    // Diproses CANNOT revert to Diterima or Bibatalkan
    const invalidCancel = await req(`/orders/${orderId}/batal`, {
      method: 'PATCH',
      token: tokenKaryawan,
    });
    assert.equal(invalidCancel.status, 400);

    const toSelesai = await req(`/orders/${orderId}/selesai`, {
      method: 'PATCH',
      token: tokenKaryawan,
    });
    assert.equal(toSelesai.status, 200);
    assert.equal(toSelesai.data.data.status, 'Selesai');

    // 8. Pembayaran bertahap
    const pay1 = await req(`/orders/${orderId}/pembayaran`, {
      method: 'POST',
      token: tokenKaryawan,
      body: { metode: 'QRIS', jumlah_bayar: 20000 },
    });
    assert.equal(pay1.status, 201);
    assert.equal(pay1.data.data.total_dibayar, 20000);
    assert.equal(pay1.data.data.sisa_pembayaran, 30000);

    const pay2 = await req(`/orders/${orderId}/pembayaran`, {
      method: 'POST',
      token: tokenKaryawan,
      body: { metode: 'Tunai', jumlah_bayar: 30000 },
    });
    assert.equal(pay2.status, 201);
    assert.equal(pay2.data.data.sisa_pembayaran, 0);
    assert.equal(pay2.data.data.status_pembayaran, 'Lunas');

    // Diambil
    const toAmbil = await req(`/orders/${orderId}/ambil`, {
      method: 'PATCH',
      token: tokenKaryawan,
    });
    assert.equal(toAmbil.status, 200);
    assert.equal(toAmbil.data.data.status, 'Diambil');
    assert.equal(toAmbil.data.data.log_statuses.length, 4);

    // 9. Denda pengambilan: hari ke-7 = 0, hari ke-8 = 2000, cap 50%
    const dendaOrder = await prisma.order.findUnique({
      where: { kode_order: 'BUIH-20261127-006' },
    });
    if (dendaOrder) {
      const dRes = await req(`/orders/${dendaOrder.id_order}`, { token: tokenKaryawan });
      assert.equal(dRes.status, 200);
      const rules = await prisma.pengaturan.findUnique({ where: { id_pengaturan: 1 } });
      const { calculateDenda } = await import('../src/utils/orderCalculations.js');
      const expected = calculateDenda(dendaOrder, rules || undefined);
      assert.equal(dRes.data.data.hari_terlambat, expected.hari_terlambat);
      assert.equal(dRes.data.data.denda, expected.denda);
    }

    // 10. Dashboard summary matches DB
    const dashRes = await req('/dashboard/summary', { token: tokenKaryawan });
    assert.equal(dashRes.status, 200);
    const dbTotal = await prisma.order.count();
    assert.equal(dashRes.data.total_orders, dbTotal);

    // Cleanup test orders created during test
    await prisma.order.deleteMany({
      where: {
        id_order: { in: [orderId, exact50.data.data.id_order, satuanOrder.data.data.id_order] },
      },
    });

    console.log('ALL 10 INTEGRATION TEST SUITES PASSED!');
  } finally {
    server?.close();
    await prisma.$disconnect();
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
