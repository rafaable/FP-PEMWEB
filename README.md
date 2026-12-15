# BUIH Laundry: Sistem Informasi Manajemen Laundry

Laporan Proyek Akhir Mata Kuliah Pemrograman Web (ET234305)
Semester 3, Departemen Teknologi Informasi, Institut Teknologi Sepuluh Nopember

BUIH Laundry adalah aplikasi web yang kami buat untuk membantu pengelolaan usaha laundry, mulai dari pelanggan memesan, cucian dikerjakan, dibayar, diambil, sampai pembuatan laporan. Bagian tampilan (frontend) kami buat menggunakan **React**, **Vite**, dan **Tailwind CSS**, sedangkan bagian server (backend) menggunakan **Node.js**, **Express**, **Prisma**, dan database **PostgreSQL**.

---

## 1. Analisis Masalah dan Proses Bisnis

### 1.1 Latar Belakang

Usaha laundry memiliki banyak kegiatan yang harus dicatat setiap hari, seperti menerima pesanan, menentukan harga layanan, memantau cucian yang sedang dikerjakan, menerima pembayaran, hingga mencatat cucian yang sudah diambil. Jika semua kegiatan tersebut masih dicatat secara terpisah atau manual, data mudah tercecer dan pemilik usaha akan kesulitan mengetahui kondisi pesanan secara cepat.

Berdasarkan masalah tersebut, kami membuat BUIH Laundry sebagai aplikasi yang menggabungkan seluruh proses tersebut dalam satu tempat. Melalui aplikasi ini, pelanggan dapat memesan layanan dan melihat status cuciannya sendiri, sedangkan karyawan dapat mengelola pesanan dan melihat laporan melalui halaman dashboard.

### 1.2 Pengguna Aplikasi

Aplikasi ini memiliki dua jenis pengguna, yaitu:

1. **Pelanggan**
   Pelanggan dapat membuat pesanan untuk layanan kiloan maupun satuan dengan pilihan paket Reguler atau Express. Pelanggan juga dapat melihat status cucian, melihat rincian biaya dan denda (jika ada), serta mencetak nota pengambilan.

2. **Karyawan**
   Karyawan mengelola kegiatan operasional melalui halaman admin. Tugas karyawan di dalam aplikasi antara lain menerima pesanan langsung di tempat (walk-in), menimbang berat cucian kiloan, mengubah status pesanan, mencatat pembayaran (bisa dicicil, dengan metode Tunai, QRIS, atau Transfer), mengatur harga layanan, melihat data pelanggan, serta memantau dashboard dan rekap laporan harian maupun bulanan.

### 1.3 Alur Status Pesanan

Setiap pesanan memiliki lima kemungkinan status. Perubahan status harus mengikuti urutan berikut:

| Status Saat Ini | Bisa Diubah Menjadi | Keterangan |
|---|---|---|
| Diterima | Diproses atau Dibatalkan | Pesanan baru masuk dan belum dikerjakan. |
| Diproses | Selesai | Cucian sedang dikerjakan. Status ini tidak bisa kembali ke Diterima dan tidak bisa langsung menjadi Diambil. |
| Selesai | Diambil | Cucian sudah selesai dan menunggu diambil pelanggan. |
| Diambil | (tidak bisa diubah) | Pesanan sudah selesai sepenuhnya. |
| Dibatalkan | (tidak bisa diubah) | Pesanan dibatalkan. |

Status **Diambil** dan **Dibatalkan** merupakan status akhir, sehingga pesanan dengan status tersebut hanya bisa dilihat dan tidak dapat diubah lagi.

### 1.4 Aturan Bisnis

Aturan yang kami terapkan di dalam aplikasi adalah sebagai berikut:

- **Batas berat layanan kiloan.** Total berat cucian kiloan dalam satu pesanan minimal 1 kg dan maksimal 50 kg. Aturan ini dicek di sisi tampilan dan di sisi server.
- **Pilihan paket.** Layanan kiloan dan satuan sama-sama memiliki paket Reguler dan Express.
- **Batas pengambilan dan denda.** Pelanggan diberi waktu 7 hari sejak cucian selesai untuk mengambil cucian tanpa denda. Mulai hari ke-8, pelanggan dikenakan denda Rp2.000 per hari, dengan jumlah denda paling banyak 50% dari total harga pesanan.
- **Urutan status harus sesuai.** Status pesanan hanya bisa diubah sesuai alur pada bagian 1.3. Pesanan yang sudah berada di status akhir tidak bisa diproses lagi.
- **Mencegah tindakan ganda.** Sebelum menjalankan suatu aksi, sistem memeriksa kondisi pesanan terlebih dahulu. Dengan begitu, aksi yang sudah pernah dilakukan atau tidak sesuai dengan kondisi pesanan tidak akan dijalankan dua kali.
- **Penyimpanan data yang aman dan riwayat perubahan.** Saat membuat pesanan atau mengubah status, beberapa data (pesanan, rincian pesanan, pembayaran, dan riwayat status) disimpan sekaligus dalam satu proses. Jika ada salah satu bagian yang gagal, semua perubahan pada proses tersebut dibatalkan agar data tetap sesuai. Setiap perubahan status juga dicatat sebagai riwayat.

---

## 2. Entity Relationship Diagram (ERD)

Berikut adalah rancangan database yang kami gunakan:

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

Penjelasan singkat setiap tabel:

- **PELANGGAN** menyimpan data akun pelanggan.
- **KARYAWAN** menyimpan data akun karyawan yang mengelola laundry.
- **LAYANAN** menyimpan daftar layanan laundry beserta paket, harga, dan perkiraan lama pengerjaan.
- **ORDERS** menyimpan data utama setiap pesanan, seperti kode pesanan, tanggal masuk, status, dan total harga.
- **DETAIL_ORDER** menyimpan rincian layanan apa saja yang dipesan dalam satu pesanan.
- **PEMBAYARAN** menyimpan catatan pembayaran untuk setiap pesanan. Satu pesanan bisa memiliki lebih dari satu pembayaran karena pembayaran boleh dicicil.
- **LOG_STATUS** menyimpan riwayat perubahan status pesanan beserta karyawan yang mengubahnya.

Tabel **ORDERS** dan **LAYANAN** dihubungkan melalui tabel **DETAIL_ORDER**. Dengan cara ini, satu pesanan bisa berisi beberapa layanan, dan satu layanan juga bisa dipakai di banyak pesanan.

---

## 3. Penerapan Sistem

### 3.1 Penerapan Aturan Bisnis di Server

Aturan bisnis kami terapkan di sisi server (backend) agar data yang tersimpan selalu sesuai ketentuan, meskipun ada yang mencoba mengirim data langsung tanpa melalui tampilan aplikasi. Pengecekan yang dilakukan server antara lain:

- Mengecek apakah perubahan status sesuai dengan status pesanan saat ini.
- Mengecek apakah berat cucian kiloan masih dalam batas 1 sampai 50 kg.
- Mengecek kondisi pembayaran dan pesanan agar tidak ada pencatatan yang bertentangan, misalnya membayar melebihi sisa tagihan.
- Menyimpan beberapa perubahan data sekaligus dalam satu proses, sehingga data tidak tersimpan setengah-setengah jika terjadi kesalahan.

Setiap kali status pesanan berubah, perubahan tersebut juga dicatat ke tabel **LOG_STATUS** sebagai riwayat.

### 3.2 Pembuatan API dengan Express

Server kami buat menggunakan Express. Server ini berfungsi sebagai penghubung antara tampilan aplikasi dengan database PostgreSQL. Untuk mengakses database, kami menggunakan Prisma.

Fitur yang disediakan server mencakup empat operasi dasar (CRUD):

