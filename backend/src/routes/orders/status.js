import express from 'express';
import { prisma } from '../../lib/prisma.js';
import { requireRole } from '../../middleware/auth.js';
import { enrichOrder, toNumber } from '../../utils/orderCalculations.js';
import { validatePayment } from '../../utils/payment.js';
import { ORDER_INCLUDE, findOrderByParam } from './shared.js';

const router = express.Router();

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
      const freshOrder = await tx.order.findUnique({ where: { id_order: order.id_order }, include: ORDER_INCLUDE });
      if (!freshOrder || !['Diterima', 'Diproses'].includes(freshOrder.status)) {
        const err = new Error('Status order sudah berubah.');
        err.statusCode = 409;
        throw err;
      }
      if (Array.isArray(details) && details.length > 0) {
        const detailMap = new Map(freshOrder.detail_orders.map((d) => [d.id_detail, d]));
        let totalKiloan = 0;
        let hasKiloan = false;

        // Calculate new weights and check 50kg limit across all kiloan details
        const updates = [];
        for (const d of freshOrder.detail_orders) {
          const incoming = details.find((x) => Number(x.id_detail) === d.id_detail);
          let effectiveWeightOrQty = toNumber(d.berat_aktual ?? d.jumlah);

          if (incoming) {
            if (d.layanan.tipe_layanan === 'Kiloan') {
              const berat = Number(incoming.berat_aktual);
              if (!Number.isFinite(berat) || berat <= 0 || Math.abs(berat * 100 - Math.round(berat * 100)) > 1e-8) {
                const err = new Error(`Berat aktual untuk ${d.layanan.nama_layanan} harus lebih dari 0 dan maksimal dua angka desimal.`);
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
          totalKiloan = Math.round(totalKiloan * 100) / 100;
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

      const totalPaid = freshOrder.pembayarans.reduce((sum, payment) => sum + Math.round(toNumber(payment.jumlah_bayar) * 100), 0);
      if (Math.round(newTotal * 100) < totalPaid) {
        const err = new Error('Total harga setelah penimbangan tidak boleh lebih kecil dari jumlah yang sudah dibayar.');
        err.statusCode = 400;
        throw err;
      }

      return tx.order.update({
        where: { id_order: order.id_order },
        data: {
          total_harga: newTotal,
          catatan: catatan !== undefined ? String(catatan).trim() : freshOrder.catatan,
          metode_pengantaran:
            metode_pengantaran && ['Antar di Tempat', 'Antar-Jemput'].includes(metode_pengantaran)
              ? metode_pengantaran
              : freshOrder.metode_pengantaran,
          id_karyawan: freshOrder.id_karyawan ?? req.user.id,
        },
        include: ORDER_INCLUDE,
      });
    }, { maxWait: 15000, timeout: 30000, isolationLevel: 'Serializable' });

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
    err.statusCode = existing.status === nextStatus ? 409 : 400;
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

    if (nextStatus === 'Diproses') {
      const details = await tx.detailOrder.findMany({
        where: { id_order: existing.id_order },
        include: { layanan: true },
      });
      const missingWeight = details.some((detail) =>
        detail.layanan.tipe_layanan === 'Kiloan' &&
        (detail.berat_aktual == null || toNumber(detail.berat_aktual) <= 0)
      );
      if (missingWeight) {
        const err = new Error('Timbang dulu cucian kiloan.');
        err.statusCode = 400;
        throw err;
      }
    }

    await tx.logStatus.create({
      data: {
        id_order: existing.id_order,
        id_karyawan: req.user.id,
        status_lama: expectedFrom,
        status_baru: nextStatus,
        waktu_ubah: new Date(),
        keterangan: req.body?.keterangan
          ? String(req.body.keterangan).trim()
          : nextStatus === 'Diambil' && existing.metode_pengantaran === 'Antar-Jemput'
            ? 'Cucian telah diantar ke pelanggan'
            : keteranganDefault,
      },
    });

    if (payment) {
      const freshForPay = await tx.order.findUnique({
        where: { id_order: existing.id_order },
        include: {
          pembayarans: true,
        },
      });

      const validatedPayment = validatePayment({
        order: freshForPay,
        pengaturan: pengaturan || undefined,
        metode: payment.metode || 'Tunai',
        jumlah_bayar: payment.jumlah_bayar,
      });

      await tx.pembayaran.create({
        data: {
          id_order: existing.id_order,
          metode: validatedPayment.metode,
          jumlah_bayar: validatedPayment.jumlah_bayar,
          tgl_bayar: new Date(),
          catatan: payment.catatan
            ? String(payment.catatan).trim()
            : 'Pembayaran saat pengambilan',
        },
      });
    }

    const finalOrder = await tx.order.findUnique({
      where: { id_order: existing.id_order },
      include: ORDER_INCLUDE,
    });
    if (nextStatus === 'Diambil' && Math.round(enrichOrder(finalOrder, pengaturan || undefined).sisa_pembayaran * 100) > 0) {
      const err = new Error('Pesanan belum lunas. Silakan lunasi sisa tagihan sebelum mengambil cucian.');
      err.statusCode = 400;
      throw err;
    }
    return finalOrder;
  }, { maxWait: 15000, timeout: 30000, isolationLevel: 'Serializable' });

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


export default router;
