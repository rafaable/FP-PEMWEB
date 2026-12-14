import { prisma } from '../../lib/prisma.js';

export const ORDER_INCLUDE = {
  pelanggan: {
    select: {
      id_pelanggan: true,
      nama: true,
      email: true,
      no_hp: true,
      alamat: true,
    },
  },
  karyawan: {
    select: {
      id_karyawan: true,
      nama: true,
      jabatan: true,
    },
  },
  detail_orders: {
    include: { layanan: true },
    orderBy: { id_detail: 'asc' },
  },
  pembayarans: {
    orderBy: { tgl_bayar: 'asc' },
  },
  log_statuses: {
    include: {
      karyawan: {
        select: { id_karyawan: true, nama: true, jabatan: true },
      },
    },
    orderBy: { waktu_ubah: 'asc' },
  },
};

export async function findOrderByParam(param) {
  const numericId = Number(param);
  if (!Number.isNaN(numericId) && Number.isInteger(numericId) && String(numericId) === String(param).trim()) {
    return prisma.order.findUnique({
      where: { id_order: numericId },
      include: ORDER_INCLUDE,
    });
  }
  return prisma.order.findUnique({
    where: { kode_order: String(param).trim() },
    include: ORDER_INCLUDE,
  });
}