- **Create (menambah data)**, misalnya membuat pesanan baru dan mencatat pembayaran.
- **Read (menampilkan data)**, misalnya menampilkan daftar pesanan atau detail satu pesanan.
- **Update (mengubah data)**, misalnya mengubah status pesanan sesuai aturan.
- **Delete (menghapus data)**, untuk data yang memang boleh dihapus.

Pada halaman daftar data, kami juga menyediakan fitur pencarian, filter, pengurutan, dan pembagian halaman (pagination) agar data lebih mudah dicari dan dikelola. Pilihan pada menu dropdown, seperti daftar layanan, juga diambil langsung dari server sehingga selalu sesuai dengan data terbaru.

### 3.3 Pembuatan Tampilan dengan React

Tampilan aplikasi kami buat menggunakan React, React Router, Vite, dan Tailwind CSS. Halaman aplikasi dibagi menjadi beberapa bagian sesuai penggunanya:

- **Halaman Publik**, berisi informasi tentang BUIH Laundry dan daftar layanan yang bisa dilihat siapa saja.
- **Halaman Pelanggan**, berisi fitur pemesanan, melihat status pesanan, detail pesanan, pembayaran, dan nota.
- **Halaman Admin**, berisi fitur untuk mengelola pesanan, pelanggan, pembayaran, layanan, dan laporan.
- **Dashboard Admin**, berisi ringkasan kondisi operasional laundry.

Dalam pembuatannya, kami menggunakan komponen React, props, `useState`, `useEffect`, dan Fetch API untuk mengambil serta mengirim data ke server.

Kami juga memperhatikan kondisi-kondisi khusus pada tampilan, seperti saat data sedang dimuat (loading), saat data kosong, saat terjadi kesalahan, dan saat data yang diisi pengguna tidak sesuai aturan, sehingga pengguna selalu mendapat informasi yang jelas.

### 3.4 Dashboard Pemantauan

Dashboard admin menampilkan ringkasan jumlah pesanan berdasarkan status beserta informasi operasional lainnya. Data pada dashboard diperbarui secara otomatis setiap **10 detik**, sehingga karyawan dapat melihat kondisi terbaru tanpa perlu memuat ulang halaman.

---

## 4. Struktur Folder Proyek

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

Keterangan singkat:

- Folder **backend** berisi kode server, rancangan database (Prisma), dan file pengujian.
- Folder **frontend** berisi kode tampilan aplikasi yang dibagi menjadi halaman publik, pelanggan, dan admin.
- Folder **assets** berisi tangkapan layar aplikasi dan bukti pengujian yang digunakan dalam laporan ini.

---

## 5. Cara Menjalankan Aplikasi

### 5.1 Yang Perlu Disiapkan

- Node.js versi 20 atau lebih baru, beserta npm
- Database PostgreSQL (bisa dipasang di komputer sendiri atau menggunakan layanan Neon)

### 5.2 Langkah-langkah

1. **Pasang semua library yang dibutuhkan**

   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```

2. **Atur koneksi database**

   Salin file `backend/.env.example` menjadi `backend/.env`, lalu isi `DATABASE_URL` dengan alamat database PostgreSQL yang digunakan.

   ```bash
   cp backend/.env.example backend/.env
   ```

3. **Siapkan tabel database dan isi data awal**

   ```bash
   npm --prefix backend run db:generate
   npm --prefix backend run db:migrate
   npm --prefix backend run db:seed
   ```

4. **Jalankan server dan tampilan aplikasi**

   ```bash
   # Terminal 1: menjalankan server (http://localhost:5000)
   npm run dev:backend

   # Terminal 2: menjalankan tampilan (http://localhost:5173)
   npm run dev:frontend
   ```

   Setelah keduanya berjalan, aplikasi dapat dibuka melalui browser di alamat `http://localhost:5173`.

### 5.3 Akun untuk Mencoba Aplikasi

Akun berikut sudah tersedia setelah langkah pengisian data awal (seed):

