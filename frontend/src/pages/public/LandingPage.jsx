import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  BedDouble,
  CheckCircle2,
  ChevronDown,
  Clock,
  Droplets,
  Inbox,
  Info,
  Layers,
  MapPin,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Shirt,
  Sparkles,
  Timer,
  Truck,
  WashingMachine,
  Wind,
  Zap,
} from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { formatRupiah, formatWhatsAppUrl } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import { ErrorBanner, LoadingSpinner } from '../../components/StateViews';
import { BubbleDecor, SparkleMark } from '../../components/BubbleDecor';

const CARD =
  'rounded-[32px] border border-line/70 bg-white/90 p-6 shadow-[0_28px_60px_-46px_rgba(18,56,75,0.55)] backdrop-blur-sm sm:p-8';

const QUEUE_STATS = [
  {
    key: 'Diterima',
    label: 'Diterima',
    hint: 'Order yang baru masuk dan menunggu untuk dikerjakan.',
    icon: Inbox,
    iconClass: 'bg-[#cfe6fb] text-navy',
    dot: 'bg-navy',
    badge: 'Menunggu diproses',
  },
  {
    key: 'Diproses',
    label: 'Diproses',
    hint: 'Order yang sedang dalam proses pencucian.',
    icon: WashingMachine,
    iconClass: 'bg-aqua/25 text-aqua-deep',
    dot: 'bg-aqua',
    badge: 'Sedang dicuci',
  },
  {
    key: 'Selesai',
    label: 'Selesai',
    hint: 'Cucian sudah selesai dan siap diambil atau diantar.',
    icon: BadgeCheck,
    iconClass: 'bg-sun/40 text-[#8a5a00]',
    dot: 'bg-sun',
    badge: 'Siap diambil',
  },
  {
    key: 'Diambil',
    label: 'Diambil',
    hint: 'Cucian sudah diambil atau diterima pelanggan.',
    icon: PackageCheck,
    iconClass: 'bg-emerald-100 text-emerald-700',
    dot: 'bg-emerald-500',
    badge: 'Sudah diterima',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Berapa minimal dan maksimal order layanan kiloan?',
    a: 'Minimal pencucian layanan kiloan adalah 1 kg. Untuk menjaga kualitas pengerjaan, batas maksimal total layanan kiloan dalam satu order adalah 50 kg.',
  },
  {
    q: 'Apa perbedaan paket Reguler dan Express?',
    a: 'Paket Reguler cocok untuk kebutuhan harian dengan tarif lebih hemat (estimasi 1–4 hari tergantung layanan). Paket Express memprioritaskan antrean Anda dengan pengerjaan mulai 6 jam untuk Cuci Mamel & Cuci Kering.',
  },
  {
    q: 'Bagaimana ketentuan batas waktu pengambilan dan denda?',
    a: 'Pelanggan memiliki batas waktu 7 hari setelah cucian berstatus Selesai untuk mengambil cucian tanpa biaya tambahan. Mulai hari ke-8 setelah selesai, dikenakan denda penyimpanan Rp2.000/hari dengan batas maksimal 50% dari subtotal order.',
  },
  {
    q: 'Apakah tersedia layanan antar-jemput?',
    a: 'Ya, saat membuat order Anda dapat memilih metode Antar di Tempat maupun Antar-Jemput ke alamat Anda di area Depok dan sekitarnya.',
  },
];

const HERO_FEATURES = [
  { icon: Zap, title: 'Proses Cepat', description: 'Selesai sesuai estimasi, tersedia Express 6 jam.' },
  { icon: ShieldCheck, title: 'Hasil Bersih & Rapi', description: 'Wangi, higienis, dan terawat maksimal.' },
  { icon: Truck, title: 'Layanan Fleksibel', description: 'Bisa antar di tempat atau antar-jemput.' },
];

