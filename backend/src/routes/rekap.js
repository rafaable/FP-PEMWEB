import express from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { enrichOrder, toNumber } from '../utils/orderCalculations.js';

const router = express.Router();

router.use(authenticate, requireRole('KARYAWAN'));

// Mengambil tanggal berdasarkan zona waktu WIB
export function tanggalWib(waktu = new Date()) {
  return waktu.toLocaleDateString('sv-SE', {
    timeZone: 'Asia/Jakarta',
  });
}

// Menentukan periode rekap harian dan bulanan berdasarkan WIB
export function periodeWib(mode, pilihan, waktu = new Date()) {
  const bulanan = mode === 'monthly';

  if (!bulanan && mode !== 'daily') return null;

  const nilai = pilihan || tanggalWib(waktu).slice(0, bulanan ? 7 : 10);

  if (typeof nilai !== 'string') return null;

  const tanggal = bulanan ? nilai + '-01' : nilai;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return null;

  const start = new Date(tanggal + 'T00:00:00+07:00');

  if (
    !Number.isFinite(start.getTime()) ||
    tanggalWib(start) !== tanggal
  ) {
    return null;
  }

  // Menghitung awal periode berikutnya
  const berikut = new Date(tanggal + 'T00:00:00Z');

  if (bulanan) {
    berikut.setUTCMonth(berikut.getUTCMonth() + 1);
  } else {
    berikut.setUTCDate(berikut.getUTCDate() + 1);
  }

  const end = new Date(
    berikut.toISOString().slice(0, 10) + 'T00:00:00+07:00'
  );

  return { start, end };
}

router.get('/', async (req, res, next) => {
  try {
    const { mode = 'daily', date, month } = req.query;

    const periode = periodeWib(
      mode,
      mode === 'monthly' ? month : date
    );

    if (!periode) {
      return res.status(400).json({
        message: 'Periode rekap tidak valid.',
      });
    }

    const { start, end } = periode;

    const [
      ordersInPeriod,
      paymentsInPeriod,
      allActiveUnpaid,
      pengaturan,
    ] = await Promise.all([

      // Mengambil order sesuai periode tanpa order dibatalkan
      prisma.order.findMany({
        where: {
          tgl_masuk: {
            gte: start,
            lt: end,
          },
          status: {
            not: 'Dibatalkan',
          },
        },
        include: {
          pelanggan: {
            select: {
              id_pelanggan: true,
              nama: true,
              no_hp: true,
            },
          },
          detail_orders: {
            include: {
              layanan: true,
            },
          },
          pembayarans: true,
        },
        orderBy: {
          tgl_masuk: 'desc',
        },
      }),

      // Mengambil pembayaran berdasarkan tanggal pembayaran
      prisma.pembayaran.findMany({
        where: {
          tgl_bayar: {
            gte: start,
            lt: end,
          },
        },
        include: {
          order: {
            select: {
              id_order: true,
              kode_order: true,
              pelanggan: {
                select: {
                  nama: true,
                },
              },
            },
          },
        },
        orderBy: {
          tgl_bayar: 'desc',
        },
      }),

      // Mengambil seluruh order yang tidak dibatalkan
      // untuk menghitung tunggakan tanpa batas periode
      prisma.order.findMany({
        where: {
          status: {
            not: 'Dibatalkan',
          },
        },
        include: {
          pelanggan: {
            select: {
              id_pelanggan: true,
              nama: true,
              no_hp: true,
            },
          },
          detail_orders: {
            include: {
              layanan: true,
            },
          },
          pembayarans: true,
        },
        orderBy: {
          tgl_masuk: 'desc',
        },
      }),

      prisma.pengaturan.findUnique({
        where: {
          id_pengaturan: 1,
        },
      }),
    ]);

    // Mengelompokkan pembayaran berdasarkan metode
    const metodeTotals = {
      Tunai: 0,
      QRIS: 0,
      Transfer: 0,
    };

    let totalUangMasuk = 0;

    const formattedPayments = paymentsInPeriod.map((p) => {
      const amount = toNumber(p.jumlah_bayar);

      totalUangMasuk += amount;

      metodeTotals[p.metode] =
        (metodeTotals[p.metode] || 0) + amount;

      return {
        id_pembayaran: p.id_pembayaran,
        id_order: p.id_order,
        kode_order: p.order.kode_order,
        nama_pelanggan: p.order.pelanggan.nama,
        metode: p.metode,
        jumlah_bayar: amount,
        tgl_bayar: p.tgl_bayar,
        catatan: p.catatan,
      };
    });

    // Menghitung volume cucian dan nilai order
    let totalKiloanKg = 0;
    let totalSatuanPcs = 0;
    let totalNilaiOrder = 0;

    for (const o of ordersInPeriod) {
      totalNilaiOrder += toNumber(o.total_harga);

      for (const d of o.detail_orders) {
        if (d.layanan.tipe_layanan === 'Kiloan') {
          totalKiloanKg += toNumber(
            d.berat_aktual ?? d.jumlah
          );
        } else {
          totalSatuanPcs += toNumber(d.jumlah);
        }
      }
    }

    // Menghitung tunggakan seluruh periode
    const tunggakanList = allActiveUnpaid
      .map((o) => enrichOrder(o, pengaturan || undefined))
      .filter((o) => o.sisa_pembayaran > 0);

    const totalTunggakan = tunggakanList.reduce(
      (sum, o) => sum + o.sisa_pembayaran,
      0
    );

    // Mengirim hasil rekap ke frontend
    return res.json({
      mode,
      period_start: start.toISOString(),
      period_end: end.toISOString(),

      ringkasan: {
        jumlah_order: ordersInPeriod.length,
        total_nilai_order: totalNilaiOrder,
        total_uang_masuk: totalUangMasuk,
        total_kiloan_kg: Number(totalKiloanKg.toFixed(2)),
        total_satuan_pcs: totalSatuanPcs,
        total_tunggakan: totalTunggakan,
        metode_totals: metodeTotals,
      },

      pembayaran_list: formattedPayments,
      tunggakan_list: tunggakanList,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;