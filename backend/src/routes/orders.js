import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { enrichOrder, generateOrderCodes, toNumber } from '../utils/orderCalculations.js';

const router = express.Router();

const ORDER_INCLUDE = {
  pelanggan: {
    select: {
      id_pelanggan: true,
      nama: true,
      email: true,
      no_hp: true,
      alamat: true,
    },
  },
  karyawan: {
    select: {
      id_karyawan: true,
      nama: true,
      jabatan: true,
    },
  },
  detail_orders: {
    include: { layanan: true },
    orderBy: { id_detail: 'asc' },
  },
  pembayarans: {
    orderBy: { tgl_bayar: 'asc' },
  },
  log_statuses: {
    include: {
      karyawan: {
        select: { id_karyawan: true, nama: true, jabatan: true },
      },
    },
    orderBy: { waktu_ubah: 'asc' },
  },
};

async function findOrderByParam(param) {
  const numericId = Number(param);
  if (!Number.isNaN(numericId) && Number.isInteger(numericId) && String(numericId) === String(param).trim()) {
    return prisma.order.findUnique({
      where: { id_order: numericId },
      include: ORDER_INCLUDE,
    });
  }
  return prisma.order.findUnique({
    where: { kode_order: String(param).trim() },
    include: ORDER_INCLUDE,
  });
}

function getPeriodRange(period) {
  if (!period || period === 'all') return null;
  const now = new Date();
  if (period === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    return { gte: start };
  }
  if (period === '7d') {
    return { gte: new Date(now.getTime() - 7 * 86400 * 1000) };
  }
  if (period === '30d') {
    return { gte: new Date(now.getTime() - 30 * 86400 * 1000) };
  }
  if (period === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return { gte: start };
  }
  return null;
}

router.use(authenticate);

