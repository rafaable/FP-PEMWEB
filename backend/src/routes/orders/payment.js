import express from 'express';
import { prisma } from '../../lib/prisma.js';
import { requireRole } from '../../middleware/auth.js';
import { enrichOrder } from '../../utils/orderCalculations.js';
import { validatePayment } from '../../utils/payment.js';
import { ORDER_INCLUDE, findOrderByParam } from './shared.js';

const router = express.Router();

// POST /api/orders/:id/pembayaran
router.post('/:id/pembayaran', requireRole('KARYAWAN'), async (req, res, next) => {
  try {
    const orderAwal = await findOrderByParam(req.params.id);

    if (!orderAwal) {
      return res.status(404).json({ message: 'Order tidak ditemukan.' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id_order: orderAwal.id_order },
        include: ORDER_INCLUDE,
      });

      if (!order) {
        const err = new Error('Order tidak ditemukan.');
        err.statusCode = 404;
        throw err;
      }

      const pengaturan = await tx.pengaturan.findUnique({
        where: { id_pengaturan: 1 },
      });

      const payment = validatePayment({
        order,
        pengaturan: pengaturan || undefined,
        metode: req.body.metode,
        jumlah_bayar: req.body.jumlah_bayar,
      });

      await tx.pembayaran.create({
        data: {
          id_order: order.id_order,
          metode: payment.metode,
          jumlah_bayar: payment.jumlah_bayar,
          tgl_bayar: new Date(),
          catatan: req.body.catatan
            ? String(req.body.catatan).trim()
            : null,
        },
      });

      const updated = await tx.order.findUnique({
        where: { id_order: order.id_order },
        include: ORDER_INCLUDE,
      });

      return {
        updated,
        pengaturan,
      };
    }, {
      maxWait: 15000,
      timeout: 30000,
      isolationLevel: 'Serializable',
    });

    return res.status(201).json({
      message: 'Pembayaran berhasil dicatat.',
      data: enrichOrder(result.updated, result.pengaturan || undefined),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
