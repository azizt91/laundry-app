# Laundry Management System (Multi-Cabang)

Aplikasi manajemen laundry berbasis web dengan dukungan **Multi-Cabang**, **Multi-Role** (Owner, Admin Cabang, Kasir), dan fitur lengkap untuk operasional laundry harian.

## 🚀 Fitur Utama

### 1. Multi-Cabang & Multi-Role
- **Owner**: Akses penuh ke semua data cabang, laporan gabungan, pengaturan global, dan manajemen semua pengguna.
- **Admin Cabang**: Mengelola operasional satu cabang tertentu, manajemen kasir cabang, dan laporan cabang.
- **Kasir**: Fokus pada transaksi (POS), manajemen pelanggan, dan update status cucian.

### 2. Manajemen Transaksi (POS)
- Input transaksi cepat (Pilih Pelanggan -> Pilih Layanan -> Hitung Otomatis).
- **Multi-Layanan**: Dukungan input banyak layanan dalam satu transaksi (Gabungan Kiloan & Satuan).
- **Edit & Batalkan**: Fitur edit pesanan (support multi-item) dan pembatalan transaksi yang aman.
- Cetak Nota / Struk (Thermal Printer support).
- Integrasi WhatsApp untuk notifikasi pelanggan (via Fonnte).

### 3. Laporan Lengkap
- **Laporan Transaksi**: Filter per tanggal, cabang, dan status.
- **Laporan Pengeluaran**: Catat biaya operasional (listrik, deterjen, gaji, dll).
- **Ekspor Data**: Download laporan dalam format Excel (.xlsx), CSV, dan PDF.
- **Dashboard**: Grafik pendapatan harian dan statistik order realtime.

### 4. Manajemen Master Data
- **Layanan & Harga**: Harga layanan bisa berbeda di setiap cabang.
- **Pelanggan**: Database pelanggan terpusat per cabang.
- **Pengguna**: Manajemen akun staff dengan role-based access control.

### 5. Branding & Pengaturan
- **Dynamic Branding**: Ubah Nama Laundry, Alamat, dan Logo yang muncul di aplikasi dan struk.
- **Mode Gelap (Dark Mode)**: Tampilan nyaman untuk penggunaan malam hari.

---

## 🔑 Demo Login (Credentials)

Password default untuk semua akun: `password`

| Role | Email | Akses Fitur |
| :--- | :--- | :--- |
| **Owner** | `owner@laundry.com` | **Full Akses**: Dashboard Global, Semua Laporan, Semua Cabang, Pengaturan Global. |
| **Admin Cabang (Pemalang)** | `admin.pemalang@laundry.com` | **Terbatas Cabang Pemalang**: Dashboard Cabang, Laporan Cabang, Manajemen Kasir Cabang. |
| **Admin Cabang (Tegal)** | `admin.tegal@laundry.com` | **Terbatas Cabang Tegal**: Dashboard Cabang, Laporan Cabang, Manajemen Kasir Cabang. |
| **Kasir (Pemalang)** | `kasir.pemalang@laundry.com` | **Operasional**: POS (Transaksi), Data Pelanggan, Update Status. (Tidak ada akses Pengeluaran/Pengaturan). |
| **Kasir (Tegal)** | `kasir.tegal@laundry.com` | **Operasional**: POS (Transaksi), Data Pelanggan, Update Status. |

---

## 💻 Cara Install di Localhost (Komputer Sendiri)

### Persyaratan
- **XAMPP** (PHP >= 8.1, MySQL)
- **Node.js** (v16 atau terbaru)
- **Composer**
- **Git**

### Langkah-langkah
1. **Clone Repository**
   ```bash
   git clone https://github.com/azizt91/laundry-app.git
   cd laundry-app
   ```

