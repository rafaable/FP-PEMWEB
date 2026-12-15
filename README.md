# BUIH Laundry — Sistem Informasi Manajemen Laundry

Proyek Akhir Pemrograman Web (ET234305 · Semester 3 · Departemen Teknologi Informasi ITS).

Aplikasi web terintegrasi berbasis **React + Vite + Tailwind CSS** (Frontend) dan **Node.js + Express + Prisma + PostgreSQL** (Backend) untuk mengelola seluruh alur operasional bisnis laundry dari pemesanan hingga pengambilan dan rekap laporan.

---

## 1. Analisis Masalah & Proses Bisnis

### Latar Belakang

Pengelolaan usaha laundry melibatkan beberapa proses, mulai dari pencatatan pesanan, pengelolaan layanan, pemantauan pengerjaan, hingga pembayaran dan pengambilan cucian. Jika setiap proses dikelola secara terpisah, pencatatan data dan pemantauan pesanan dapat menjadi kurang terorganisasi.

BUIH Laundry dikembangkan sebagai sistem informasi yang mengintegrasikan proses tersebut dalam satu aplikasi. Pelanggan dapat melakukan pemesanan dan memantau status cucian, sedangkan karyawan dapat mengelola operasional serta memantau laporan melalui dashboard.

### Pengguna Aplikasi

1. **Pelanggan (`PELANGGAN`)**: Membuat order layanan kiloan maupun satuan (paket Reguler atau Express), memantau status cucian secara real-time, melihat rincian biaya/denda, dan mencetak nota pengambilan.
2. **Karyawan (`KARYAWAN`)**: Mengelola seluruh operasional melalui area `/admin` — menerima order walk-in, menimbang berat aktual cucian kiloan, memperbarui status order sesuai alur yang sah, mencatat pembayaran bertahap (Tunai/QRIS/Transfer), mengelola tarif layanan, memantau pelanggan, serta memonitor dashboard dan rekap harian/bulanan.

### Alur Status Order (5 Status + Percabangan Keputusan)

- **`Diterima`** → Karyawan memulai pengerjaan (**`Diproses`**) atau membatalkan order (**`Dibatalkan`**).
- **`Diproses`** → Karyawan menandai selesai (**`Selesai`**). *Order berstatus `Diproses` tidak dapat kembali ke `Diterima` atau langsung ke `Diambil`.*
- **`Selesai`** → Karyawan mencatat pengambilan cucian (**`Diambil`**).
- **`Diambil`** & **`Dibatalkan`** → Status akhir (hanya dapat dilihat).

### Aturan Bisnis Utama