| Peran | Email | Password |
|---|---|---|
| Pelanggan | `nabila@mail.com` | `pelanggan123` |
| Karyawan | `rizki@buihlaundry.id` | `karyawan123` |

### 5.4 Menjalankan Pengujian Otomatis

```bash
# Menguji aturan bisnis (perhitungan denda dan total harga pesanan)
node backend/tests/rules.test.js

# Menguji fitur server dan penyimpanan data (database harus sudah terhubung)
npm --prefix backend test
```

---

## 6. Pembagian Tugas Anggota Kelompok

| No | Nama | Bagian yang Dikerjakan |
|---|---|---|
| 1 | Silfi Rochmatul Auliyah | [Isi fitur dan bagian yang dikerjakan] |
| 2 | Salsabila Rafa Syafira | [Isi fitur dan bagian yang dikerjakan] |
| 3 | Ndaru Satria | [Isi fitur dan bagian yang dikerjakan] |
| 4 | Nayla Aisha Hanifa | [Isi fitur dan bagian yang dikerjakan] |

---

## 7. Tampilan Aplikasi

Bagian ini berisi tangkapan layar dari halaman dan fitur utama BUIH Laundry yang sudah kami buat. Semua gambar disimpan di folder `assets/screenshots/`.

### 7.1 Halaman Utama (Landing Page)

Halaman pertama yang dilihat pengunjung. Berisi pengenalan BUIH Laundry, informasi layanan, dan tombol menuju halaman lainnya.

![Landing Page](assets/screenshots/shared/landing-page.png)

### 7.2 Halaman Daftar Layanan

Menampilkan daftar layanan laundry beserta paket dan harganya.

![Halaman Layanan](assets/screenshots/shared/public-services.png)

### 7.3 Halaman Masuk dan Daftar Akun

Halaman yang digunakan pelanggan untuk masuk ke akunnya atau membuat akun baru.

![Halaman Login](assets/screenshots/anggota-1/login.png)

![Halaman Register](assets/screenshots/anggota-1/register.png)

### 7.4 Beranda dan Profil Pelanggan

Halaman utama pelanggan setelah masuk, serta halaman yang menampilkan data profil akun.

![Dashboard Pelanggan](assets/screenshots/anggota-1/customer-home.png)

![Profil Pelanggan](assets/screenshots/anggota-1/customer-profile.png)

### 7.5 Formulir Pemesanan

Formulir yang digunakan pelanggan untuk memilih layanan dan mengisi data pesanan.

![Form Pembuatan Order](assets/screenshots/anggota-2/create-order.png)

### 7.6 Pengelolaan Pelanggan dan Pesanan Walk-in

Halaman admin untuk melihat dan mengelola data pelanggan, serta membuat pesanan untuk pelanggan yang datang langsung ke tempat.

![Pengelolaan Pelanggan](assets/screenshots/anggota-2/admin-customers.png)

![Order Walk-in](assets/screenshots/anggota-2/admin-walkin-order.png)

### 7.7 Daftar, Detail, dan Status Pesanan

Halaman yang menampilkan daftar pesanan pelanggan, rincian setiap pesanan, serta riwayat perubahan statusnya.

![Daftar Order Pelanggan](assets/screenshots/anggota-3/customer-orders.png)

![Detail Order](assets/screenshots/anggota-3/customer-order-detail.png)

![Tracking Order](assets/screenshots/anggota-3/order-tracking.png)

### 7.8 Informasi Denda

Tampilan informasi denda jika pelanggan terlambat mengambil cucian.

![Informasi Denda](assets/screenshots/anggota-3/order-fine.png)

### 7.9 Dashboard Admin

Ringkasan kondisi operasional laundry berdasarkan data pesanan dan status pengerjaan.

![Dashboard Admin](assets/screenshots/anggota-4/admin-dashboard.png)

### 7.10 Pengelolaan Layanan

Halaman admin untuk melihat, menambah, dan mengubah data layanan laundry.

