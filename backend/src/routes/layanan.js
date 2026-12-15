import express from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

function formatLayanan(l) {
  return {
    ...l,
    harga_satuan: Number(l.harga_satuan),
  };
}

// GET - Menampilkan daftar layanan
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      tipe_layanan,
      paket,
      search,
      include_inactive,
    } = req.query;

    const where = {};

    if (!(req.user?.role === 'KARYAWAN' && include_inactive === 'true')) {
      where.status_aktif = true;
    }

    if (tipe_layanan && ['Kiloan', 'Satuan'].includes(tipe_layanan)) {
      where.tipe_layanan = tipe_layanan;
    }

    if (paket && ['Reguler', 'Express'].includes(paket)) {
      where.paket = paket;
    }

    if (search) {
      where.nama_layanan = {
        contains: String(search).trim(),
        mode: 'insensitive',
      };
    }

    const layanan = await prisma.layanan.findMany({
      where,
      orderBy: [
        { tipe_layanan: 'asc' },
        { id_layanan: 'asc' },
      ],
    });

    return res.json({
      data: layanan.map(formatLayanan),
    });
  } catch (err) {
    return next(err);
  }
});

// POST - Menambahkan layanan baru
router.post('/', authenticate, requireRole('KARYAWAN'), async (req, res, next) => {
  try {
    const {
      nama_layanan,
      tipe_layanan,
      paket,
      harga_satuan,
      satuan,
      estimasi_hari,
      estimasi_jam,
      estimasi_teks,
      status_aktif,
    } = req.body;

    if (
      !nama_layanan ||
      !tipe_layanan ||
      !paket ||
      harga_satuan === undefined ||
      !satuan
    ) {
      return res.status(400).json({
        message: 'Nama layanan, tipe layanan, paket, harga satuan, dan satuan wajib diisi.',
      });
    }

    if (!['Kiloan', 'Satuan'].includes(tipe_layanan)) {
      return res.status(400).json({
        message: 'Tipe layanan harus Kiloan atau Satuan.',
      });
    }

    if (!['Reguler', 'Express'].includes(paket)) {
      return res.status(400).json({
        message: 'Paket harus Reguler atau Express.',
      });
    }

    const harga = Number(harga_satuan);
    const estHari = Number(estimasi_hari ?? 1);
    const estJam = Number(estimasi_jam ?? estHari * 24);

    if (Number.isNaN(harga) || harga <= 0) {
      return res.status(400).json({
        message: 'Harga satuan harus lebih dari 0.',
      });
    }

    if (!String(nama_layanan).trim() || !String(satuan).trim()) {
      return res.status(400).json({
        message: 'Nama layanan dan satuan wajib diisi.',
      });
    }

    if (harga > 9999999999.99) {
      return res.status(400).json({
        message: 'Harga terlalu besar.',
      });
    }

    if (
      !Number.isInteger(estHari) ||
      estHari < 1 ||
      !Number.isInteger(estJam) ||
      estJam < 1
    ) {
      return res.status(400).json({
        message: 'Estimasi hari dan jam harus bilangan bulat minimal 1.',
      });
    }

    if (Number.isNaN(estHari) || estHari < 1) {
      return res.status(400).json({
        message: 'Estimasi hari minimal 1.',
      });
    }

    const created = await prisma.layanan.create({
      data: {
        nama_layanan: String(nama_layanan).trim(),
        tipe_layanan,
        paket,
        harga_satuan: harga,
        satuan: String(satuan).trim(),
        estimasi_hari: estHari,
        estimasi_jam: estJam,
        estimasi_teks: estimasi_teks
          ? String(estimasi_teks).trim()
          : `${estHari} hari`,
        status_aktif: status_aktif !== undefined
          ? Boolean(status_aktif)
          : true,
      },
    });

    return res.status(201).json({
      message: 'Layanan berhasil ditambahkan.',
      data: formatLayanan(created),
    });

  } catch (err) {

    if (err.code === 'P2002') {
      return res.status(409).json({
        message: 'Layanan dengan nama, tipe, dan paket tersebut sudah ada.',
      });
    }

    return next(err);
  }
});

