import express from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { authenticate, signToken } from '../middleware/auth.js';

const router = express.Router();

function sanitizePelanggan(p) {
  return {
    id: p.id_pelanggan,
    id_pelanggan: p.id_pelanggan,
    nama: p.nama,
    email: p.email,
    no_hp: p.no_hp,
    alamat: p.alamat,
    role: 'PELANGGAN',
  };
}

function sanitizeKaryawan(k) {
  return {
    id: k.id_karyawan,
    id_karyawan: k.id_karyawan,
    nama: k.nama,
    email: k.email,
    no_hp: k.no_hp,
    jabatan: k.jabatan,
    role: 'KARYAWAN',
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const { nama, email, password, no_hp, alamat } = req.body;

    if (
      !String(nama || '').trim() ||
      !String(email || '').trim() ||
      !String(password || '') ||
      !String(no_hp || '').trim()
    ) {
      return res.status(400).json({
        message: 'Nama, email, password, dan nomor WhatsApp wajib diisi.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phonePattern = /^\+?[0-9]{9,15}$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Format email tidak valid.' });
    }

    if (!phonePattern.test(String(no_hp).replace(/[\s-]/g, ''))) {
      return res.status(400).json({ message: 'Format nomor WhatsApp tidak valid.' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        message: 'Password minimal 6 karakter.',
      });
    }

    const [existingPelanggan, existingKaryawan] = await Promise.all([
      prisma.pelanggan.findUnique({ where: { email: normalizedEmail } }),
      prisma.karyawan.findUnique({ where: { email: normalizedEmail } }),
    ]);

    if (existingPelanggan || existingKaryawan) {
      return res.status(409).json({
        message: 'Email sudah terdaftar. Silakan gunakan email lain atau login.',
      });
    }

    const password_hash = await bcrypt.hash(String(password), 10);
    const created = await prisma.pelanggan.create({
      data: {
        nama: String(nama).trim(),
        email: normalizedEmail,
        password_hash,
        no_hp: String(no_hp).trim(),
        alamat: alamat ? String(alamat).trim() : '',
      },
    });

    const user = sanitizePelanggan(created);
    const token = signToken({
      id: user.id,
      email: user.email,
      role: 'PELANGGAN',
      nama: user.nama,
    });

    return res.status(201).json({
      message: 'Registrasi berhasil.',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan password wajib diisi.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const karyawan = await prisma.karyawan.findUnique({
      where: { email: normalizedEmail },
    });

    if (karyawan) {
      const valid = await bcrypt.compare(String(password), karyawan.password_hash);
      if (!valid) {
        return res.status(401).json({ message: 'Email atau password salah.' });
      }
      const user = sanitizeKaryawan(karyawan);
      const token = signToken({
        id: user.id,
        email: user.email,
        role: 'KARYAWAN',
        nama: user.nama,
      });
      return res.json({ message: 'Login berhasil.', token, user });
    }

    const pelanggan = await prisma.pelanggan.findUnique({
      where: { email: normalizedEmail },
    });

    if (pelanggan) {
      const valid = await bcrypt.compare(String(password), pelanggan.password_hash);
      if (!valid) {
        return res.status(401).json({ message: 'Email atau password salah.' });
      }
      const user = sanitizePelanggan(pelanggan);
      const token = signToken({
        id: user.id,
        email: user.email,
        role: 'PELANGGAN',
        nama: user.nama,
      });
      return res.json({ message: 'Login berhasil.', token, user });
    }

    return res.status(401).json({ message: 'Email atau password salah.' });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    if (req.user.role === 'KARYAWAN') {
      const k = await prisma.karyawan.findUnique({
        where: { id_karyawan: req.user.id },
      });
      if (!k) return res.status(404).json({ message: 'Akun karyawan tidak ditemukan.' });
      return res.json({ user: sanitizeKaryawan(k) });
    }

    const p = await prisma.pelanggan.findUnique({
      where: { id_pelanggan: req.user.id },
    });
    if (!p) return res.status(404).json({ message: 'Akun pelanggan tidak ditemukan.' });
    return res.json({ user: sanitizePelanggan(p) });
  } catch (err) {
    return next(err);
  }
});

router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const { nama, no_hp, alamat, password_lama, password_baru } = req.body;

    if (!String(nama || '').trim() || !String(no_hp || '').trim()) {
      return res.status(400).json({ message: 'Nama dan nomor WhatsApp wajib diisi.' });
    }

    if (req.user.role === 'PELANGGAN') {
      const current = await prisma.pelanggan.findUnique({
        where: { id_pelanggan: req.user.id },
      });
      if (!current) return res.status(404).json({ message: 'Pelanggan tidak ditemukan.' });

      const data = {
        nama: String(nama).trim(),
        no_hp: String(no_hp).trim(),
        alamat: alamat !== undefined ? String(alamat).trim() : current.alamat,
      };

      if (password_baru !== undefined && password_baru !== '') {
        if (!password_lama) {
          return res.status(400).json({ message: 'Masukkan password lama untuk mengubah password.' });
        }
        const match = await bcrypt.compare(String(password_lama), current.password_hash);
        if (!match) {
          return res.status(400).json({ message: 'Password lama tidak sesuai.' });
        }
        if (String(password_baru).trim().length < 6) {
          return res.status(400).json({ message: 'Password baru minimal 6 karakter.' });
        }
        data.password_hash = await bcrypt.hash(String(password_baru), 10);
      }

      const updated = await prisma.pelanggan.update({
        where: { id_pelanggan: req.user.id },
        data,
      });

      return res.json({
        message: 'Profil berhasil diperbarui.',
        user: sanitizePelanggan(updated),
      });
    }

    const currentK = await prisma.karyawan.findUnique({
      where: { id_karyawan: req.user.id },
    });
    if (!currentK) return res.status(404).json({ message: 'Karyawan tidak ditemukan.' });

    const dataK = {
      nama: String(nama).trim(),
      no_hp: String(no_hp).trim(),
    };
    if (password_baru !== undefined && password_baru !== '') {
      if (!password_lama) {
        return res.status(400).json({ message: 'Masukkan password lama untuk mengubah password.' });
      }
      const match = await bcrypt.compare(String(password_lama), currentK.password_hash);
      if (!match) {
        return res.status(400).json({ message: 'Password lama tidak sesuai.' });
      }
      if (String(password_baru).trim().length < 6) {
        return res.status(400).json({ message: 'Password baru minimal 6 karakter.' });
      }
      dataK.password_hash = await bcrypt.hash(String(password_baru), 10);
    }

    const updatedK = await prisma.karyawan.update({
      where: { id_karyawan: req.user.id },
      data: dataK,
    });

    return res.json({
      message: 'Profil berhasil diperbarui.',
      user: sanitizeKaryawan(updatedK),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
