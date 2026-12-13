import { BadgeCheck, Inbox, PackageCheck, WashingMachine } from 'lucide-react';

// Satu sumber tema untuk 4 tahap order, dipakai dashboard admin dan pelanggan
export const STATUS_THEME = {
  Diterima: {
    icon: Inbox,
    iconClass: 'bg-[#cfe6fb] text-navy',
    dot: 'bg-navy',
    color: '#12384B',
    hint: 'Menunggu diproses',
  },
  Diproses: {
    icon: WashingMachine,
    iconClass: 'bg-aqua/25 text-aqua-deep',
    dot: 'bg-aqua',
    color: '#28C4BD',
    hint: 'Sedang dicuci',
  },
  Selesai: {
    icon: BadgeCheck,
    iconClass: 'bg-sun/40 text-[#8a5a00]',
    dot: 'bg-sun',
    color: '#FFC64A',
    hint: 'Siap diambil',
  },
  Diambil: {
    icon: PackageCheck,
    iconClass: 'bg-emerald-100 text-emerald-700',
    dot: 'bg-emerald-500',
    color: '#34D399',
    hint: 'Sudah diterima',
  },
};

export const STATUS_ORDER = ['Diterima', 'Diproses', 'Selesai', 'Diambil'];