// GET /api/orders
router.get('/', async (req, res, next) => {
  try {
    const {
      search = '',
      status = '',
      payment_status = '',
      period = 'all',
      sort = 'newest',
      page = '1',
      limit = '10',
      id_pelanggan,
    } = req.query;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));

    const baseScopeWhere = {};
    if (req.user.role === 'PELANGGAN') {
      baseScopeWhere.id_pelanggan = req.user.id;
    } else if (id_pelanggan) {
      baseScopeWhere.id_pelanggan = Number(id_pelanggan);
    }

    const where = { ...baseScopeWhere };

    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { kode_order: { contains: q, mode: 'insensitive' } },
        { kode_pengambilan: { contains: q, mode: 'insensitive' } },
        { pelanggan: { nama: { contains: q, mode: 'insensitive' } } },
        { pelanggan: { no_hp: { contains: q, mode: 'insensitive' } } },
      ];
    }

    if (status && status !== 'all') {
      if (status === 'aktif') {
        where.status = { in: ['Diterima', 'Diproses', 'Selesai'] };
      } else if (status === 'riwayat') {
        where.status = { in: ['Diambil', 'Dibatalkan'] };
      } else if (['Diterima', 'Diproses', 'Selesai', 'Diambil', 'Dibatalkan'].includes(status)) {
        where.status = status;
      }
    }

    const periodFilter = getPeriodRange(period);
    if (periodFilter) {
      where.tgl_masuk = periodFilter;
    }

    let orderBy = { tgl_masuk: 'desc' };
    if (sort === 'oldest') orderBy = { tgl_masuk: 'asc' };
    else if (sort === 'total_desc') orderBy = { total_harga: 'desc' };
    else if (sort === 'total_asc') orderBy = { total_harga: 'asc' };
    else if (sort === 'selesai_asc') orderBy = { estimasi_selesai: 'asc' };

    const [pengaturan, statusGroups] = await Promise.all([
      prisma.pengaturan.findUnique({ where: { id_pengaturan: 1 } }),
      prisma.order.groupBy({
        by: ['status'],
        where: baseScopeWhere,
        _count: { id_order: true },
      }),
    ]);

    const statusCounts = {
      Diterima: 0,
      Diproses: 0,
      Selesai: 0,
      Diambil: 0,
      Dibatalkan: 0,
    };
    for (const g of statusGroups) {
      statusCounts[g.status] = g._count.id_order;
    }

    // If payment_status filter is requested, filter accurately after computing denda & payments
    if (payment_status && payment_status !== 'all') {
      const allMatched = await prisma.order.findMany({
        where,
        orderBy,
        include: ORDER_INCLUDE,
      });

      const enriched = allMatched.map((o) => enrichOrder(o, pengaturan || undefined));
      const filtered = enriched.filter((o) => {
        if (payment_status === 'Belum Lunas') {
          return o.status_pembayaran === 'Belum Bayar' || o.status_pembayaran === 'Sebagian';
        }
        return o.status_pembayaran === payment_status;
      });

      const total = filtered.length;
      const start = (pageNum - 1) * limitNum;
      const paginated = filtered.slice(start, start + limitNum);

      return res.json({
        data: paginated,
        status_counts: statusCounts,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.max(1, Math.ceil(total / limitNum)),
        },
      });
    }

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        include: ORDER_INCLUDE,
      }),
    ]);

    const data = orders.map((o) => enrichOrder(o, pengaturan || undefined));

    return res.json({
      data,
      status_counts: statusCounts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/orders
router.post('/', async (req, res, next) => {
  try {
    const {
      items,
      catatan,
      metode_pengantaran = 'Antar di Tempat',
      alamat_jemput,
      id_pelanggan: bodyIdPelanggan,
      pelanggan_baru,
      pembayaran_awal,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Pilih minimal satu layanan untuk membuat order.' });
    }
    if (items.some((i) => !i || typeof i !== 'object')) {
      return res.status(400).json({ message: 'Format item layanan tidak valid.' });
    }

    if (!['Antar di Tempat', 'Antar-Jemput'].includes(metode_pengantaran)) {
      return res.status(400).json({ message: 'Metode pengantaran tidak valid.' });
    }

    // Validate items shape & fetch layanan from DB
    const layananIds = [...new Set(items.map((i) => Number(i.id_layanan)).filter((id) => !Number.isNaN(id)))];
    if (layananIds.length === 0) {
      return res.status(400).json({ message: 'Layanan tidak valid.' });
    }

    const layananRows = await prisma.layanan.findMany({
      where: {
        id_layanan: { in: layananIds },
        status_aktif: true,
      },
    });
    const layananMap = new Map(layananRows.map((l) => [l.id_layanan, l]));

    let totalKiloan = 0;
    let hasKiloan = false;
    let maxEstimasiJam = 0;
    let totalHarga = 0;
    const preparedDetails = [];

    for (const item of items) {
      const idLayanan = Number(item.id_layanan);
      const layanan = layananMap.get(idLayanan);
      if (!layanan) {
        return res.status(400).json({
          message: `Layanan dengan ID ${item.id_layanan} tidak ditemukan atau sedang nonaktif.`,
        });
      }

      const jumlah = Number(item.jumlah);
      if (Number.isNaN(jumlah) || jumlah <= 0) {
        return res.status(400).json({
          message: `Jumlah untuk layanan ${layanan.nama_layanan} harus lebih dari 0.`,
        });
      }

      if (layanan.tipe_layanan === 'Kiloan') {
        hasKiloan = true;
        totalKiloan += jumlah;
      } else if (!Number.isInteger(jumlah)) {
        return res.status(400).json({
          message: `Jumlah layanan satuan ${layanan.nama_layanan} harus berupa bilangan bulat.`,
        });
      }

      const hargaSatuan = toNumber(layanan.harga_satuan);
      const subtotal = Math.round(jumlah * hargaSatuan);
      totalHarga += subtotal;

      if (layanan.estimasi_jam > maxEstimasiJam) {
        maxEstimasiJam = layanan.estimasi_jam;
      }

      preparedDetails.push({
        id_layanan: layanan.id_layanan,
        jumlah,
        berat_aktual:
          req.user.role === 'KARYAWAN' && layanan.tipe_layanan === 'Kiloan' && item.berat_aktual
            ? Number(item.berat_aktual)
            : null,
        harga_satuan_saat_order: hargaSatuan,
        subtotal,
      });
    }

    if (hasKiloan) {
      if (totalKiloan < 1) {
        return res.status(400).json({
          message: 'Minimal total berat layanan kiloan dalam satu order adalah 1 kg.',
        });
      }
      if (totalKiloan > 50) {
        return res.status(400).json({
          message: `Total layanan kiloan (${totalKiloan} kg) melebihi batas maksimal 50 kg per order.`,
        });
      }
    }

    // Determine target pelanggan
    let targetPelangganId = req.user.role === 'PELANGGAN' ? req.user.id : Number(bodyIdPelanggan);

    if (req.user.role === 'KARYAWAN') {
      if (!targetPelangganId && !pelanggan_baru) {
        return res.status(400).json({
          message: 'Pilih pelanggan yang terdaftar atau isi data pelanggan baru.',
        });
      }
      if (pelanggan_baru && !targetPelangganId) {
        if (!pelanggan_baru.nama || !pelanggan_baru.no_hp) {
          return res.status(400).json({
            message: 'Nama dan nomor WhatsApp pelanggan baru wajib diisi.',
          });
        }
      }
    }

    const [pengaturan, walkinPasswordHash] = await Promise.all([
      prisma.pengaturan.findUnique({ where: { id_pengaturan: 1 } }),
      req.user.role === 'KARYAWAN' && !targetPelangganId && pelanggan_baru
        ? bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10)
        : Promise.resolve(null),
    ]);

    const createdOrder = await prisma.$transaction(
      async (tx) => {
        if (req.user.role === 'KARYAWAN' && !targetPelangganId && pelanggan_baru) {
          const emailNew = pelanggan_baru.email
            ? String(pelanggan_baru.email).trim().toLowerCase()
            : `walkin.${Date.now()}@buih.local`;
          const existingP = await tx.pelanggan.findUnique({ where: { email: emailNew } });
          if (existingP) {
            targetPelangganId = existingP.id_pelanggan;
          } else {
            const createdP = await tx.pelanggan.create({
              data: {
                nama: String(pelanggan_baru.nama).trim(),
                email: emailNew,
                no_hp: String(pelanggan_baru.no_hp).trim(),
                alamat: pelanggan_baru.alamat ? String(pelanggan_baru.alamat).trim() : '',
                password_hash: walkinPasswordHash,
              },
            });
            targetPelangganId = createdP.id_pelanggan;
          }
        } else {
          const pelangganExists = await tx.pelanggan.findUnique({
            where: { id_pelanggan: targetPelangganId },
          });
          if (!pelangganExists) {
            const err = new Error('Pelanggan tidak ditemukan.');
            err.statusCode = 404;
            throw err;
          }
        }

        const orderCount = await tx.order.count();
        const { kode_order, kode_pengambilan } = generateOrderCodes(orderCount + 1);
        const tglMasuk = new Date();
        const estimasiSelesai = new Date(tglMasuk.getTime() + (maxEstimasiJam || 24) * 3600 * 1000);

        const orderData = {
          kode_order,
          kode_pengambilan,
          id_pelanggan: targetPelangganId,
          id_karyawan: req.user.role === 'KARYAWAN' ? req.user.id : null,
          metode_pengantaran,
          alamat_jemput:
            metode_pengantaran === 'Antar-Jemput' && alamat_jemput
              ? String(alamat_jemput).trim()
              : null,
          tgl_masuk: tglMasuk,
          estimasi_selesai: estimasiSelesai,
          status: 'Diterima',
          total_harga: totalHarga,
          catatan: catatan ? String(catatan).trim() : null,
          detail_orders: {
            create: preparedDetails,
          },
          log_statuses: {
            create: [
              {
                id_karyawan: req.user.role === 'KARYAWAN' ? req.user.id : null,
                status_lama: '-',
                status_baru: 'Diterima',
                waktu_ubah: tglMasuk,
                keterangan:
                  req.user.role === 'KARYAWAN'
                    ? 'Order walk-in dicatat oleh karyawan'
                    : 'Order dibuat oleh pelanggan',
              },
            ],
          },
        };

        if (
          req.user.role === 'KARYAWAN' &&
          pembayaran_awal &&
          Number(pembayaran_awal.jumlah_bayar) > 0
        ) {
          const metode = pembayaran_awal.metode || 'Tunai';
          if (!['Tunai', 'QRIS', 'Transfer'].includes(metode)) {
            const err = new Error('Metode pembayaran awal tidak valid.');
            err.statusCode = 400;
            throw err;
          }
          const bayar = Number(pembayaran_awal.jumlah_bayar);
          if (bayar > totalHarga) {
            const err = new Error('Jumlah pembayaran awal tidak boleh melebihi total tagihan.');
            err.statusCode = 400;
            throw err;
          }
          orderData.pembayarans = {
            create: [
              {
                metode,
                jumlah_bayar: bayar,
                tgl_bayar: tglMasuk,
                catatan: 'Pembayaran saat order masuk',
              },
            ],
          };
        }

        return tx.order.create({
          data: orderData,
          include: ORDER_INCLUDE,
        });
      },
      { maxWait: 15000, timeout: 30000 }
    );

    return res.status(201).json({
      message: 'Order berhasil dibuat.',
      data: enrichOrder(createdOrder, pengaturan || undefined),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders/:id
router.get('/:id', async (req, res, next) => {
  try {
    const order = await findOrderByParam(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order tidak ditemukan.' });
    }

    if (req.user.role === 'PELANGGAN' && order.id_pelanggan !== req.user.id) {
      return res.status(403).json({ message: 'Anda tidak berhak mengakses order pelanggan lain.' });
    }

    const pengaturan = await prisma.pengaturan.findUnique({ where: { id_pengaturan: 1 } });

    return res.json({
      data: enrichOrder(order, pengaturan || undefined),
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/orders/:id (Employee updates actual weight / notes)
router.put('/:id', requireRole('KARYAWAN'), async (req, res, next) => {
  try {
    const order = await findOrderByParam(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order tidak ditemukan.' });
    }

    if (!['Diterima', 'Diproses'].includes(order.status)) {
      return res.status(400).json({
        message: 'Berat aktual dan rincian order hanya dapat diperbarui saat status Diterima atau Diproses.',
      });
    }

    const { details, catatan, metode_pengantaran } = req.body;
    const pengaturan = await prisma.pengaturan.findUnique({ where: { id_pengaturan: 1 } });

    const updated = await prisma.$transaction(async (tx) => {
      if (Array.isArray(details) && details.length > 0) {
        const detailMap = new Map(order.detail_orders.map((d) => [d.id_detail, d]));
        let totalKiloan = 0;
        let hasKiloan = false;

        // Calculate new weights and check 50kg limit across all kiloan details
        const updates = [];
        for (const d of order.detail_orders) {
          const incoming = details.find((x) => Number(x.id_detail) === d.id_detail);
          let effectiveWeightOrQty = toNumber(d.berat_aktual ?? d.jumlah);

          if (incoming) {
            if (d.layanan.tipe_layanan === 'Kiloan') {
              const berat = Number(incoming.berat_aktual);
              if (Number.isNaN(berat) || berat <= 0) {
                const err = new Error(`Berat aktual untuk ${d.layanan.nama_layanan} harus lebih dari 0.`);
                err.statusCode = 400;
                throw err;
              }
              effectiveWeightOrQty = berat;
              const newSubtotal = Math.round(berat * toNumber(d.harga_satuan_saat_order));
              updates.push({
                id_detail: d.id_detail,
                berat_aktual: berat,
                subtotal: newSubtotal,
              });
            }
          }

          if (d.layanan.tipe_layanan === 'Kiloan') {
            hasKiloan = true;
            totalKiloan += effectiveWeightOrQty;
          }
        }

        if (hasKiloan) {
          if (totalKiloan < 1) {
            const err = new Error('Minimal total berat layanan kiloan adalah 1 kg.');
            err.statusCode = 400;
            throw err;
          }
          if (totalKiloan > 50) {
            const err = new Error(`Total berat aktual kiloan (${totalKiloan} kg) melebihi batas maksimal 50 kg.`);
            err.statusCode = 400;
            throw err;
          }
        }

        for (const u of updates) {
          if (detailMap.has(u.id_detail)) {
            await tx.detailOrder.update({
              where: { id_detail: u.id_detail },
              data: {
                berat_aktual: u.berat_aktual,
                subtotal: u.subtotal,
              },
            });
          }
        }
      }

      const latestDetails = await tx.detailOrder.findMany({
        where: { id_order: order.id_order },
      });
      const newTotal = latestDetails.reduce((sum, item) => sum + toNumber(item.subtotal), 0);

      return tx.order.update({
        where: { id_order: order.id_order },
        data: {
          total_harga: newTotal,
          catatan: catatan !== undefined ? String(catatan).trim() : order.catatan,
          metode_pengantaran:
            metode_pengantaran && ['Antar di Tempat', 'Antar-Jemput'].includes(metode_pengantaran)
              ? metode_pengantaran
              : order.metode_pengantaran,
          id_karyawan: order.id_karyawan ?? req.user.id,
        },
        include: ORDER_INCLUDE,
      });
    }, { maxWait: 15000, timeout: 30000 });

    return res.json({
      message: 'Data order dan penimbangan berhasil diperbarui.',
      data: enrichOrder(updated, pengaturan || undefined),
    });
  } catch (err) {
    return next(err);
  }
});

async function transitionOrderStatus({ req, expectedFrom, nextStatus, keteranganDefault, extraData = {}, payment }) {
  const existing = await findOrderByParam(req.params.id);
  if (!existing) {
    const err = new Error('Order tidak ditemukan.');
    err.statusCode = 404;
    throw err;
  }

  if (existing.status !== expectedFrom) {
    const err = new Error(
      `Transisi status tidak sah: order berstatus "${existing.status}" tidak dapat diubah menjadi "${nextStatus}".`
    );
    err.statusCode = 400;
    throw err;
  }

  const pengaturan = await prisma.pengaturan.findUnique({ where: { id_pengaturan: 1 } });

  const updated = await prisma.$transaction(async (tx) => {
    const resUpdate = await tx.order.updateMany({
      where: {
        id_order: existing.id_order,
        status: expectedFrom,
      },
      data: {
        status: nextStatus,
        id_karyawan: req.user.id,
        ...extraData,
      },
    });

    if (resUpdate.count === 0) {
      const err = new Error('Status order sudah berubah oleh proses lain.');
      err.statusCode = 409;
      throw err;
    }

    await tx.logStatus.create({
      data: {
        id_order: existing.id_order,
        id_karyawan: req.user.id,
        status_lama: expectedFrom,
        status_baru: nextStatus,
        waktu_ubah: new Date(),
        keterangan: req.body?.keterangan ? String(req.body.keterangan).trim() : keteranganDefault,
      },
    });

    if (payment && Number(payment.jumlah_bayar) > 0) {
      const metode = payment.metode || 'Tunai';
      if (!['Tunai', 'QRIS', 'Transfer'].includes(metode)) {
        const err = new Error('Metode pembayaran harus Tunai, QRIS, atau Transfer.');
        err.statusCode = 400;
        throw err;
      }

      const freshForPay = await tx.order.findUnique({
        where: { id_order: existing.id_order },
        include: { pembayarans: true },
      });
      const enriched = enrichOrder(freshForPay, pengaturan || undefined);
      const jumlahBayar = Number(payment.jumlah_bayar);
      if (jumlahBayar > enriched.sisa_pembayaran) {
        const err = new Error(
          `Jumlah pembayaran (Rp${jumlahBayar.toLocaleString('id-ID')}) melebihi sisa tagihan (Rp${enriched.sisa_pembayaran.toLocaleString('id-ID')}).`
        );
        err.statusCode = 400;
        throw err;
      }

      await tx.pembayaran.create({
        data: {
          id_order: existing.id_order,
          metode,
          jumlah_bayar: jumlahBayar,
          tgl_bayar: new Date(),
          catatan: payment.catatan ? String(payment.catatan).trim() : 'Pembayaran saat pengambilan',
        },
      });
    }

    return tx.order.findUnique({
      where: { id_order: existing.id_order },
      include: ORDER_INCLUDE,
    });
  }, { maxWait: 15000, timeout: 30000 });

  return enrichOrder(updated, pengaturan || undefined);
}

// PATCH /api/orders/:id/proses
router.patch('/:id/proses', requireRole('KARYAWAN'), async (req, res, next) => {
  try {
    const data = await transitionOrderStatus({
      req,
      expectedFrom: 'Diterima',
      nextStatus: 'Diproses',
      keteranganDefault: 'Karyawan memulai pengerjaan cucian',
    });
    return res.json({ message: 'Status order diubah menjadi Diproses.', data });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/orders/:id/selesai
router.patch('/:id/selesai', requireRole('KARYAWAN'), async (req, res, next) => {
  try {
    const data = await transitionOrderStatus({
      req,
      expectedFrom: 'Diproses',
      nextStatus: 'Selesai',
      keteranganDefault: 'Cucian selesai dan siap diambil',
      extraData: { tgl_selesai: new Date() },
    });
    return res.json({ message: 'Status order diubah menjadi Selesai.', data });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/orders/:id/ambil
router.patch('/:id/ambil', requireRole('KARYAWAN'), async (req, res, next) => {
  try {
    const payment =
      req.body?.jumlah_bayar && Number(req.body.jumlah_bayar) > 0
        ? {
          jumlah_bayar: Number(req.body.jumlah_bayar),
          metode: req.body.metode || 'Tunai',
          catatan: req.body.catatan_pembayaran,
        }
        : null;

    const data = await transitionOrderStatus({
      req,
      expectedFrom: 'Selesai',
      nextStatus: 'Diambil',
      keteranganDefault: 'Cucian telah diambil pelanggan',
      extraData: { tgl_diambil: new Date() },
      payment,
    });
    return res.json({ message: 'Status order diubah menjadi Diambil.', data });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/orders/:id/batal
router.patch('/:id/batal', requireRole('KARYAWAN'), async (req, res, next) => {
  try {
    const data = await transitionOrderStatus({
      req,
      expectedFrom: 'Diterima',
      nextStatus: 'Dibatalkan',
      keteranganDefault: 'Order dibatalkan oleh karyawan',
    });
    return res.json({ message: 'Order berhasil dibatalkan.', data });
  } catch (err) {
    return next(err);
  }
});

// POST /api/orders/:id/pembayaran
router.post('/:id/pembayaran', requireRole('KARYAWAN'), async (req, res, next) => {
  try {
    const order = await findOrderByParam(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order tidak ditemukan.' });
    }
    if (order.status === 'Dibatalkan') {
      return res.status(400).json({ message: 'Tidak dapat mencatat pembayaran untuk order yang dibatalkan.' });
    }

    const { metode, jumlah_bayar, catatan } = req.body;
    if (!metode || !['Tunai', 'QRIS', 'Transfer'].includes(metode)) {
      return res.status(400).json({ message: 'Metode pembayaran harus Tunai, QRIS, atau Transfer.' });
    }

    const amount = Number(jumlah_bayar);
    if (Number.isNaN(amount) || amount <= 0) {
      return res.status(400).json({ message: 'Jumlah pembayaran harus lebih dari 0.' });
    }

    const pengaturan = await prisma.pengaturan.findUnique({ where: { id_pengaturan: 1 } });
    const enrichedBefore = enrichOrder(order, pengaturan || undefined);

    if (enrichedBefore.sisa_pembayaran <= 0) {
      return res.status(400).json({ message: 'Order ini sudah lunas.' });
    }

    if (amount > enrichedBefore.sisa_pembayaran) {
      return res.status(400).json({
        message: `Jumlah pembayaran melebihi sisa tagihan sebesar Rp${enrichedBefore.sisa_pembayaran.toLocaleString('id-ID')}.`,
      });
    }

    await prisma.pembayaran.create({
      data: {
        id_order: order.id_order,
        metode,
        jumlah_bayar: amount,
        tgl_bayar: new Date(),
        catatan: catatan ? String(catatan).trim() : null,
      },
    });

    const refreshed = await findOrderByParam(order.id_order);
    return res.status(201).json({
      message: 'Pembayaran berhasil dicatat.',
      data: enrichOrder(refreshed, pengaturan || undefined),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
