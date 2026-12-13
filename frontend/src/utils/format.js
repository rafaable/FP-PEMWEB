export function formatRupiah(amount) {
  const num = Number(amount || 0);
  return 'Rp' + Math.round(num).toLocaleString('id-ID');
}

export function formatTanggal(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTanggalWaktu(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  const datePart = d.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} pukul ${timePart} WIB`;
}

export function formatWhatsAppUrl(phone, text = '') {
  let clean = String(phone || '').replace(/\D/g, '');
  if (clean.startsWith('0')) {
    clean = '62' + clean.slice(1);
  }
  const encoded = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${clean}${encoded}`;
}

export const STATUS_STYLES = {
  Diterima: {
    bg: 'bg-[#cfe6fb]/60 text-navy border-[#cfe6fb]',
    dot: 'bg-navy',
    cardBorder: 'border-t-4 border-t-navy',
  },
  Diproses: {
    bg: 'bg-aqua/15 text-aqua-deep border-aqua/30',
    dot: 'bg-aqua',
    cardBorder: 'border-t-4 border-t-aqua',
  },
  Selesai: {
    bg: 'bg-sun/25 text-[#8a5a00] border-sun/50',
    dot: 'bg-sun-deep',
    cardBorder: 'border-t-4 border-t-sun',
  },
  Diambil: {
    bg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
    cardBorder: 'border-t-4 border-t-emerald-500',
  },
  Dibatalkan: {
    bg: 'bg-rose-100 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
    cardBorder: 'border-t-4 border-t-rose-400',
  },
};

export const PAYMENT_STYLES = {
  Lunas: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Sebagian: 'bg-amber-100 text-amber-800 border-amber-200',
  'Belum Bayar': 'bg-rose-100 text-rose-700 border-rose-200',
  Dibatalkan: 'bg-sky text-deep border-line',
  Dikembalikan: 'bg-purple-100 text-purple-800 border-purple-200',
};

export function getGreeting(date = new Date()) {
  const h = date.getHours();
  if (h < 11) return 'pagi';
  if (h < 15) return 'siang';
  if (h < 18) return 'sore';
  return 'malam';
}

export function formatTanggalLengkap(date = new Date()) {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