2. **Setup Backend (Laravel)**
   - Masuk ke folder backend: `cd backend`
   - Install dependencies: `composer install`
   - Copy file environment: `cp .env.example .env`
   - Edit `.env` dan sesuaikan database:
     ```env
     DB_DATABASE=laundry_db
     DB_USERNAME=root
     DB_PASSWORD=
     ```
   - Generate key: `php artisan key:generate`
   - Buat symlink storage (PENTING untuk logo/gambar):
     ```bash
     php artisan storage:link
     ```
   - Jalankan migrasi & seeder (Data Dummy):
     ```bash
     php artisan migrate:fresh --seed
     ```
   - Jalankan server backend:
     ```bash
     php artisan serve
     ```

3. **Setup Frontend (React + Vite)**
   - Buka terminal baru, masuk ke folder frontend: `cd frontend`
   - Install dependencies: `npm install`
   - Jalankan server frontend:
     ```bash
     npm run dev
     ```
   - Buka browser di `http://localhost:5173`

---

## 🌐 Cara Install di Hosting (cPanel)

### 1. Persiapan File
- **Backend**: Zip seluruh isi folder `backend` (kecuali `node_modules` dan `vendor` jika ingin install ulang di server, tapi sebaiknya `vendor` disertakan jika tidak ada akses composer di hosting).
- **Frontend**:
  - Di folder `frontend`, jalankan: `npm run build`
  - Hasil build ada di folder `frontend/dist`. Zip isi folder `dist` ini.

### 2. Upload ke cPanel
1. **Database**:
   - Buat database baru di MySQL Databases cPanel.
   - Import file SQL (bisa diexport dari local `php artisan schema:dump` atau export phpMyAdmin local).
2. **Backend**:
   - Upload zip backend ke folder di luar `public_html` (misal: `/home/user/laundry-api`).
   - Extract zip tersebut.
   - Edit file `.env` sesuaikan dengan database hosting (DB Name, User, Password).
   - Pastikan folder `storage` memiliki permission 775 atau 777.
   - Buat symlink `storage` di folder `public` backend:
     - Jika ada akses SSH: `php artisan storage:link`
     - Jika tidak, buat route PHP sementara atau gunakan Helper Route (lihat poin 4).
3. **Frontend**:
   - Upload zip hasil build frontend (`dist`) ke `public_html`.
   - Extract zip tersebut.
   - Edit file `index.html` jika perlu penyesuaian path (biasanya tidak perlu jika domain root).

### 3. Konfigurasi API
- Pastikan Frontend (`public_html`) bisa mengakses Backend.
- Di `.env` backend, set:
  ```env
  APP_URL=https://api.domainanda.com  (atau path subfolder)
  FRONTEND_URL=https://domainanda.com
  ```
- Di frontend (sebelum build), pastikan `VITE_API_URL` mengarah ke URL backend yang benar. Jika sudah terlanjur build, Anda mungkin perlu build ulang atau sesuaikan konfigurasi.

### 4. Helper Routes (Maintenance Hosting)
Jika tidak memiliki akses SSH di hosting, gunakan endpoint berikut via browser untuk maintenance:
- `/api/check-db`: Cek koneksi database & tabel.
- `/api/fix-migration`: Menjalankan migrasi database (`php artisan migrate`).
- `/api/fix-enum`: Memperbaiki kolom status transaksi (menambahkan status 'cancelled').
- `/api/link`: Membuat symlink storage.
> **Catatan**: Sebaiknya hapus atau komentari route ini di `routes/api.php` setelah selesai maintenance demi keamanan.

### Catatan Hosting Shared
- Jika meletakkan backend di `public_html/api`, pastikan konfigurasi `index.php` di backend mengarah ke `autoload.php` yang benar.
- Pastikan versi PHP di cPanel >= 8.1.

---

## 🛠 Tech Stack
- **Frontend**: React.js, Tailwind CSS, Lucide Icons, Vite.
- **Backend**: Laravel 11, MySQL, Sanctum (Auth).
- **Fitur Tambahan**: Fonnte (WhatsApp Gateway), Chart.js (Dashboard), DomPDF (Export PDF).
