import express from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate, requireRole('KARYAWAN'));

router.get('/', async (_req, res, next) => {
  try {
    let settings = await prisma.pengaturan.findUnique({ where: { id_pengaturan: 1 } });
    if (!settings) {
      settings = await prisma.pengaturan.create({ data: { id_pengaturan: 1 } });
    }
    return res.json({
      data: {
        ...settings,
        denda_per_hari: Number(settings.denda_per_hari),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.put('/', async (req, res, next) => {
  try {
    const {
      nama_laundry,
      tagline,
      alamat,
      jam_operasional,
      no_whatsapp,
      batas_pengambilan_hari,
      denda_per_hari,
      maks_denda_persen,
      template_wa_selesai,
      template_wa_pengingat,
    } = req.body;

    const numericRules = [
      {
        name: 'batas_pengambilan_hari',
        value: batas_pengambilan_hari,
        min: 1,
        max: Infinity,
        integer: true,
      },
      {
        name: 'denda_per_hari',
        value: denda_per_hari,
        min: 0,
        max: 9999999999.99,
        integer: false,
      },
      {
        name: 'maks_denda_persen',
        value: maks_denda_persen,
        min: 0,
        max: 100,
        integer: true,
      },
    ];

    for (const rule of numericRules) {
      if (rule.value === undefined) continue;

      const value = Number(rule.value);

      if (
        rule.value === '' ||
        !Number.isFinite(value) ||
        value < rule.min ||
        value > rule.max ||
        (rule.integer && !Number.isInteger(value))
      ) {
        return res.status(400).json({
          message: `Nilai ${rule.name} tidak valid.`,
        });
      }
    }

    const updated = await prisma.pengaturan.upsert({
      where: { id_pengaturan: 1 },
      update: {
        ...(nama_laundry !== undefined && { nama_laundry: String(nama_laundry).trim() }),
        ...(tagline !== undefined && { tagline: String(tagline).trim() }),
        ...(alamat !== undefined && { alamat: String(alamat).trim() }),
        ...(jam_operasional !== undefined && { jam_operasional: String(jam_operasional).trim() }),
        ...(no_whatsapp !== undefined && { no_whatsapp: String(no_whatsapp).trim() }),
        ...(batas_pengambilan_hari !== undefined && {
          batas_pengambilan_hari: Number(batas_pengambilan_hari),
        }),
        ...(denda_per_hari !== undefined && { denda_per_hari: Number(denda_per_hari) }),
        ...(maks_denda_persen !== undefined && {
          maks_denda_persen: Number(maks_denda_persen),
        }),
        ...(template_wa_selesai !== undefined && {
          template_wa_selesai: String(template_wa_selesai).trim(),
        }),
        ...(template_wa_pengingat !== undefined && {
          template_wa_pengingat: String(template_wa_pengingat).trim(),
        }),
      },
      create: {
        id_pengaturan: 1,
        nama_laundry: nama_laundry || 'BUIH Laundry',
        tagline: tagline || 'Cuci Praktis, Bersih Maksimal',
        alamat: alamat || 'Jl. Raya Kaliraya No. 12, Kec. Beji, Depok, Kota Depok',
        jam_operasional: jam_operasional || 'Senin – Sabtu, 08.00 – 20.00 WIB',
        no_whatsapp: no_whatsapp || '6281234567890',
        batas_pengambilan_hari: Number(batas_pengambilan_hari || 7),
        denda_per_hari: Number(denda_per_hari || 2000),
        maks_denda_persen: Number(maks_denda_persen || 50),
      },
    });

    return res.json({
      message: 'Pengaturan berhasil disimpan.',
      data: {
        ...updated,
        denda_per_hari: Number(updated.denda_per_hari),
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