const HERO_BUBBLES = [
  { size: 64, top: '3%', left: '-3%', opacity: 0.8, tone: 'blue', duration: 18, drift: 16, rise: -28 },
  { size: 46, bottom: '16%', left: '3%', opacity: 0.85, tone: 'aqua', duration: 15, drift: 14, rise: -30 },
  { size: 62, top: '5%', right: '1%', opacity: 0.8, tone: 'blue', duration: 17, drift: -16, rise: -26 },
  { size: 40, bottom: '22%', right: '3%', opacity: 0.85, tone: 'aqua', delay: 0.7, duration: 14, drift: -12, rise: -28 },
  { size: 46, top: '40%', left: '46%', opacity: 0.7, tone: 'navy', delay: 1.2, duration: 13, rise: -24 },
  { size: 37, top: '12%', left: '22%', opacity: 0.8, tone: 'aqua', delay: 0.4, duration: 12, rise: -22 },
  { size: 30, top: '58%', left: '30%', opacity: 0.75, tone: 'blue', delay: 1.9, duration: 11, rise: -22 },
  { size: 42, bottom: '10%', left: '38%', opacity: 0.7, tone: 'navy', delay: 0.9, duration: 15, drift: 12 },
  { size: 27, top: '9%', right: '28%', opacity: 0.8, tone: 'navy', delay: 1.5, duration: 10, rise: -20 },
  { size: 33, bottom: '30%', right: '24%', opacity: 0.7, tone: 'blue', delay: 2.3, duration: 16, drift: -14 },
  { size: 22, top: '30%', right: '8%', opacity: 0.85, tone: 'aqua', delay: 0.2, duration: 9, rise: -18 },
  { size: 19, top: '24%', left: '8%', opacity: 0.85, tone: 'navy', delay: 1.1, duration: 9, rise: -18 },
  { size: 16, top: '50%', left: '6%', opacity: 0.85, tone: 'aqua', delay: 2.6, duration: 8, rise: -16 },
  { size: 14, bottom: '36%', left: '18%', opacity: 0.85, tone: 'blue', delay: 0.6, duration: 8 },
  { size: 13, top: '18%', left: '52%', opacity: 0.85, tone: 'aqua', delay: 1.7, duration: 8 },
  { size: 11, bottom: '18%', right: '16%', opacity: 0.9, tone: 'navy', delay: 2.1, duration: 7 },
  { size: 10, top: '46%', right: '40%', opacity: 0.9, tone: 'aqua', delay: 0.3, duration: 7 },
  { size: 18, top: '68%', right: '12%', opacity: 0.85, tone: 'blue', delay: 1.4, duration: 9 },
  { size: 34, top: '2%', left: '60%', opacity: 0.7, tone: 'aqua', delay: 2.8, duration: 14, drift: -10 },
  { size: 24, bottom: '4%', left: '14%', opacity: 0.8, tone: 'navy', delay: 0.5, duration: 12 },
];

const SECTION_A = [
  { size: 48, top: '6%', left: '-2%', opacity: 0.7, tone: 'blue', duration: 17, drift: 12, rise: -22 },
  { size: 24, top: '26%', left: '5%', opacity: 0.8, tone: 'aqua', delay: 0.8, duration: 10 },
  { size: 11, top: '60%', left: '3%', opacity: 0.85, tone: 'navy', delay: 1.6, duration: 8 },
  { size: 32, bottom: '6%', left: '9%', opacity: 0.6, tone: 'aqua', delay: 0.4, duration: 15, drift: 10 },
  { size: 36, top: '10%', right: '3%', opacity: 0.65, tone: 'aqua', delay: 1.2, duration: 16, drift: -12 },
  { size: 18, top: '44%', right: '6%', opacity: 0.8, tone: 'blue', delay: 2.2, duration: 9 },
  { size: 32, bottom: '8%', right: '8%', opacity: 0.6, tone: 'navy', delay: 0.6, duration: 13 },
  { size: 10, bottom: '30%', right: '14%', opacity: 0.9, tone: 'aqua', delay: 1.9, duration: 7 },
];

const SECTION_B = [
  { size: 35, top: '8%', right: '-1%', opacity: 0.7, tone: 'blue', duration: 16, drift: -12, rise: -22 },
  { size: 21, top: '30%', right: '5%', opacity: 0.8, tone: 'aqua', delay: 0.9, duration: 10 },
  { size: 11, top: '66%', right: '3%', opacity: 0.85, tone: 'navy', delay: 1.7, duration: 8 },
  { size: 46, bottom: '8%', right: '10%', opacity: 0.6, tone: 'aqua', delay: 0.3, duration: 14, drift: -10 },
  { size: 52, top: '4%', left: '2%', opacity: 0.6, tone: 'aqua', delay: 1.1, duration: 18, drift: 12 },
  { size: 16, top: '40%', left: '5%', opacity: 0.85, tone: 'navy', delay: 2.0, duration: 9 },
  { size: 35, bottom: '10%', left: '7%', opacity: 0.65, tone: 'blue', delay: 0.5, duration: 13 },
  { size: 10, bottom: '34%', left: '13%', opacity: 0.9, tone: 'aqua', delay: 1.5, duration: 7 },
];

