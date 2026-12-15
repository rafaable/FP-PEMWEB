export const DEFAULT_RULES = {
  batas_pengambilan_hari: 7,
  denda_per_hari: 2000,
  maks_denda_persen: 50,
};

export function toNumber(val) {
  if (val === null || val === undefined) return 0;
  return Number(val);
}

/**
 * Compute late pickup days and fine based on tgl_selesai and reference date.
 * Days 0..7 after tgl_selesai => 0 fine.
 * Starting day 8 => (diffDays - batas_pengambilan_hari) * denda_per_hari,
 * capped at maks_denda_persen% of order subtotal.
 */
export function calculateDenda(order, rules = DEFAULT_RULES, now = new Date()) {
  const subtotal = toNumber(order.total_harga);
  if (!order.tgl_selesai || !['Selesai', 'Diambil'].includes(order.status)) {
    return {
      hari_sejak_selesai: 0,
      hari_terlambat: 0,
      denda: 0,
      batas_pengambilan: null,
    };
  }

  const selesaiDate = new Date(order.tgl_selesai);
  const batasHari = Number(rules.batas_pengambilan_hari ?? 7);
  const dendaPerHari = Number(rules.denda_per_hari ?? 2000);
  const maksPersen = Number(rules.maks_denda_persen ?? 50);

  const batasPengambilan = new Date(selesaiDate.getTime() + batasHari * 86400 * 1000);
  const refDate = order.tgl_diambil ? new Date(order.tgl_diambil) : new Date(now);

  const diffMs = Math.max(0, refDate.getTime() - selesaiDate.getTime());
  const hariSejakSelesai = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hariTerlambat = Math.max(0, hariSejakSelesai - batasHari);

  const rawDenda = hariTerlambat * dendaPerHari;
  const maxDenda = Math.floor(subtotal * maksPersen) / 100;
  const denda = Math.min(rawDenda, maxDenda);

  return {
    hari_sejak_selesai: hariSejakSelesai,
    hari_terlambat: hariTerlambat,
    denda,
    batas_pengambilan: batasPengambilan.toISOString(),
  };
}

export function enrichOrder(order, rules = DEFAULT_RULES) {
  const subtotal = toNumber(order.total_harga);
  const { hari_sejak_selesai, hari_terlambat, denda, batas_pengambilan } = calculateDenda(order, rules);
  const totalTagihan = subtotal + denda;

  const pembayarans = (order.pembayarans || []).map((p) => ({
    ...p,
    jumlah_bayar: toNumber(p.jumlah_bayar),
  }));

  const totalDibayar = pembayarans.reduce((sum, p) => sum + p.jumlah_bayar, 0);
  const sisaPembayaran = Math.max(0, totalTagihan - totalDibayar);

  let statusPembayaran = 'Belum Bayar';
  if (order.status === 'Dibatalkan') {
    statusPembayaran = totalDibayar > 0 ? 'Dikembalikan' : 'Dibatalkan';
  } else if (sisaPembayaran === 0 && totalTagihan > 0) {
    statusPembayaran = 'Lunas';
  } else if (totalDibayar > 0) {
    statusPembayaran = 'Sebagian';
  }

  const detailOrders = (order.detail_orders || []).map((d) => ({
    ...d,
    jumlah: toNumber(d.jumlah),
    berat_aktual: d.berat_aktual !== null && d.berat_aktual !== undefined ? toNumber(d.berat_aktual) : null,
    harga_satuan_saat_order: toNumber(d.harga_satuan_saat_order),
    subtotal: toNumber(d.subtotal),
    layanan: d.layanan
      ? {
          ...d.layanan,
          harga_satuan: toNumber(d.layanan.harga_satuan),
        }
      : undefined,
  }));

  return {
    ...order,
    total_harga: subtotal,
    subtotal,
    hari_sejak_selesai,
    hari_terlambat,
    denda,
    batas_pengambilan,
    total_tagihan: totalTagihan,
    total_dibayar: totalDibayar,
    sisa_pembayaran: sisaPembayaran,
    status_pembayaran: statusPembayaran,
    detail_orders: detailOrders,
    pembayarans,
  };
}

export function generateOrderCodes(seqNum) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const padded = String(seqNum).padStart(3, '0');
  const rand = Math.random().toString(36).substring(2, 5).toUpperCase();
  return {
    kode_order: `BUIH-${y}${m}${d}-${padded}-${rand}`,
    kode_pengambilan: `BUIH${padded}${rand.slice(0, 1)}`,
  };
}
