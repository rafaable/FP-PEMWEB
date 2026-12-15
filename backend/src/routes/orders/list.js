import express from 'express';
import { prisma } from '../../lib/prisma.js';
import { enrichOrder } from '../../utils/orderCalculations.js';
import { ORDER_INCLUDE, findOrderByParam } from './shared.js';

const router = express.Router();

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

    const pageNum = Math.max(1, Math.trunc(Number(page)) || 1);
    const limitNum = Math.min(100, Math.max(1, Math.trunc(Number(limit)) || 10));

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

    orderBy = [orderBy, { id_order: 'asc' }];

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


export default router;
