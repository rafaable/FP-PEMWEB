import express from 'express';
import { prisma } from '../lib/prisma.js';
import { requireRole } from '../middleware/auth.js';
import { enrichOrder } from '../utils/orderCalculations.js';

const router = express.Router();

// Customer dashboard summary
router.get('/customer', requireRole('PELANGGAN'), async (req, res, next) => {
  try {
    const [orders, pengaturan] = await Promise.all([
      prisma.order.findMany({
        where: { id_pelanggan: req.user.id },
        orderBy: { tgl_masuk: 'desc' },
        include: {
          detail_orders: { include: { layanan: true } },
          pembayarans: true,
        },
      }),
      prisma.pengaturan.findUnique({ where: { id_pengaturan: 1 } }),
    ]);

    const enriched = orders.map((o) => enrichOrder(o, pengaturan || undefined));

    const statusCounts = {
      Diterima: 0,
      Diproses: 0,
      Selesai: 0,
      Diambil: 0,
      Dibatalkan: 0,
    };

    for (const o of enriched) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    }

    const activeOrders = enriched.filter((o) => ['Diterima', 'Diproses', 'Selesai'].includes(o.status));
    const readyForPickup = enriched.filter((o) => o.status === 'Selesai');

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const monthOrders = enriched.filter(
      (o) => new Date(o.tgl_masuk) >= startOfMonth && o.status !== 'Dibatalkan'
    );
    const totalDibayarBulanIni = monthOrders.reduce((sum, o) => sum + o.total_dibayar, 0);
    const totalTagihanBulanIni = monthOrders.reduce((sum, o) => sum + o.total_tagihan, 0);
    const totalSisa = enriched
      .filter((o) => o.status !== 'Dibatalkan')
      .reduce((sum, o) => sum + o.sisa_pembayaran, 0);

    return res.json({
      status_counts: statusCounts,
      ready_for_pickup: readyForPickup,
      active_orders: activeOrders.slice(0, 5),
      recent_orders: enriched.slice(0, 3),
      payment_summary: {
        total_pesanan_bulan_ini: monthOrders.length,
        total_tagihan_bulan_ini: totalTagihanBulanIni,
        total_dibayar_bulan_ini: totalDibayarBulanIni,
        total_sisa_tagihan: totalSisa,
      },
    });
  } catch (err) {
    return next(err);
  }
});


export default router;