- **Batas Layanan Kiloan**: Minimal **1 kg** dan maksimal **50 kg** total berat layanan kiloan dalam satu order (divalidasi di frontend dan backend).
- **Paket Layanan**: Tersedia **Reguler** dan **Express** untuk layanan **Kiloan** maupun **Satuan**.
- **Batas Pengambilan & Denda**: Batas pengambilan tanpa denda adalah **7 hari** setelah tanggal selesai (`tgl_selesai`). Mulai hari ke-8 dikenakan denda **Rp2.000/hari** dengan batas maksimal **50% dari subtotal order**.
- **Pembatasan Perpindahan Status**: Perubahan status order harus mengikuti alur yang telah ditentukan. Order yang sudah mencapai status akhir tidak dapat diproses kembali.
- **Pencegahan Tindakan Ganda**: Sistem memeriksa kondisi data sebelum menjalankan tindakan agar perubahan yang sudah dilakukan atau bertentangan dengan kondisi order tidak diproses kembali.
- **Transaksi Database & Audit Log**: Pembuatan order dan setiap perubahan status dijalankan dalam `prisma.$transaction` untuk menjamin konsistensi antara `Order`, `DetailOrder`, `Pembayaran`, dan `LogStatus`. Jika aksi gagal, seluruh perubahan dari aksi tersebut dibatalkan.

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    PELANGGAN ||--o{ ORDERS : "membuat"
    KARYAWAN ||--o{ ORDERS : "menangani"
    ORDERS ||--|{ DETAIL_ORDER : "memiliki"
    LAYANAN ||--o{ DETAIL_ORDER : "digunakan_pada"
    ORDERS ||--o{ PEMBAYARAN : "memiliki"
    ORDERS ||--|{ LOG_STATUS : "memiliki_riwayat"
    KARYAWAN ||--o{ LOG_STATUS : "mencatat"

    PELANGGAN {
        int id_pelanggan PK
        string nama
        string email UK
        string password_hash
        string no_hp
        string alamat
    }

    KARYAWAN {
        int id_karyawan PK
        string nama
        string email UK
        string password_hash
        string no_hp
        string jabatan
    }

    LAYANAN {
        int id_layanan PK
        string nama_layanan
        enum tipe_layanan
        enum paket
        decimal harga_satuan
        string satuan
        int estimasi_hari
        int estimasi_jam
        string estimasi_teks
        boolean status_aktif
    }

    ORDERS {
        int id_order PK
        string kode_order UK
        string kode_pengambilan
        int id_pelanggan FK
        int id_karyawan FK
        string metode_pengantaran
        datetime tgl_masuk
        datetime estimasi_selesai
        datetime tgl_selesai
        datetime tgl_diambil
        enum status
        decimal total_harga
        string catatan
    }

    DETAIL_ORDER {
        int id_detail PK
        int id_order FK
        int id_layanan FK
        decimal jumlah
        decimal berat_aktual
        decimal harga_satuan_saat_order
        decimal subtotal
    }

    PEMBAYARAN {
        int id_pembayaran PK
        int id_order FK
        string metode
        decimal jumlah_bayar
        datetime tgl_bayar
        string catatan
    }

    LOG_STATUS {
        int id_log PK
        int id_order FK
        int id_karyawan FK
        string status_lama
        string status_baru
        datetime waktu_ubah
        string keterangan
    }
```

Relasi `ORDERS` dan `LAYANAN` dihubungkan melalui tabel `DETAIL_ORDER`. Tabel ini menyimpan rincian layanan yang digunakan pada setiap order, sehingga satu order dapat memiliki beberapa layanan dan satu layanan dapat digunakan pada beberapa order.

---

## 3. Aturan dan Implementasi Sistem

### 3.1 Aturan Bisnis dan Transaksi Database

Aturan bisnis diterapkan pada backend untuk menjaga konsistensi data dan memastikan setiap proses berjalan sesuai ketentuan. Beberapa pemeriksaan yang diterapkan meliputi:

- Validasi perpindahan status berdasarkan status order saat ini.
- Pemeriksaan batas berat layanan kiloan berdasarkan data order yang tersimpan.
- Pemeriksaan pembayaran dan kondisi order untuk mencegah pencatatan atau tindakan yang bertentangan.
- Penggunaan transaksi database untuk menggabungkan beberapa perubahan data dalam satu proses.

Setiap perubahan status juga dicatat pada tabel `LOG_STATUS` sebagai riwayat perubahan order.

### 3.2 Implementasi API Express

Backend menggunakan Express untuk menyediakan REST API yang menghubungkan frontend dengan database PostgreSQL melalui Prisma.

Operasi API mencakup:

- **Create**: Membuat data order, pembayaran, dan data lain yang diperlukan.
- **Read**: Mengambil daftar serta detail data berdasarkan parameter yang diberikan.
- **Update**: Memperbarui data dan status order sesuai aturan bisnis.
- **Delete**: Menghapus data yang diizinkan berdasarkan aturan aplikasi.

Endpoint daftar utama dilengkapi dengan fitur pencarian, filter, pengurutan, dan pagination untuk mempermudah pengelolaan data. Data pilihan untuk dropdown, seperti layanan, diperoleh melalui endpoint backend.

### 3.3 Implementasi Frontend React

Frontend dibangun menggunakan React, React Router, Vite, dan Tailwind CSS. Antarmuka aplikasi dibagi berdasarkan kebutuhan pengguna, yaitu:

- **Halaman Publik**: Menampilkan informasi dan layanan BUIH Laundry.
- **Halaman Pelanggan**: Menyediakan fitur pemesanan, pemantauan status, detail order, pembayaran, dan nota.
- **Halaman Admin**: Menyediakan fitur pengelolaan order, pelanggan, pembayaran, layanan, dan laporan.
- **Dashboard Admin**: Menampilkan ringkasan data dan kondisi operasional laundry.

Implementasi frontend menggunakan komponen React, props, `useState`, `useEffect`, serta Fetch API untuk mengelola tampilan dan komunikasi dengan backend.

Antarmuka juga menangani kondisi loading, data kosong, pesan error, serta validasi yang dikirimkan oleh API.

### 3.4 Dashboard Monitoring

Dashboard admin menampilkan ringkasan data order berdasarkan status dan informasi operasional lainnya. Data dashboard diperbarui secara otomatis setiap **10 detik** untuk menampilkan kondisi terbaru.

---

## 4. Struktur Direktori

```text
FP-Pemweb/
├── backend/
│   ├── prisma/
│   │   ├── migrations/20261209000000_init/migration.sql
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── lib/prisma.js
│   │   ├── middleware/auth.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── dashboard.js
│   │   │   ├── layanan.js
│   │   │   ├── orders.js
│   │   │   ├── pelanggan.js
│   │   │   ├── pengaturan.js
│   │   │   ├── public.js
│   │   │   └── rekap.js
│   │   ├── utils/orderCalculations.js
│   │   ├── app.js
│   │   └── server.js
│   └── tests/
│       ├── api.test.js
│       └── rules.test.js
├── frontend/
│   ├── public/images/hero-laundry.jpg
│   └── src/
│       ├── components/
│       ├── context/AuthContext.jsx
│       ├── layouts/
│       ├── pages/
│       │   ├── public/
│       │   ├── customer/
│       │   └── admin/
│       └── utils/
├── assets/
│   ├── screenshots/
│   └── testing/
└── package.json
```

Folder `assets/` digunakan untuk menyimpan tangkapan layar aplikasi dan bukti pengujian yang disertakan dalam dokumentasi proyek.

---

## 5. Cara Menjalankan Aplikasi

### Prasyarat

- Node.js v20+ & npm
- PostgreSQL (lokal atau Neon)

### Langkah Setup

1. **Install dependencies**:

   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```

2. **Konfigurasi Environment Backend**:

   Salin `backend/.env.example` menjadi `backend/.env` dan sesuaikan `DATABASE_URL` PostgreSQL Anda:

   ```bash
   cp backend/.env.example backend/.env
   ```

3. **Migrasi & Seed Database**:

   ```bash
   npm --prefix backend run db:generate
   npm --prefix backend run db:migrate
   npm --prefix backend run db:seed
   ```

4. **Jalankan Backend & Frontend**:

   ```bash
   # Terminal 1 - Backend (http://localhost:5000)
   npm run dev:backend

   # Terminal 2 - Frontend (http://localhost:5173)
   npm run dev:frontend
   ```

### Akun Demo Hasil Seed

- **Pelanggan**: `nabila@mail.com` / `pelanggan123`
- **Karyawan**: `rizki@buihlaundry.id` / `karyawan123`

### Menjalankan Pengujian

```bash
# Unit test aturan bisnis (denda & perhitungan order)
node backend/tests/rules.test.js

# Integration test API & transaksi database (memerlukan DATABASE_URL aktif)
npm --prefix backend test
```

---

## 6. Kontribusi Anggota Kelompok

| Anggota | Tanggung Jawab | Implementasi |
|---|---|---|
| Anggota 1 | Silfi Rochmatul Auliyah | [Fitur dan bagian yang dikerjakan] |
| Anggota 2 | Salsabila Rafa Syafira | [Fitur dan bagian yang dikerjakan] |
| Anggota 3 | Ndaru Satria | [Fitur dan bagian yang dikerjakan] |
| Anggota 4 | Nayla Aisha Hanifa | [Fitur dan bagian yang dikerjakan] |

---


## 7. Tangkapan Layar Aplikasi

Bagian ini menampilkan implementasi antarmuka dan fitur utama BUIH Laundry. Tangkapan layar digunakan sebagai dokumentasi halaman dan fitur yang telah dikembangkan.

Seluruh gambar disimpan pada folder `assets/screenshots/`.

### 7.1 Landing Page

Menampilkan halaman utama BUIH Laundry yang berisi pengenalan aplikasi, informasi layanan, dan akses menuju halaman lainnya.

![Landing Page](assets/screenshots/shared/landing-page.png)

### 7.2 Halaman Layanan Publik

Menampilkan daftar layanan laundry beserta informasi paket dan harga yang tersedia.

![Halaman Layanan](assets/screenshots/shared/public-services.png)

### 7.3 Login dan Registrasi

Menampilkan halaman autentikasi yang digunakan pelanggan untuk masuk atau membuat akun.

![Halaman Login](assets/screenshots/anggota-1/login.png)

![Halaman Register](assets/screenshots/anggota-1/register.png)

### 7.4 Dashboard dan Profil Pelanggan

Menampilkan halaman utama pelanggan serta informasi profil akun yang digunakan.

![Dashboard Pelanggan](assets/screenshots/anggota-1/customer-home.png)

![Profil Pelanggan](assets/screenshots/anggota-1/customer-profile.png)

### 7.5 Formulir Pembuatan Order

Menampilkan formulir pemesanan laundry yang digunakan pelanggan untuk memilih layanan dan memasukkan informasi pesanan.

![Form Pembuatan Order](assets/screenshots/anggota-2/create-order.png)

### 7.6 Pengelolaan Pelanggan dan Order Walk-in

Menampilkan fitur admin untuk mengelola informasi pelanggan serta membuat pesanan secara langsung.

![Pengelolaan Pelanggan](assets/screenshots/anggota-2/admin-customers.png)

![Order Walk-in](assets/screenshots/anggota-2/admin-walkin-order.png)

### 7.7 Detail dan Tracking Order

Menampilkan rincian pesanan, status pengerjaan, serta riwayat perubahan status order.

![Daftar Order Pelanggan](assets/screenshots/anggota-3/customer-orders.png)

![Detail Order](assets/screenshots/anggota-3/customer-order-detail.png)

![Tracking Order](assets/screenshots/anggota-3/order-tracking.png)

### 7.8 Informasi Denda

Menampilkan informasi denda keterlambatan pengambilan laundry berdasarkan ketentuan yang diterapkan sistem.

![Informasi Denda](assets/screenshots/anggota-3/order-fine.png)

### 7.9 Dashboard Admin

Menampilkan ringkasan kondisi operasional laundry berdasarkan data pesanan dan status pengerjaan.

![Dashboard Admin](assets/screenshots/anggota-4/admin-dashboard.png)

### 7.10 Pengelolaan Layanan

Menampilkan fitur admin untuk melihat dan mengelola informasi layanan laundry.

![Pengelolaan Layanan](assets/screenshots/anggota-4/admin-services.png)

### 7.11 Pembayaran dan Nota Order

Menampilkan informasi pembayaran, rincian transaksi, serta nota pesanan pelanggan.

![Bagian Pembayaran](assets/screenshots/anggota-4/payment-section.png)

![Nota Order](assets/screenshots/anggota-4/order-receipt.png)

### 7.12 Rekap Laporan

Menampilkan rekap data operasional laundry berdasarkan periode yang dipilih.

![Rekap Laporan](assets/screenshots/anggota-4/admin-recap.png)

### 7.13 Pengaturan Admin

Menampilkan halaman pengaturan yang digunakan admin untuk mengelola informasi akun atau konfigurasi yang tersedia.

![Pengaturan Admin](assets/screenshots/anggota-1/admin-settings.png)


---

## 8. Pengujian Aplikasi

Pengujian dilakukan untuk memastikan fitur dan proses bisnis BUIH Laundry berjalan sesuai dengan aturan yang telah ditentukan. Setiap pengujian mencakup skenario, hasil pengujian aktual, dan bukti berupa tangkapan layar.

Seluruh bukti pengujian disimpan pada folder `assets/testing/`.

### 8.1 Pengujian Autentikasi dan Hak Akses

#### 8.1.1 Login dengan Kredensial Valid

**Skenario:** Pelanggan memasukkan email dan password yang sesuai dengan akun terdaftar.

**Hasil Pengujian:** [Isi hasil aktual pengujian, misalnya sistem berhasil memverifikasi akun dan mengarahkan pelanggan ke dashboard.]

![Pengujian Login Berhasil](assets/testing/anggota-1/positive-login.png)

#### 8.1.2 Login dengan Kredensial Tidak Valid

**Skenario:** Pengguna memasukkan email atau password yang tidak sesuai.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Login Gagal](assets/testing/anggota-1/negative-login.png)

#### 8.1.3 Validasi Hak Akses Berdasarkan Role

**Skenario:** Pengguna mencoba mengakses halaman yang tidak sesuai dengan hak akses akunnya.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Hak Akses](assets/testing/anggota-1/role-access.png)


### 8.2 Pengujian Pembuatan Order

#### 8.2.1 Pembuatan Order dengan Data Valid

**Skenario:** Pelanggan mengisi formulir pemesanan dengan informasi yang sesuai ketentuan.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Pembuatan Order Berhasil](assets/testing/anggota-2/positive-create-order.png)

#### 8.2.2 Pembuatan Order dengan Data Tidak Valid

**Skenario:** Pelanggan mengirimkan formulir pemesanan dengan data yang tidak memenuhi ketentuan.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Pembuatan Order Gagal](assets/testing/anggota-2/negative-create-order.png)

#### 8.2.3 Validasi Berat Layanan Kiloan

**Skenario:** Pengguna mencoba membuat order dengan berat di bawah 1 kg atau melebihi 50 kg.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Validasi Berat](assets/testing/anggota-2/weight-validation.png)

#### 8.2.4 Penyimpanan Data Order

**Skenario:** Memeriksa data pesanan setelah proses pembuatan order berhasil dilakukan.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Penyimpanan Order](assets/testing/anggota-2/order-saved.png)

#### 8.2.5 Pencegahan Order Duplikat

**Skenario:** Pengguna mencoba melakukan tindakan yang dapat menyebabkan pesanan tercatat lebih dari satu kali.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Order Duplikat](assets/testing/anggota-2/duplicate-order.png)