const EXPRESS_BUBBLES = [
  { size: 60, top: '-10%', right: '-12%', opacity: 0.4, tone: 'white', duration: 16, drift: -10 },
  { size: 29, top: '38%', right: '8%', opacity: 0.5, tone: 'white', delay: 0.8, duration: 10 },
  { size: 30, bottom: '-6%', left: '-6%', opacity: 0.4, tone: 'white', delay: 1.4, duration: 14 },
  { size: 13, top: '58%', left: '10%', opacity: 0.6, tone: 'aqua', delay: 0.4, duration: 8 },
];

const KILOAN_ICONS = [
  ['mamel', Droplets],
  ['kering', Wind],
  ['lipat', Layers],
  ['setrika', Sparkles],
];

const pickIcon = (name, table, fallback) => {
  const key = (name || '').toLowerCase();
  const hit = table.find(([word]) => key.includes(word));
  return hit ? hit[1] : fallback;
};

const SATUAN_ICONS = [
  ['selimut', BedDouble],
  ['bed', BedDouble],
  ['sprei', BedDouble],
];

function ServiceCardHeader({ icon: Icon, title, paket, note, tint, tile }) {
  return (
    <div className={`relative overflow-hidden rounded-[24px] p-4 sm:p-5 ${tint}`}>
      <span className="pointer-events-none absolute -right-5 -top-6 h-24 w-24 rounded-full border-2 border-white/80" />
      <span className="pointer-events-none absolute right-10 top-9 h-5 w-5 rounded-full border-2 border-white/90" />
      <div className="relative flex items-center gap-3.5">
        <span
          className={`flex h-12 w-12 shrink-0 -rotate-6 items-center justify-center rounded-2xl text-navy shadow-[0_10px_20px_-12px_rgba(18,56,75,0.6)] ${tile}`}
        >
          <Icon className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-[22px] font-semibold leading-7 text-navy">{title}</h3>
          <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-navy ring-1 ring-navy/10">
            <span className="h-1.5 w-1.5 rounded-full bg-aqua" />
            {paket}
          </span>
        </div>
      </div>
      {note && <p className="relative mt-3 text-xs font-semibold text-deep">{note}</p>}
    </div>
  );
}

