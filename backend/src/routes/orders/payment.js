import express from 'express';
import { prisma } from '../../lib/prisma.js';
import { requireRole } from '../../middleware/auth.js';
import { enrichOrder } from '../../utils/orderCalculations.js';
import { findOrderByParam } from './shared.js';

const router = express.Router();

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
