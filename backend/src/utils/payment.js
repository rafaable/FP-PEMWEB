/**
 * Kerangka helper pembayaran milik Anggota 1.
 * Belum dipakai oleh router sampai implementasinya selesai.
 * Status order dan pembayaran menggunakan helper ini pada pekerjaan berikutnya.
 */

/**
 * Hitung sisa tagihan dari total order, denda, dan pembayaran tersimpan.
 * @param {object} order Order dengan relasi pembayarans.
 * @param {object | undefined} pengaturan Pengaturan denda.
 * @returns {number} Setelah diimplementasikan oleh Anggota 1.
 */
export function getRemainingPayment(order, pengaturan) {
  // TODO Anggota 1: gunakan calculateDenda dari orderCalculations.js.
}

/**
 * Validasi metode, jumlah positif, status order, dan batas sisa tagihan.
 * @param {{ order: object, pengaturan?: object, metode: string, jumlah_bayar: unknown }} params
 * @returns {{ metode: string, jumlah_bayar: number }} Setelah diimplementasikan.
 * @throws {Error} Dengan statusCode 400 bila pembayaran tidak sah.
 */
export function validatePayment({ order, pengaturan, metode, jumlah_bayar }) {
  // TODO Anggota 1: cek jumlah terhadap data tersimpan di dalam transaksi pemanggil.
}
