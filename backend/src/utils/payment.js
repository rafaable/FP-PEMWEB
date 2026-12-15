import { enrichOrder } from './orderCalculations.js';

export function getRemainingPayment(order, pengaturan) {
  const enriched = enrichOrder(order, pengaturan);
  return enriched.sisa_pembayaran;
}

export function validatePayment({ order, pengaturan, metode, jumlah_bayar }) {
  if (order.status === 'Dibatalkan') {
    const err = new Error('Order yang dibatalkan tidak dapat menerima pembayaran.');
    err.statusCode = 400;
    throw err;
  }

  if (!['Tunai', 'QRIS', 'Transfer'].includes(metode)) {
    const err = new Error('Metode pembayaran harus Tunai, QRIS, atau Transfer.');
    err.statusCode = 400;
    throw err;
  }

  const amount = Number(jumlah_bayar);

  if (!Number.isFinite(amount) || amount <= 0) {
    const err = new Error('Jumlah pembayaran harus lebih dari 0.');
    err.statusCode = 400;
    throw err;
  }

  const remaining = getRemainingPayment(order, pengaturan);

  if (remaining <= 0) {
    const err = new Error('Order ini sudah lunas.');
    err.statusCode = 400;
    throw err;
  }

  if (amount > remaining) {
    const err = new Error(
      `Jumlah pembayaran melebihi sisa tagihan sebesar Rp${remaining.toLocaleString('id-ID')}.`
    );
    err.statusCode = 400;
    throw err;
  }

  return {
    metode,
    jumlah_bayar: amount,
  };
}
