import express from 'express';
import { prisma } from '../../lib/prisma.js';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { enrichOrder, generateOrderCodes, toNumber } from '../../utils/orderCalculations.js';
import { ORDER_INCLUDE } from './shared.js';

const router = express.Router();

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


export default router;