// PUT - Mengubah data layanan
router.put('/:id', authenticate, requireRole('KARYAWAN'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = req.body ?? {};

    const gagal = (message) =>
      res.status(400).json({ message });

    // Validasi ID layanan
    if (!Number.isInteger(id) || id < 1) {
      return gagal('ID layanan tidak valid.');
    }

    // Memeriksa keberadaan layanan
    const lama = await prisma.layanan.findUnique({
      where: {
        id_layanan: id,
      },
    });

    if (!lama) {
      return res.status(404).json({
        message: 'Layanan tidak ditemukan.',
      });
    }

    const {
      nama_layanan,
      tipe_layanan,
      paket,
    } = data;

    // Validasi nama layanan tidak boleh kosong
    if (
      nama_layanan !== undefined &&
      (
        typeof nama_layanan !== 'string' ||
        !nama_layanan.trim()
      )
    ) {
      return gagal('Nama layanan wajib diisi.');
    }

    // Validasi tipe layanan
    if (
      tipe_layanan !== undefined &&
      !['Kiloan', 'Satuan'].includes(tipe_layanan)
    ) {
      return gagal(
        'Tipe layanan harus Kiloan atau Satuan.'
      );
    }

    // Validasi paket layanan
    if (
      paket !== undefined &&
      !['Reguler', 'Express'].includes(paket)
    ) {
      return gagal(
        'Paket harus Reguler atau Express.'
      );
    }

    // Menampung data yang akan diperbarui
    const perubahan = {};

    if (nama_layanan !== undefined) {
      perubahan.nama_layanan = nama_layanan.trim();
    }

    if (paket !== undefined) {
      perubahan.paket = paket;
    }

    // Validasi estimasi hari dan jam minimal 1
    for (const kolom of ['estimasi_hari', 'estimasi_jam']) {

      if (data[kolom] === undefined) continue;

      const nilai = Number(data[kolom]);

      if (
        !['number', 'string'].includes(typeof data[kolom]) ||
        !Number.isInteger(nilai) ||
        nilai < 1 ||
        nilai > 2147483647
      ) {
        return gagal(
          'Estimasi hari dan jam harus bilangan bulat minimal 1.'
        );
      }

      perubahan[kolom] = nilai;
    }

    // Validasi harga satuan
    if (data.harga_satuan !== undefined) {

      const harga = Number(data.harga_satuan);

      if (!Number.isFinite(harga) || harga <= 0) {
        return gagal(
          'Harga harus lebih dari 0.'
        );
      }

      perubahan.harga_satuan = harga;
    }

    if (data.satuan !== undefined) {
      const satuan = String(data.satuan).trim();
      if (!satuan) return gagal('Satuan wajib diisi.');
      perubahan.satuan = satuan;
    }

    if (data.estimasi_teks !== undefined) {
      const teks = String(data.estimasi_teks).trim();
      if (!teks) return gagal('Label estimasi wajib diisi.');
      perubahan.estimasi_teks = teks;
    }

    if (data.status_aktif !== undefined) {
      perubahan.status_aktif = Boolean(data.status_aktif);
    }

    const where = {
      id_layanan: id,
    };

    // Mencegah perubahan tipe dan paket layanan
    // yang sudah pernah digunakan dalam transaksi
    const ubahIdentitas =
      (tipe_layanan !== undefined && tipe_layanan !== lama.tipe_layanan) ||
      (paket !== undefined && paket !== lama.paket);

    if (ubahIdentitas) {
      where.detail_orders = {
        none: {},
      };

      if (tipe_layanan !== undefined) {
        perubahan.tipe_layanan = tipe_layanan;
      }
    }

    // Memperbarui data layanan
    const hasil = await prisma.layanan.update({
      where,
      data: perubahan,
    });

    return res.json({
      message: 'Layanan berhasil diperbarui.',
      data: formatLayanan(hasil),
    });

  } catch (err) {

    // Menolak perubahan tipe layanan yang sudah digunakan
    if (err.code === 'P2025') {
      return res.status(409).json({
        message:
          'Tipe atau paket tidak dapat diubah karena layanan sudah dipakai atau tidak lagi tersedia.',
      });
    }

    // Menolak duplikasi kombinasi layanan
    if (err.code === 'P2002') {
      return res.status(409).json({
        message: 'Kombinasi nama, tipe, dan paket sudah ada.',
      });
    }

    return next(err);
  }
});

// DELETE - Menghapus atau menonaktifkan layanan
router.delete('/:id', authenticate, requireRole('KARYAWAN'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({
        message: 'ID layanan tidak valid.',
      });
    }

    const existing = await prisma.layanan.findUnique({
      where: {
        id_layanan: id,
      },
    });

    if (!existing) {
      return res.status(404).json({
        message: 'Layanan tidak ditemukan.',
      });
    }

    // Memeriksa riwayat penggunaan layanan
    const usageCount = await prisma.detailOrder.count({
      where: {
        id_layanan: id,
      },
    });

    // Layanan yang sudah digunakan hanya dinonaktifkan
    if (usageCount > 0) {

      const deactivated = await prisma.layanan.update({
        where: {
          id_layanan: id,
        },
        data: {
          status_aktif: false,
        },
      });

      return res.json({
        message:
          'Layanan pernah digunakan pada transaksi, status diubah menjadi nonaktif.',
        deactivated: true,
        data: formatLayanan(deactivated),
      });
    }

    // Menghapus layanan yang belum pernah digunakan
    await prisma.layanan.delete({
      where: {
        id_layanan: id,
      },
    });

    return res.json({
      message: 'Layanan berhasil dihapus.',
      deactivated: false,
    });

  } catch (err) {
    return next(err);
  }
});

export default router;