### 8.3 Pengujian Perubahan Status dan Denda

#### 8.3.1 Perubahan Status Sesuai Alur

**Skenario:** Karyawan memperbarui status order mengikuti urutan perpindahan status yang diizinkan.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Perubahan Status Berhasil](assets/testing/anggota-3/positive-status-update.png)

#### 8.3.2 Perubahan Status Tidak Valid

**Skenario:** Karyawan mencoba mengubah status order melalui perpindahan status yang tidak diizinkan.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Perubahan Status Tidak Valid](assets/testing/anggota-3/negative-status-update.png)

#### 8.3.3 Pencatatan Riwayat Status

**Skenario:** Memeriksa riwayat setelah status order berhasil diperbarui.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Riwayat Status](assets/testing/anggota-3/status-history.png)

#### 8.3.4 Perhitungan Denda Keterlambatan

**Skenario:** Memeriksa perhitungan denda pada order yang melewati batas waktu pengambilan.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Perhitungan Denda](assets/testing/anggota-3/fine-calculation.png)

#### 8.3.5 Perlindungan Status Terminal

**Skenario:** Pengguna mencoba mengubah order yang sudah berada pada status terminal.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Status Terminal](assets/testing/anggota-3/terminal-status.png)


### 8.4 Pengujian Pembayaran