![Pengelolaan Layanan](assets/screenshots/anggota-4/admin-services.png)

### 7.11 Pembayaran dan Nota Pesanan

Tampilan pencatatan pembayaran, rincian transaksi, dan nota pesanan untuk pelanggan.

![Bagian Pembayaran](assets/screenshots/anggota-4/payment-section.png)

![Nota Order](assets/screenshots/anggota-4/order-receipt.png)

### 7.12 Rekap Laporan

Rekap data operasional laundry berdasarkan periode yang dipilih (harian atau bulanan).

![Rekap Laporan](assets/screenshots/anggota-4/admin-recap.png)

### 7.13 Pengaturan Admin

Halaman pengaturan untuk mengelola informasi akun atau pengaturan lain yang tersedia bagi admin.

![Pengaturan Admin](assets/screenshots/anggota-1/admin-settings.png)

---

## 8. Pengujian Aplikasi

Pengujian dilakukan untuk memastikan setiap fitur berjalan dengan benar dan sesuai dengan aturan bisnis yang sudah ditentukan. Setiap pengujian berisi skenario yang dicoba, hasil yang didapat, dan tangkapan layar sebagai bukti. Semua bukti pengujian disimpan di folder `assets/testing/`.

### 8.1 Pengujian Login dan Hak Akses

#### 8.1.1 Login dengan Data yang Benar

**Skenario:** Pelanggan memasukkan email dan password yang sesuai dengan akun yang sudah terdaftar.

**Hasil:** login berhasil dan pelanggan diarahkan ke halaman beranda.

![Pengujian Login Berhasil](assets/testing/anggota-1/positive-login.png)

#### 8.1.2 Login dengan Data yang Salah

**Skenario:** Pengguna memasukkan email atau password yang salah.

**Hasil:** Gagal login karena email tidak terdaftar

![Pengujian Login Gagal](assets/testing/anggota-1/negative-login.png)

#### 8.1.3 Pembatasan Akses Sesuai Peran

**Skenario:** Pengguna mencoba membuka halaman yang bukan haknya, misalnya pelanggan mencoba membuka halaman admin.

**Hasil:** Akses ditolak karena tidak memiliki hak untuk mengakses

![Pengujian Hak Akses](assets/testing/anggota-1/role-access.png)

### 8.2 Pengujian Pembuatan Pesanan

#### 8.2.1 Membuat Pesanan dengan Data yang Benar

**Skenario:** Pelanggan mengisi formulir pemesanan sesuai ketentuan.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Pembuatan Order Berhasil](assets/testing/anggota-2/positive-create-order.png)

#### 8.2.2 Membuat Pesanan dengan Data yang Salah

**Skenario:** Pelanggan mengirim formulir pemesanan dengan data yang tidak sesuai ketentuan.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Pembuatan Order Gagal](assets/testing/anggota-2/negative-create-order.png)

#### 8.2.3 Batas Berat Cucian Kiloan

**Skenario:** Pengguna mencoba membuat pesanan dengan berat kurang dari 1 kg atau lebih dari 50 kg.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Validasi Berat](assets/testing/anggota-2/weight-validation.png)

#### 8.2.4 Data Pesanan Tersimpan dengan Benar

**Skenario:** Mengecek data pesanan setelah pesanan berhasil dibuat.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Penyimpanan Order](assets/testing/anggota-2/order-saved.png)

#### 8.2.5 Mencegah Pesanan Ganda

**Skenario:** Pengguna melakukan tindakan yang bisa membuat pesanan tercatat lebih dari satu kali, misalnya menekan tombol kirim berkali-kali.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Order Duplikat](assets/testing/anggota-2/duplicate-order.png)

### 8.3 Pengujian Perubahan Status dan Denda

#### 8.3.1 Mengubah Status Sesuai Alur

**Skenario:** Karyawan mengubah status pesanan sesuai urutan yang diperbolehkan.