function ServiceTable({ items, nameHead, priceHead, icons, fallback, tone }) {
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full border-separate border-spacing-y-2 text-sm">
        <thead>
          <tr className="text-left text-[11px] font-bold uppercase tracking-[0.1em] text-muted">
            <th className="px-3 pb-0.5 font-bold">{nameHead}</th>
            <th className="px-3 pb-0.5 font-bold">{priceHead}</th>
            <th className="px-3 pb-0.5 font-bold">Estimasi</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const Icon = pickIcon(item.nama_layanan, icons, fallback);
            return (
              <tr key={item.id_layanan} className="[&>td]:transition-colors hover:[&>td]:border-aqua/60">
                <td className="rounded-l-2xl border-y border-l border-line/70 bg-white px-3 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-navy ${tone}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-semibold leading-snug text-navy">{item.nama_layanan}</span>
                  </div>
                </td>
                <td className="whitespace-nowrap border-y border-line/70 bg-white px-3 py-3 font-display text-base font-semibold text-navy">
                  {formatRupiah(item.harga_satuan)}
                </td>
                <td className="rounded-r-2xl border-y border-r border-line/70 bg-white px-3 py-3">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-sky px-2.5 py-1 text-xs font-semibold text-deep">
                    <Clock className="h-3 w-3 shrink-0" />
                    {item.estimasi_teks}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function LandingPage() {
  useScrollReveal();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.hash]);

  const [paket, setPaket] = useState('Reguler');
  const [layanan, setLayanan] = useState([]);
  const [loadingLayanan, setLoadingLayanan] = useState(true);
  const [layananError, setLayananError] = useState('');

  const [queueData, setQueueData] = useState({
    counts: { Diterima: 0, Diproses: 0, Selesai: 0, Diambil: 0 },
    info: null,
  });
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  const loadLayanan = async () => {
    try {
      setLoadingLayanan(true);
      setLayananError('');
      const res = await apiFetch('/layanan');
      setLayanan(res.data || []);
    } catch (err) {
      setLayananError(err.message);
    } finally {
      setLoadingLayanan(false);
    }
  };

  const loadQueue = async () => {
    try {
      const res = await apiFetch('/public/queue-summary');
      setQueueData(res);
    } catch {
      // silent retry on interval
    } finally {
      setLoadingQueue(false);
    }
  };

  useEffect(() => {
    loadLayanan();
    loadQueue();
    const timer = setInterval(loadQueue, 10000);
    return () => clearInterval(timer);
  }, []);

  const handleCuciSekarang = () => {
    if (!user) {
      navigate('/login', {
        state: {
          from: '/app/order/baru',
          notice: 'Kamu harus login terlebih dahulu^^',
        },
      });
      return;
    }
    if (user.role === 'KARYAWAN') {
      navigate('/admin/order/baru');
      return;
    }
    navigate('/app/order/baru');
  };

  const kiloanFiltered = layanan.filter(
    (l) => l.tipe_layanan === 'Kiloan' && l.paket === paket
  );
  const satuanPreview = layanan
    .filter((l) => l.tipe_layanan === 'Satuan' && l.paket === paket)
    .slice(0, 5);

  const info = queueData.info || {
    nama_laundry: 'BUIH Laundry',
    alamat: 'Jl. Raya Kaliraya No. 12, Kec. Beji, Depok, Kota Depok',
    jam_operasional: 'Senin – Sabtu, 08.00 – 20.00 WIB',
    no_whatsapp: '6281234567890',
    batas_pengambilan_hari: 7,
    denda_per_hari: 2000,
    maks_denda_persen: 50,
  };

  return (
    <div className="public-canvas overflow-x-hidden">
      {/* 1. Hero Section */}
      <section className="hero-atmosphere relative isolate overflow-hidden">
        <div className="hero-dots absolute inset-0 opacity-35" aria-hidden="true" />
        <BubbleDecor items={HERO_BUBBLES} />

        <SparkleMark
          className="buih-sparkle absolute right-[16%] top-[13%] hidden text-sun sm:block"
          size={14}
          style={{ '--buih-delay': '0.6s' }}
        />
        <SparkleMark
          className="buih-sparkle absolute bottom-[22%] left-1/2 hidden text-sun sm:block"
          size={16}
          style={{ '--buih-delay': '1.4s' }}
        />
        <SparkleMark
          className="buih-sparkle absolute left-[5%] top-[16%] hidden text-aqua md:block"
          size={12}
          style={{ '--buih-delay': '2s' }}
        />

        <div className="buih-container relative z-10 grid grid-cols-1 items-center gap-12 pb-28 pt-12 sm:pt-16 lg:min-h-[640px] lg:grid-cols-[1.05fr_0.95fr] lg:gap-20 lg:pb-32 lg:pt-20">
          <div data-reveal="left" className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/55 px-3.5 py-1.5 text-xs font-semibold text-deep backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-aqua-deep" />
              BUIH Laundry &amp; Dry Cleaning
            </span>

            <h1 className="mt-5 font-display text-[35px] font-semibold leading-[1.06] tracking-tight text-navy sm:text-[46px] sm:leading-[1.04] lg:text-[58px] lg:leading-[64px]">
              Urusan Cucian?
              <br />
              <span className="aqua-underline text-aqua">BUIH-in</span> aja !
            </h1>

            <p className="mt-5 max-w-[33rem] text-base leading-7 text-deep">
              Layanan laundry terpercaya dengan hasil bersih, rapi, dan tepat waktu. Tersedia
              layanan antar di tempat maupun antar-jemput sesuai kebutuhanmu.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleCuciSekarang}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-sun px-6 py-3.5 text-sm font-semibold text-navy transition-all duration-200 hover:bg-sun-deep active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2 sm:w-auto"
              >
                <Sparkles className="h-4 w-4" />
                Cuci Sekarang | Pesan Antar-Jemput
              </button>
              <Link
                to="/layanan"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-navy-deep active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua focus-visible:ring-offset-2 sm:w-auto"
              >
                Lihat Layanan
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <ul className="mt-9 space-y-3.5 border-t border-navy/10 pt-6">
              {HERO_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <li key={feature.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/65 text-aqua-deep ring-1 ring-white/90">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-navy">{feature.title}</h3>
                      <p className="mt-0.5 text-xs leading-5 text-muted">{feature.description}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-[390px] lg:max-w-[440px]">
            <div className="pointer-events-none absolute inset-x-5 top-8 h-[74%] rotate-6 rounded-[11rem_11rem_2rem_2rem] bg-[#cfeaff]/55" />
            <div className="relative z-10 foam-arch overflow-hidden border-[6px] border-white/85 bg-white shadow-[0_30px_70px_-45px_rgba(18,56,75,0.7)]">
              <img
                src="/images/hero-laundry.jpg"
                alt="BUIH Laundry - Handuk bersih terlipat rapi"
                className="h-[330px] w-full object-cover object-center sm:h-[420px] lg:h-[470px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/60 via-navy/5 to-white/10" />
              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-full bg-white/92 px-4 py-2.5 backdrop-blur">
                <span className="text-[11px] font-semibold leading-tight text-navy">
                  Tracking status order real-time dari HP
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-aqua-deep">
                  <span className="h-1.5 w-1.5 rounded-full bg-aqua" />
                  Live
                </span>
              </div>
            </div>

            <div className="absolute -left-4 top-14 z-20 hidden items-center gap-2 rounded-2xl border border-white/80 bg-white/90 px-3.5 py-2.5 text-xs font-semibold text-navy shadow-[0_14px_32px_-24px_rgba(18,56,75,0.65)] backdrop-blur sm:flex">
              <Zap className="h-4 w-4 text-sun-deep" />
              Express 6 jam
            </div>
            <div className="absolute -right-3 bottom-24 z-20 hidden rounded-2xl border border-white/15 bg-navy/90 px-3.5 py-2.5 text-xs font-semibold text-white shadow-[0_14px_32px_-24px_rgba(18,56,75,0.8)] backdrop-blur sm:block">
              Antar-jemput tersedia
            </div>
          </div>
        </div>

        <SparkleMark
          className="buih-sparkle absolute right-[34%] top-[8%] hidden text-aqua md:block"
          size={13}
          style={{ '--buih-delay': '1s' }}
        />
        <SparkleMark
          className="buih-sparkle absolute bottom-[30%] left-[8%] hidden text-sun sm:block"
          size={15}
          style={{ '--buih-delay': '2.4s' }}
        />
        <SparkleMark
          className="buih-sparkle absolute bottom-[26%] right-[6%] hidden text-aqua md:block"
          size={12}
          style={{ '--buih-delay': '3s' }}
        />

        <svg
          viewBox="0 0 1440 96"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-px z-[1] block h-12 w-full text-soft sm:h-16 lg:h-24"
        >
          <path
            fill="currentColor"
            d="M0,52 C220,96 460,8 740,46 C1000,82 1220,18 1440,60 L1440,96 L0,96 Z"
          />
        </svg>
      </section>

      {/* 2. Tentang Laundry */}
      <section id="tentang-kami" className="relative overflow-hidden">
        <BubbleDecor items={SECTION_A} seed={2} />
        <div className="buih-container relative z-10 py-16 sm:py-20 lg:py-24">
          <div data-reveal="stagger" className="grid grid-cols-1 gap-9 lg:grid-cols-[1fr_0.95fr] lg:items-center lg:gap-20">
            <div className="max-w-2xl">
              <h2 className="font-display text-[30px] font-semibold leading-[1.15] text-navy sm:text-4xl lg:text-[40px] lg:leading-[48px]">
                Tentang <span className="aqua-underline text-aqua">BUIH</span>
              </h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-deep/90 sm:text-lg">
                BUIH adalah layanan laundry modern terpercaya yang memberikan kemudahan mencuci
                dengan proses yang praktis, cepat, dan transparan.
              </p>
            </div>

            <div className="border-l-2 border-aqua/40 pl-5 sm:pl-7">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-aqua-deep" />
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Outlet</span>
                  <p className="mt-0.5 text-sm font-medium leading-6 text-navy">{info.alamat}</p>
                </div>
              </div>
              <div className="mt-4 flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-aqua-deep" />
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Jam Operasional</span>
                  <p className="mt-0.5 text-sm font-medium leading-6 text-navy">{info.jam_operasional}</p>
                </div>
              </div>
              <a
                href={formatWhatsAppUrl(
                  info.no_whatsapp,
                  'Halo BUIH Laundry, saya ingin bertanya tentang layanan laundry.'
                )}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-wa px-5 py-3 text-sm font-semibold text-white shadow-[0_16px_36px_-24px_rgba(37,211,102,0.9)] transition-all duration-200 hover:bg-wa-deep active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wa focus-visible:ring-offset-2"
              >
                <MessageCircle className="h-4.5 w-4.5" />
                Hubungi Kami
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Layanan Unggulan */}
      <section className="relative overflow-hidden">
        <BubbleDecor items={SECTION_B} />
        <div className="buih-container relative z-10 space-y-6 pb-16 sm:pb-20 lg:pb-24">
          <div data-reveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-[30px] font-semibold leading-[1.15] text-navy sm:text-4xl lg:text-[40px] lg:leading-[48px]">
                Layanan Unggulan
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                Pilih layanan sesuai kebutuhanmu, dengan harga transparan dan estimasi yang jelas.
              </p>
            </div>
            <div className="inline-flex self-start rounded-full border border-line bg-white p-1 sm:self-auto">
              {['Reguler', 'Express'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPaket(p)}
                  className={`cursor-pointer rounded-full px-5 py-2 text-sm font-semibold transition-all duration-200 ${
                    paket === p
                      ? 'bg-navy text-white shadow-sm'
                      : 'text-muted hover:text-navy'
                  }`}
                >
                  {p === 'Express' ? '⚡ Express' : 'Reguler'}
                </button>
              ))}
            </div>
          </div>

          {layananError && <ErrorBanner message={layananError} onRetry={loadLayanan} />}

          {loadingLayanan ? (
            <LoadingSpinner label="Memuat daftar layanan..." />
          ) : (
            <div data-reveal="stagger" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Layanan Kiloan */}
              <div className="rounded-[32px] border border-line/70 bg-white/90 p-3 shadow-[0_28px_60px_-46px_rgba(18,56,75,0.55)] sm:p-4 lg:col-span-5">
                <ServiceCardHeader
                  icon={WashingMachine}
                  title="Layanan Kiloan"
                  paket={paket}
                  note="Min 1 kg · Maks 50 kg"
                  tint="bg-[#dff5f4]"
                  tile="bg-aqua"
                />
                <ServiceTable
                  items={kiloanFiltered}
                  nameHead="Jenis Layanan"
                  priceHead="Harga / Kg"
                  icons={KILOAN_ICONS}
                  fallback={WashingMachine}
                  tone="bg-[#dff5f4]"
                />
              </div>

              {/* Layanan Satuan */}
              <div className="rounded-[32px] border border-line/70 bg-white/90 p-3 shadow-[0_28px_60px_-46px_rgba(18,56,75,0.55)] sm:p-4 lg:col-span-4">
                <ServiceCardHeader
                  icon={Shirt}
                  title="Layanan Satuan"
                  paket={paket}
                  note="Per Item"
                  tint="bg-[#fff1d0]"
                  tile="bg-sun"
                />
                <ServiceTable
                  items={satuanPreview}
                  nameHead="Jenis Barang"
                  priceHead="Harga"
                  icons={SATUAN_ICONS}
                  fallback={Shirt}
                  tone="bg-[#fff1d0]"
                />
              </div>

              {/* Persuasive Express Card */}
              <div className="relative flex flex-col justify-between overflow-hidden rounded-[32px] bg-navy p-6 text-white lg:col-span-3">
                <BubbleDecor items={EXPRESS_BUBBLES} extra={3} tones={['white', 'aqua']} />
                <div className="relative z-10">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-sun ring-1 ring-white/10">
                    <Timer className="h-3.5 w-3.5" />
                    Paket Prioritas
                  </span>
                  <span className="mt-5 flex h-14 w-14 -rotate-6 items-center justify-center rounded-full bg-sun text-navy shadow-[0_14px_26px_-14px_rgba(255,198,74,0.9)]">
                    <Zap className="h-7 w-7" />
                  </span>
                  <h3 className="mt-5 font-display text-[28px] font-semibold leading-9 text-white">
                    Pilih Paket <span className="text-sun">Express, Anti Ngaret!</span>
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-white/75">
                    Butuh pakaian bersih dalam hitungan jam? Paket Express kami selesai mulai 6 jam
                    dengan kualitas cuci dan setrika tetap terjaga.
                  </p>
                </div>
                <Link
                  to="/layanan"
                  className="relative z-10 mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-sun px-4 py-3 text-sm font-semibold text-navy transition-all duration-200 hover:bg-sun-deep active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
                >
                  Lihat Semua Layanan
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}

          {/* Perbandingan Paket Reguler vs Express */}
          <div data-reveal="stagger" className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex items-start gap-4 rounded-3xl border border-line/70 bg-white/90 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky text-xs font-bold text-navy ring-1 ring-white/80">
                REG
              </div>
              <div>
                <h4 className="text-base font-semibold text-navy">
                  Paket Reguler — Hemat &amp; Terjadwal
                </h4>
                <p className="mt-1.5 text-sm leading-6 text-muted">
                  Mulai Rp4.000/kg dengan estimasi 1–3 hari untuk kiloan dan 2–4 hari untuk satuan.
                  Cocok untuk cucian rutin mingguan.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4 rounded-3xl border border-line/70 bg-white/90 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-aqua text-xs font-bold text-white ring-1 ring-white/80">
                EXP
              </div>
              <div>
                <h4 className="text-base font-semibold text-navy">
                  Paket Express — Prioritas Anti Ngaret
                </h4>
                <p className="mt-1.5 text-sm leading-6 text-muted">
                  Mulai Rp6.000/kg dengan pengerjaan cepat mulai 6 jam (Cuci Mamel / Kering) hingga
                  1–2 hari untuk layanan bedcover dan jas.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Cara Kerja Laundry */}
      <section id="cara-kerja" className="relative overflow-hidden">
        <BubbleDecor items={SECTION_A} seed={3} />
        <div className="buih-container relative z-10 space-y-8 py-16 sm:py-20 lg:py-24">
          <div data-reveal>
            <h2 className="font-display text-[30px] font-semibold leading-[1.15] text-navy sm:text-4xl lg:text-[40px] lg:leading-[48px]">
              Cara Kerja Laundry
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
              Ikuti cara mudah menggunakan layanan BUIH Laundry untuk dua prosedur pengantaran.
            </p>
          </div>

          <div data-reveal="stagger" className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
            {/* Antar di Tempat */}
            <div className={CARD}>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-navy px-3.5 py-1.5 text-xs font-semibold text-white">
                  Antar di Tempat
                </span>
                <span className="h-px flex-1 bg-navy/10" />
              </div>
              <ol className="mt-6">
                {[
                  { step: '1', text: 'Pilih layanan & buat order' },
                  { step: '2', text: 'Antar & timbang di outlet' },
                  { step: '3', text: 'Proses pencucian & pantau status' },
                  { step: '4', text: 'Ambil cucian dengan nota' },
                ].map((s, idx, arr) => (
                  <li key={s.step} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-aqua text-xs font-bold text-white ring-4 ring-white/60">
                        {s.step}
                      </span>
                      {idx !== arr.length - 1 && <span className="mt-1 w-px flex-1 bg-line" />}
                    </div>
                    <p
                      className={`pt-1.5 text-sm font-semibold leading-snug text-navy ${
                        idx === arr.length - 1 ? '' : 'pb-6'
                      }`}
                    >
                      {s.text}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Antar-Jemput */}
            <div className={CARD}>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-aqua px-3.5 py-1.5 text-xs font-semibold text-white">
                  Antar-Jemput
                </span>
                <span className="h-px flex-1 bg-navy/10" />
              </div>
              <ol className="mt-6">
                {[
                  { step: '1', text: 'Buat pesanan antar-jemput' },
                  { step: '2', text: 'Kurir jemput & timbang cucian' },
                  { step: '3', text: 'Proses pencucian & update status' },
                  { step: '4', text: 'Cucian diantar kembali rapi' },
                ].map((s, idx, arr) => (
                  <li key={s.step} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white ring-4 ring-white/60">
                        {s.step}
                      </span>
                      {idx !== arr.length - 1 && <span className="mt-1 w-px flex-1 bg-line" />}
                    </div>
                    <p
                      className={`pt-1.5 text-sm font-semibold leading-snug text-navy ${
                        idx === arr.length - 1 ? '' : 'pb-6'
                      }`}
                    >
                      {s.text}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Ketentuan Layanan & Status Antrean Hari Ini */}
      <section id="ketentuan" className="relative overflow-hidden">
        <BubbleDecor items={SECTION_B} seed={4} />
        <div className="buih-container relative z-10 py-16 sm:py-20 lg:py-24">
          <div data-reveal="stagger" className="grid grid-cols-1 gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-8">
            {/* Ketentuan Layanan */}
            <div className={CARD}>
              <h2 className="font-display text-2xl font-semibold text-navy">Ketentuan Layanan</h2>
              <ul className="mt-5 space-y-4 text-sm leading-6 text-deep/90">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-aqua" />
                  <span>
                    Minimal pencucian layanan kiloan adalah <strong>1 kg</strong> dan maksimal{' '}
                    <strong>50 kg</strong> per order.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-aqua" />
                  <span>
                    Layanan satuan berlaku untuk barang tertentu (jas, jaket, kebaya, bed cover,
                    sprei, gorden, selimut, handuk).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-aqua" />
                  <span>
                    Batas waktu pengambilan cucian adalah{' '}
                    <strong>{info.batas_pengambilan_hari} hari</strong> setelah status Selesai.
                    Mulai hari ke-8 dikenakan denda{' '}
                    <strong>{formatRupiah(info.denda_per_hari)}/hari</strong> (maks{' '}
                    {info.maks_denda_persen}% subtotal).
                  </span>
                </li>
              </ul>
            </div>

            {/* Status Antrean Hari Ini */}
            <div className={CARD}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="h-8 w-3.5 rounded-md bg-sun" aria-hidden="true" />
                  <h2 className="font-display text-2xl font-semibold text-navy">
                    Status Antrean Hari Ini
                  </h2>
                </div>
                <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-deep shadow-[0_8px_20px_-12px_rgba(18,56,75,0.5)]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aqua/60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-aqua" />
                  </span>
                  Live · diperbarui tiap 10 detik
                </span>
              </div>

              {loadingQueue ? (
                <LoadingSpinner label="Memuat status antrean..." />
              ) : (
                <div data-reveal="stagger" className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-0">
                  {QUEUE_STATS.map((stat, idx) => {
                    const Icon = stat.icon;
                    return (
                      <div
                        key={stat.key}
                        className={`min-w-0 ${
                          idx > 0 ? 'sm:border-l sm:border-line sm:pl-5' : ''
                        } ${idx < QUEUE_STATS.length - 1 ? 'sm:pr-3' : ''}`}
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full shadow-[0_8px_18px_-10px_rgba(18,56,75,0.5)] ${stat.iconClass}`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-muted">
                          {stat.label}
                          <span title={stat.hint} className="cursor-help text-muted/70">
                            <Info className="h-3.5 w-3.5" aria-label={stat.hint} />
                          </span>
                        </div>
                        <div className="mt-1 font-display text-4xl font-semibold leading-none text-navy sm:text-[44px]">
                          {queueData.counts?.[stat.key] ?? 0}
                        </div>
                        <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-muted shadow-[0_6px_14px_-8px_rgba(18,56,75,0.45)]">
                          <span className={`h-1.5 w-1.5 rounded-full ${stat.dot}`} />
                          {stat.badge}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6. FAQ & Lokasi Outlet */}
      <section id="faq" className="relative overflow-hidden">
        <BubbleDecor items={SECTION_A} seed={5} />
        <div className="buih-container relative z-10 py-16 sm:py-20 lg:py-24">
          <div data-reveal="stagger" className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
            <div className={CARD}>
              <h2 className="font-display text-2xl font-semibold text-navy">
                Pertanyaan Umum (FAQ)
              </h2>
              <div className="mt-5 divide-y divide-line/80">
                {FAQ_ITEMS.map((item, idx) => (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 text-left text-sm font-semibold text-navy transition-colors hover:text-aqua-deep"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-aqua-deep transition-transform duration-200 ${
                          openFaq === idx ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openFaq === idx && (
                      <p className="mt-2 max-w-xl text-sm leading-6 text-muted">{item.a}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className={CARD}>
              <h2 className="font-display text-2xl font-semibold text-navy">
                Lokasi Outlet BUIH
              </h2>
              <p className="mt-1.5 text-sm text-muted">{info.alamat}</p>
              <div className="mt-4 overflow-hidden rounded-[28px] border-[5px] border-white/85 bg-sky shadow-[0_24px_55px_-45px_rgba(18,56,75,0.8)]">
                <iframe
                  title="Peta Lokasi BUIH Laundry"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=106.815%2C-6.382%2C106.845%2C-6.358&layer=mapnik"
                  className="h-56 w-full border-0"
                  loading="lazy"
                />
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>{info.jam_operasional}</span>
                <a
                  href={formatWhatsAppUrl(
                    info.no_whatsapp,
                    'Halo BUIH Laundry, mohon share lokasi outlet.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-deep transition-colors hover:text-navy hover:underline"
                >
                  Tanya Arah via WhatsApp →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}