#### 8.4.1 Pembayaran dengan Data Valid

**Skenario:** Karyawan mencatat pembayaran sesuai dengan sisa tagihan order.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Pembayaran Berhasil](assets/testing/anggota-1/positive-payment-api.png)

#### 8.4.2 Pembayaran dengan Data Tidak Valid

**Skenario:** Karyawan mencoba menyimpan pembayaran dengan nominal atau kondisi yang tidak memenuhi aturan sistem.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Pembayaran Tidak Valid](assets/testing/anggota-1/negative-payment-api.png)

#### 8.4.3 Kesesuaian Informasi Pembayaran pada Nota

**Skenario:** Memeriksa kesesuaian informasi pembayaran yang tersimpan dengan informasi yang ditampilkan pada nota order.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Informasi Pembayaran pada Nota](assets/testing/anggota-4/receipt-payment.png)


### 8.5 Pengujian Dashboard dan Rekap Laporan

#### 8.5.1 Ringkasan Order Berdasarkan Status

**Skenario:** Membandingkan jumlah order pada setiap status dengan data order yang tersimpan.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Ringkasan Status](assets/testing/anggota-4/dashboard-status.png)

#### 8.5.2 Kesesuaian Data dengan Pagination

**Skenario:** Memeriksa kesesuaian perhitungan dashboard dengan seluruh data yang memenuhi kriteria, termasuk data pada halaman pagination berikutnya.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Pagination Dashboard](assets/testing/anggota-4/dashboard-pagination.png)

#### 8.5.3 Kesesuaian Rekap Laporan

**Skenario:** Membandingkan hasil rekap harian atau bulanan dengan keseluruhan data order pada periode yang dipilih.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Rekap Laporan](assets/testing/anggota-4/dashboard-recap.png)

#### 8.5.4 Pembaruan Otomatis Dashboard

**Skenario:** Melakukan perubahan data order kemudian mengamati pembaruan informasi pada dashboard.

**Hasil Pengujian:** [Isi hasil aktual pengujian.]

![Pengujian Pembaruan Otomatis](assets/testing/anggota-4/dashboard-auto-refresh.png)