**Hasil:** PASS - Status pesanan berhasil diubah sesuai alur yang diperbolehkan.

![Pengujian Perubahan Status Berhasil](assets/testing/anggota-3/positive-status-update.png)

#### 8.3.2 Mengubah Status Tidak Sesuai Alur

**Skenario:** Karyawan mencoba mengubah status pesanan dengan urutan yang tidak diperbolehkan.

**Hasil:** PASS - Sistem menolak transisi status tidak valid dan pengambilan pesanan sebelum pelunasan.

![Pengujian Perubahan Status Tidak Valid](assets/testing/anggota-3/negative-status-update.png)

#### 8.3.3 Pencatatan Riwayat Status

**Skenario:** Mengecek riwayat status setelah status pesanan berhasil diubah.

**Hasil:** PASS - Setiap perubahan status yang berhasil tercatat dalam riwayat status pesanan.

![Pengujian Riwayat Status](assets/testing/anggota-3/status-history.png)

#### 8.3.4 Perhitungan Denda Keterlambatan

**Skenario:** Mengecek perhitungan denda pada pesanan yang sudah melewati batas waktu pengambilan.

**Hasil:** PASS - Denda keterlambatan dihitung sesuai aturan bisnis yang berlaku.

![Pengujian Perhitungan Denda](assets/testing/anggota-3/fine-calculation.png)

#### 8.3.5 Pesanan dengan Status Akhir Tidak Bisa Diubah

**Skenario:** Pengguna mencoba mengubah pesanan yang sudah berstatus Diambil atau Dibatalkan.

**Hasil:** PASS - Pesanan yang telah mencapai status akhir tidak dapat diubah melalui transisi status biasa.

![Pengujian Status Terminal](assets/testing/anggota-3/terminal-status.png)

### 8.4 Pengujian Pembayaran

#### 8.4.1 Mencatat Pembayaran dengan Data yang Benar

**Skenario:** Karyawan mencatat pembayaran sesuai dengan sisa tagihan pesanan.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Pembayaran Berhasil](assets/testing/anggota-1/positive-payment-api.png)

#### 8.4.2 Mencatat Pembayaran dengan Data yang Salah

**Skenario:** Karyawan mencoba menyimpan pembayaran dengan nominal atau kondisi yang tidak sesuai aturan.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Pembayaran Tidak Valid](assets/testing/anggota-1/negative-payment-api.png)

#### 8.4.3 Kesesuaian Data Pembayaran di Nota

**Skenario:** Membandingkan data pembayaran yang tersimpan dengan yang tampil di nota pesanan.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Informasi Pembayaran pada Nota](assets/testing/anggota-4/receipt-payment.png)

### 8.5 Pengujian Dashboard dan Rekap Laporan

#### 8.5.1 Jumlah Pesanan per Status

**Skenario:** Membandingkan jumlah pesanan pada setiap status di dashboard dengan data pesanan yang tersimpan.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Ringkasan Status](assets/testing/anggota-4/dashboard-status.png)

#### 8.5.2 Kesesuaian Data dengan Pembagian Halaman

**Skenario:** Mengecek apakah angka di dashboard sudah menghitung seluruh data, termasuk data yang berada di halaman berikutnya.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Pagination Dashboard](assets/testing/anggota-4/dashboard-pagination.png)

#### 8.5.3 Kesesuaian Rekap Laporan

**Skenario:** Membandingkan hasil rekap harian atau bulanan dengan seluruh data pesanan pada periode yang dipilih.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Rekap Laporan](assets/testing/anggota-4/dashboard-recap.png)

#### 8.5.4 Dashboard Diperbarui Otomatis

**Skenario:** Mengubah data pesanan, lalu melihat apakah dashboard ikut berubah tanpa memuat ulang halaman.

**Hasil:** [Isi hasil pengujian.]

![Pengujian Pembaruan Otomatis](assets/testing/anggota-4/dashboard-auto-refresh.png)
