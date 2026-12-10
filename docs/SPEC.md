# SPEC Koreksi-in

Sumber kebutuhan untuk agent coding. Dokumen ini mencakup sistem penuh dengan status per fitur.

## 0. Cara memakai dokumen ini

- Kata HARUS dan TIDAK BOLEH berarti wajib.
- Otoritas: dokumen ini adalah sumber kebutuhan perilaku, aturan, endpoint, kode galat, dan pesan galat (hanya di bagian 10); bagian 11 berisi keputusan lingkungan dan alasannya. `docs/UI.md` adalah sumber tampilan dan teks layar non-galat (label, tombol, pesan sukses, keadaan kosong); `docs/STYLE.md` mengatur gaya kode; `README.md` memuat cara menjalankan dan deploy. Ketiganya tidak boleh bertentangan dengan dokumen ini.
- Jika sesuatu yang dibutuhkan tidak ditulis di sini, BERHENTI dan tanya. Jangan menebak. Item di bagian 13 (Undecided) TIDAK BOLEH diimplementasikan berdasarkan asumsi.
- Fitur berstatus "Belum dikerjakan" (bagian 3) TIDAK BOLEH dikerjakan kecuali pemilik proyek memintanya secara eksplisit. Saat diminta, rincian teknis yang tidak tertulis di sini (endpoint, nama kolom baru, kode error) diputuskan di Plan mode dan dicatat di dokumen ini pada PR yang sama dengan kodenya.
- Sistem sudah di-deploy; selama pengembangan aplikasi dijalankan di localhost. Keputusan hosting, penyimpanan berkas, domain, dan HTTPS ada di bagian 11, sedangkan detail deploy yang masih ditunda (rotasi rahasia produksi, backup) ada di bagian 13 (U13); jangan menebaknya.

## 1. Tujuan dan status

Koreksi-in membantu Pengajar (guru atau dosen) mengoreksi jawaban esai atau jawaban singkat peserta didik. Sistem hanya memberi skor kemiripan dan kategori sebagai rekomendasi. Pengajar memegang nilai akhir. Sistem tidak pernah mengeluarkan nilai huruf. Ada dua peran: Pengajar dan Admin (Admin hanya mengelola akun Pengajar dan memantau penggunaan, tanpa akses ke isi kunci jawaban dan jawaban peserta didik).

Status per Desember 2026:

- Seluruh fitur Pengajar (FR1–FR22, FR27–FR31) serta fitur Admin (FR23–FR26) sudah Selesai di implementasi. Rincian status tiap fitur ada di bagian 3; pekerjaan berikutnya dikerjakan satu per satu atas permintaan pemilik proyek.

## 2. Glosarium dan istilah UI

Istilah UI wajib Bahasa Indonesia. Nama di kode mengikuti ERD (Indonesia), lihat bagian 5.

| Istilah UI | Nama di kode | Arti |
|---|---|---|
| Pengajar | `Pengguna.peran = 'pengajar'` | Pengguna utama yang mengoreksi. Berstatus langganan Free atau Pro |
| Admin | `Pengguna.peran = 'admin'` | Mengelola akun Pengajar dan memantau penggunaan. Dibuat developer, tidak ada menu tambah Admin |
| Peserta didik | kolom `nama_peserta_didik` | Hanya nama yang diketik Pengajar, tanpa akun |
| Batch Koreksi | tabel `Batch` | Satu sesi koreksi berisi soal dan lembar jawaban. Status Aktif atau Selesai |
| Kunci Jawaban | tabel `Soal`, kolom `kunci_jawaban` | Satu butir hanya menyimpan nomor dan teks kunci jawaban (TIDAK menyimpan teks soal). Di UI bagian kunci jawaban memakai label "Kunci Jawaban" dan "Kunci Jawaban Soal ke-N"; di Dashboard Hasil Koreksi dan ekspor tetap "Soal N" |
| Lembar Jawaban | tabel `File_Jawaban` | Satu file (foto, scan, PDF) milik satu peserta didik, boleh berisi jawaban beberapa soal |
| Hasil Koreksi | tabel `Hasil_Koreksi` | Satu baris per Lembar Jawaban per Soal |
| Skor Kemiripan | `Hasil_Koreksi.skor_sistem` | Bilangan bulat 0 sampai 100 dari LLM-judge |
| Kategori Kualitatif | `Hasil_Koreksi.kategori` | Sangat Mirip, Cukup Mirip, Kurang Mirip, Tidak Mirip |
| Nilai Akhir | `Hasil_Koreksi.skor_revisi` | Nilai yang ditetapkan Pengajar secara manual (revisi sebelum ekspor), terpisah dari skor sistem. NULL berarti Pengajar belum merevisi |
| Ambang Batas | konstanta di kode | Batas skor ke kategori. Tetap, ditetapkan developer |
| Status Pemrosesan | `File_Jawaban.status_proses` | Diproses, Selesai, Gagal |
| Langganan | `Pengguna.status_langganan` | Free atau Pro. Pro berlaku 1 bulan (Rp 30.000) atau 3 bulan (Rp 80.000) tanpa perpanjangan otomatis |
| tabel Dashboard Hasil Koreksi | tab di Halaman Batch | Tulis selengkapnya, bukan sekadar "dashboard" |
| Dashboard Pantauan | halaman Admin | Halaman utama Admin |
| Halaman Pemasaran | halaman publik | Halaman pertama bagi pengunjung yang belum login |

## 3. Cakupan fitur (31 FR)

Status: **Selesai** (sudah di kode dan lolos uji), **Perbaikan** (sudah ada, ada selisih yang harus diperbaiki, lihat catatan), **Belum dikerjakan**.

| FR | Isi singkat | UC | Status |
|---|---|---|---|
| FR1 | Registrasi (dengan verifikasi email kode 6 angka), login, logout, reset password Pengajar. Admin login dan logout | - | Selesai. Registrasi (verifikasi email kode 6 angka: lihat bagian 6), login, logout, reset password Pengajar (reset password: lihat F-RESET) dan Admin keduanya sudah; peran dibaca dari database tiap request (NFR9) |
| FR2 | Status langganan di profil | UC-01 | Selesai |
| FR3 | Kelola batch: buat, ubah nama, dan hapus | UC-02, UC-03, UC-25 | Selesai. Batas batch aktif akun Free berlaku lewat FR18 |
| FR4 | Kunci jawaban diketik | UC-04 | Selesai |
| FR5 | Kunci jawaban dari file | UC-04 | Selesai |
| FR6 | OCR file kunci | UC-04 | Selesai |
| FR7 | Tinjau atau edit hasil OCR kunci sebelum disimpan | UC-04 | Selesai |
| FR8 | Unggah jawaban peserta didik | UC-05 | Selesai. Batas jumlah jawaban per akun berlaku lewat FR18 |
| FR9 | Nama peserta didik diisi manual | UC-05 | Selesai |
| FR10 | OCR jawaban peserta didik | UC-05 | Selesai |
| FR11 | Status pemrosesan per file dan Coba Lagi manual | UC-06 | Selesai (status di daftar file pada tab Kunci dan Jawaban; Coba Lagi manual) |
| FR12 | Hitung skor kemiripan | - | Selesai |
| FR13 | Petakan skor ke kategori (ambang tetap 80, 50, dan 11) | - | Selesai |
| FR14 | Tabel Dashboard Hasil Koreksi, termasuk urutkan hasil | UC-07 dan UC-26 | Selesai |
| FR15 | Edit teks OCR, skor dihitung ulang | UC-08 | Selesai |
| FR16 | Nilai akhir manual | UC-09 | Selesai |
| FR17 | Ekspor rekap nilai .xlsx (Pro) | UC-12 | Selesai |
| FR18 | Batas batch aktif, soal, dan jawaban per jenis akun | UC-02, UC-04, UC-05 | Selesai |
| FR19 | Integrasi payment gateway (Midtrans, Sandbox) | UC-10 | Selesai |
| FR20 | Status akun otomatis dari pembayaran, beserta masa berlaku | UC-11 | Selesai |
| FR21 | Dashboard ringkasan Pengajar | UC-13 | Selesai |
| FR22 | Selesaikan batch | UC-14 | Selesai |
| FR23 | Admin: Lihat daftar akun Pengajar, cari dan filter | UC-15 | Selesai |
| FR24 | Admin: Ubah status langganan dan masa berlaku | UC-16 | Selesai |
| FR25 | Admin: Nonaktifkan dan aktifkan akun pengajar | UC-17 | Selesai |
| FR26 | Admin: Dashboard Pantauan | UC-18 | Selesai |
| FR27 | Pengajar: Hubungi Admin | UC-19 | Selesai |
| FR28 | Sistem: Kirim email konfirmasi pembayaran berhasil/kedaluwarsa | UC-24 | Selesai |
| FR29 | Pengajar: Lihat halaman Profil (akun, paket, ganti kata sandi) | UC-20 | Selesai |
| FR30 | Pengajar: Ubah nama dan ganti kata sandi di halaman Profil | UC-21 dan UC-22 | Selesai |
| FR31 | Pengajar: Lihat halaman invoice pembayaran yang sudah lunas | UC-23 | Selesai (dicetak atau disimpan sebagai PDF lewat fitur cetak peramban, bukan unduhan file) |

Halaman Pemasaran dan Kebijakan Privasi adalah halaman pendukung (bukan FR maupun UC); rinciannya ada di bagian 9 (F-PEMASARAN) dan `docs/UI.md`.

Konsekuensi status saat ini:

- Tabel `Transaksi_Pembayaran` sudah dibuat (FR19/FR20). Kolom `Pengguna.status_langganan` dan `masa_berlaku_pro` dipakai lewat helper tunggal `jenis_akun_efektif(pengguna)` (memperlakukan akun Pro yang `masa_berlaku_pro`-nya sudah lewat sebagai Free), dikembalikan oleh `GET /api/auth/saya` sebagai label dan masa berlaku di profil (FR2, FR20), dan dipakai pada semua pemeriksaan batas kuota akun (FR18). Tautan ke halaman Langganan (`/langganan`) sudah tampil pada pesan penolakan F-BATCH, F-UNGGAH (Free), dan F-EKSPOR.
- Kolom `Pengguna.peran` ENUM('pengajar','admin') dan `dinonaktifkan_pada` TIMESTAMP sudah ada (migrasi e8f3g5h6i7j8). Semua akun lama diisi `peran='pengajar'`. Penegakan `dinonaktifkan_pada` (FR25) sudah aktif di login (`LOGIN_GAGAL`), refresh token (`SESI_BERAKHIR`), semua request terproteksi (`SESI_BERAKHIR`), permintaan lupa password (respons generik tanpa token/email), dan atur-ulang password (`TOKEN_RESET_TIDAK_VALID`).
- Kolom `Batch.status` sudah ada; nilai `aktif` dan `selesai` sudah dipakai (FR22 Selesai).
- Kolom `Hasil_Koreksi.skor_revisi` dan `skor_hitung_ulang` kini terpakai lewat FR15 dan FR16: `skor_revisi` diisi Pengajar lewat aksi "Ubah Nilai Akhir" (FR16), `skor_hitung_ulang` ditandai saat hitung ulang skor via judge gagal (FR15).
- Halaman daftar batch di Beranda sudah ada, karena Pengajar perlu membuka batch miliknya.
- FR29 sampai FR30 (F-PROFIL): backend, tes, kolom lockout, dan halaman `/profil` di frontend sudah selesai ujung ke ujung (lihat bagian 9 F-PROFIL dan bagian 5).
- FR28 dan FR31 (F-INVOICE): pengiriman email konfirmasi pembayaran berhasil/kedaluwarsa (desain HTML tabel inline beserta versi teks biasa), endpoint `GET /api/langganan/invoice/{id_order}`, halaman `/invoice/:id_order` (dengan fitur cetak/simpan PDF lewat peramban), serta seksi "Riwayat transaksi" di `/langganan` sudah selesai ujung ke ujung (lihat bagian 9 F-INVOICE).

## 4. Aturan produk

Aturan umum:

- Lembar jawaban WAJIB mencantumkan nomor soal. Sistem memisahkan jawaban per soal berdasarkan nomor itu.
- Satu soal punya satu kunci berupa teks. Kunci diketik atau berasal dari OCR file kunci lalu diedit Pengajar (FR5 sampai FR7, F-KUNCI-FILE). Yang tersimpan tetap teks.
- Nomor soal dibuat sistem berurutan (1, 2, 3, dst). Tampilan per butir di bagian kunci jawaban berjudul "Kunci Jawaban Soal ke-1", "Kunci Jawaban Soal ke-2".
- Kunci jawaban TIDAK BOLEH ditambah setelah ada Lembar Jawaban pertama di batch itu. Pesan: "Kunci jawaban tidak dapat ditambah setelah jawaban diunggah."
- Format file jawaban: PDF, PNG, JPG/JPEG. Maksimal 10 MB per file. PDF maksimal 15 halaman. Validasi berdasarkan isi file (signature byte), bukan hanya ekstensi.
- Unggahan bersifat all-or-nothing per kiriman: jika satu file atau satu nama dalam satu kiriman tidak valid, TOLAK kiriman itu, simpan apa pun tidak untuk kiriman itu, dan tampilkan alasannya.
- Nama peserta didik diisi per file, tidak boleh kosong (setelah trim), maksimal 100 karakter. Nama yang sama boleh dipakai berulang.
- Endpoint unggah menerima maksimal 10 file per kiriman (ukuran kiriman antara frontend dan endpoint, bukan batas yang dilihat Pengajar; di UI Pengajar dapat mengumpulkan daftar file terpilih hingga sisa slot jawaban batch sesuai jenis akun lalu frontend mengirimnya berurutan per 10 file). Backend memecah file setiap kiriman ke grup maksimal 5 file per request OCR (bagian 8).
- Data tidak dapat diubah atau dihapus satuan: kunci jawaban, file jawaban, nama peserta didik. Kesalahan input diperbaiki dengan menghapus batch lalu membuatnya lagi (FR3, Selesai). Yang dapat diubah hanya nama batch (FR3), teks hasil OCR jawaban (FR15), dan nilai akhir (FR16).
- Isolasi data: Pengajar hanya dapat mengakses batch miliknya. Akses ke ID milik Pengajar lain atau ID yang tidak ada mengembalikan 404.
- Admin TIDAK BOLEH mengakses isi kunci jawaban, file jawaban, maupun hasil koreksi. Endpoint batch, soal, file jawaban, dan hasil hanya untuk peran Pengajar.
- Batch Selesai bersifat read-only, kecuali nama batch (FR3): tidak bisa menambah soal, mengunggah jawaban, Coba Lagi, mengedit teks OCR, atau mengubah nilai akhir, tetapi namanya tetap dapat diubah. Tetap bisa dilihat, diekspor (Pro), dan dihapus, dan tidak dihitung sebagai batch aktif.
- Privasi: pada Gemini free tier, konten yang dikirim dapat dipakai Google untuk peningkatan produk dan dibaca reviewer manusia. Cantumkan sebagai catatan di README, jangan di UI.

Batas menurut jenis akun (FR18):

| Batas | Free | Pro |
|---|---|---|
| Batch aktif | 1 | tidak dibatasi |
| Kunci jawaban per batch | 15 | 50 |
| Jawaban peserta didik per batch | 15 | 50 |
| Ekspor rekap nilai | tidak | ya |

Batas pada tabel di atas berlaku lewat satu helper `jenis_akun_efektif(pengguna)` (yang memperlakukan akun Pro dengan `masa_berlaku_pro` sudah lewat sebagai Free) dan satu peta konstanta batas per jenis akun, dengan pemeriksaan atomik (`SELECT ... FOR UPDATE` pada baris induk `Pengguna` atau `Batch`) terhadap permintaan bersamaan.

Akun Pro yang kembali ke Free (masa berlaku habis atau diubah Admin):

- Semua data tetap tersimpan dan tetap dapat dibuka: batch, soal, jawaban, dan hasil koreksi. Tidak ada data yang dihapus atau disembunyikan karena melebihi batas.
- Batas Free (tabel di atas) berlaku apa adanya untuk aksi baru. Akun dengan lebih dari 1 batch aktif tidak dapat membuat batch baru. Batch yang jumlah soal atau jawabannya sudah melewati batas Free tidak dapat ditambah lagi. Pengajar tetap dapat melihat data batch dan menyelesaikan batch (FR22) sampai batch aktifnya sesuai batas.
- Ekspor (FR17) tidak tersedia.
- Sistem HARUS menawarkan upgrade ke Pro lagi lewat pesan penolakan aksi yang memuat tautan ke Halaman Langganan (F-BATCH, F-UNGGAH, dan F-EKSPOR) dan tombol "Upgrade ke Pro" di Halaman Langganan.

## 5. Data

PostgreSQL 15+, SQLAlchemy 2.0 async, migrasi hanya lewat Alembic. Semua PK adalah UUID. Pola nama PK `id_<tabel>`, kecuali `File_Jawaban` (`id_file`) dan `Hasil_Koreksi` (`id_koreksi`). Nama tabel dan kolom di bawah adalah nama persis di kode dan database, dan tabel ini adalah satu-satunya sumber skema. Jika sebuah nama kolom tidak tertulis di sini, tanya.

Enum PostgreSQL native. Di SQLAlchemy pakai Python `Enum` dengan `values_callable` agar yang tersimpan adalah nilai huruf kecil seperti `free`, bukan `FREE`.

Semua kolom waktu di bagian ini (termasuk `Transaksi_Pembayaran`) adalah TIMESTAMP dengan zona waktu: SQLAlchemy `DateTime(timezone=True)`, PostgreSQL `timestamptz`. Penulisan "TIMESTAMP" di tabel berikut adalah singkatan untuk itu.

| Tabel | Kolom |
|---|---|
| `Pengguna` | `id_pengguna`, `nama` VARCHAR(100) NOT NULL, `email` VARCHAR(255) UNIQUE NOT NULL (disimpan lowercase), `password_hash` VARCHAR(255) NOT NULL (bcrypt), `status_langganan` ENUM('free','pro') NOT NULL DEFAULT 'free', `masa_berlaku_pro` TIMESTAMP NULL, `dibuat_pada` TIMESTAMP NOT NULL DEFAULT now(), `reset_token_hash` VARCHAR(64) NULL UNIQUE (hash SHA-256 token reset password; NULL berarti tidak ada permintaan reset yang berlaku), `reset_dibuat_pada` TIMESTAMP NULL (waktu token reset dibuat), `peran` ENUM('pengajar','admin') NOT NULL DEFAULT 'pengajar' (registrasi selalu mengisi 'pengajar'; Admin hanya dibuat developer), `dinonaktifkan_pada` TIMESTAMP NULL (NULL berarti akun aktif), `percobaan_password_gagal` INT NOT NULL DEFAULT 0 (hitungan percobaan salah berurutan di F-PROFIL ganti kata sandi, bagian 9), `percobaan_terkunci_sampai` TIMESTAMP NULL (NULL berarti tidak terkunci) |
| `Sesi` | `id_sesi`, `id_pengguna` FK NOT NULL ON DELETE CASCADE, `refresh_token_hash` VARCHAR(64) UNIQUE NOT NULL (SHA-256), `dibuat_pada` NOT NULL DEFAULT now(), `terakhir_dipakai_pada` NOT NULL (diisi service), `kedaluwarsa_pada` NOT NULL (diisi service), `dicabut_pada` NULL. Satu baris per login, sehingga satu akun boleh punya beberapa sesi aktif (multi-perangkat) |
| `Verifikasi_Pendaftaran` | `email` VARCHAR(255) PK (lowercase), `nama` VARCHAR(100) NOT NULL, `password_hash` VARCHAR(255) NOT NULL (bcrypt), `kode_hash` VARCHAR(64) NULL (SHA-256 kode 6 angka; NULL berarti tidak ada kode yang berlaku), `kode_dibuat_pada` TIMESTAMP NOT NULL (waktu kode terakhir dibuat), `percobaan_salah` INT NOT NULL DEFAULT 0, `jumlah_permintaan` INT NOT NULL DEFAULT 0 (jumlah permintaan kode dalam jendela satu jam), `jendela_mulai` TIMESTAMP NOT NULL (awal jendela satu jam batas permintaan). Tabel sementara data pendaftaran yang belum terverifikasi (bagian 6); tanpa foreign key |
| `Batch` | `id_batch`, `id_pengguna` FK NOT NULL ON DELETE CASCADE, `nama_batch` VARCHAR(100) NOT NULL, `status` ENUM('aktif','selesai') NOT NULL DEFAULT 'aktif', `dibuat_pada` NOT NULL DEFAULT now() |
| `Soal` | `id_soal`, `id_batch` FK NOT NULL ON DELETE CASCADE, `no_soal` INT NOT NULL, `kunci_jawaban` TEXT NOT NULL. UNIQUE (`id_batch`, `no_soal`). Tanpa teks soal, tanpa vektor |
| `File_Jawaban` | `id_file`, `id_batch` FK NOT NULL ON DELETE CASCADE, `nama_peserta_didik` VARCHAR(100) NOT NULL, `path` VARCHAR(255) NOT NULL, `status_proses` ENUM('diproses','selesai','gagal') NOT NULL, `pesan_error` TEXT NULL, `jumlah_retry` INT NOT NULL DEFAULT 0, `diunggah_pada` TIMESTAMP NOT NULL DEFAULT now() |
| `Hasil_Koreksi` | PK `id_koreksi`, `id_file` FK NOT NULL ON DELETE CASCADE, `id_soal` FK NOT NULL ON DELETE CASCADE, `teks_ocr` TEXT NOT NULL DEFAULT '', `skor_sistem` INT NULL (CHECK 0 sampai 100), `kategori` ENUM('sangat_mirip','cukup_mirip','kurang_mirip','tidak_mirip') NULL, `skor_revisi` INT NULL (CHECK 0 sampai 100; Nilai Akhir yang diisi Pengajar secara manual lewat FR16), `skor_hitung_ulang` BOOLEAN NOT NULL DEFAULT false (penanda bahwa penghitungan ulang skor setelah edit teks OCR gagal; true sampai berhasil). UNIQUE (`id_file`, `id_soal`). Tanpa kolom `alasan`, tanpa vektor, tanpa hash masukan |
| `Transaksi_Pembayaran` | `id_transaksi` UUID PK, `id_pengguna` FK NOT NULL (ON DELETE CASCADE), `id_order` VARCHAR(50) UNIQUE NOT NULL (ID order yang dikirim ke Midtrans, format `KRS-<uuid4 hex>`), `paket` ENUM('pro_1_bulan','pro_3_bulan') NOT NULL, `nominal` INT NOT NULL (rupiah), `status` ENUM('menunggu','berhasil','gagal','kedaluwarsa') NOT NULL DEFAULT 'menunggu', `diperbarui_pada` TIMESTAMP NOT NULL, `dibuat_pada` TIMESTAMP NOT NULL DEFAULT now(), `metode_pembayaran` VARCHAR(50) NULL (FR28/FR31; label singkat dipetakan dari `payment_type` notifikasi Midtrans, misal "Transfer Bank", "QRIS"; tipe tidak dikenal disimpan mentah; transaksi lama dan baris yang belum pernah menerima notifikasi tetap NULL). Arti status: `menunggu` (transaksi dibuat, belum dibayar), `berhasil` (dibayar, Pro aktif, status akhir), `gagal` (kartu ditolak atau transaksi dibatalkan; bukan status akhir -- bisa berpindah ke `berhasil` bila pembayar mencoba kartu lain pada `order_id` yang sama dan notifikasi sukses berikutnya valid, lihat F-LANGGANAN), `kedaluwarsa` (batas bayar lewat, status akhir). Nilai `nominal` mengikuti harga paket: 30000 untuk `pro_1_bulan`, 80000 untuk `pro_3_bulan`; harga dan durasi (30 dan 90 hari tetap) disimpan di konfigurasi (`backend/app/services/langganan.py`), bukan ditulis di banyak tempat |
| `Pemakaian_Gemini` | `id_pemakaian_gemini` UUID PK, `tanggal` DATE NOT NULL (tanggal hari menurut zona waktu `America/Los_Angeles`), `model` VARCHAR(100) NOT NULL, `jumlah_panggilan` INT NOT NULL DEFAULT 0. UNIQUE (`tanggal`, `model`). Menyimpan jumlah panggilan API Gemini per hari per model untuk pagar anggaran `GEMINI_RPD_LIMIT` (bagian 8) dan Dashboard Pantauan Admin (FR26); baris hari sebelumnya tidak dibersihkan otomatis |

Aturan data:

- `File_Jawaban.path` adalah path relatif `uploads/<id_batch>/<id_file>.<ext>`. Nama asli file TIDAK disimpan. Lokasi fisiknya bergantung pada `STORAGE_BACKEND` (lihat bagian 11): `lokal` (dev/test) menyimpannya di bawah direktori `UPLOAD_DIR`; `s3` (produksi) memakai nilai `path` ini persis sebagai object key di bucket Supabase Storage "jawaban" (region ap-southeast-1) lewat protokol S3. Kedua backend memakai format kunci yang identik, jadi kolom `path` tidak berubah tipe dan tidak perlu migrasi saat pindah backend.
- `kategori` NULL selama `skor_sistem` NULL. Kategori dihitung dari `skor_sistem` oleh satu fungsi (bagian 7), tidak ditulis di tempat lain.
- `jumlah_retry` menghitung Coba Lagi manual (F-RETRY, FR11). Retry otomatis tidak dihitung.
- Penghapusan Batch (FR3) menghapus berkas fisik (lewat lapisan penyimpanan, bagian 11) oleh backend dan baris turunan lewat cascade.
- Konsistensi hasil (NFR14): jika teks jawaban dan kunci tidak berubah, hasil yang sudah tersimpan dipakai ulang dan Gemini tidak dipanggil lagi. Pembandingnya adalah `teks_ocr` yang tersimpan dengan teks baru; tidak ada kolom hash.
- `percobaan_password_gagal` dan `percobaan_terkunci_sampai` (F-PROFIL, bagian 9): setelah 5 kali salah berurutan pada ganti kata sandi, `percobaan_terkunci_sampai` diisi sekarang + 15 menit dan permintaan baru ditolak `GANTI_PASSWORD_TERKUNCI` (429) tanpa memeriksa password selama kunci masih berlaku. Direset ke 0/NULL saat verifikasi kata sandi lama berhasil, saat kunci sudah kedaluwarsa, dan saat reset password lewat email (F-RESET) berhasil.

## 6. Autentikasi, sesi, dan peran

Aturan ini sudah ditetapkan. Implementasi manual.

- Endpoint (prefix `/api/auth`): `POST /daftar` (200, `{nama, email, password}` → `{email}`; belum membuat akun, hanya mengirim kode verifikasi, lihat Registrasi di bawah); `POST /verifikasi-email` (201, `{email, kode}` → `{id_pengguna, nama, email}`); `POST /kirim-ulang-kode` (200, `{email}` → `{email}`); `POST /masuk` (200, `{email, password}` → `{access_token}` + cookie `refresh_token`); `POST /refresh` (200, baca cookie `refresh_token` → `{access_token}` + cookie `refresh_token` diperbarui); `POST /keluar` (204, baca cookie `refresh_token` → tanpa isi, cookie dihapus); `GET /saya` (200, header `Authorization: Bearer <access_token>` → `{nama, email, status_langganan, masa_berlaku_pro, peran, dibuat_pada}`); `POST /lupa-password` (200, `{email}` → `{pesan}`, lihat F-RESET); `POST /atur-ulang-password` (204, `{token, password_baru}` → tanpa isi, lihat F-RESET); `POST /periksa-token-reset` (204, `{token}` → tanpa isi; tidak mengonsumsi token, lihat F-RESET); `PATCH /profil` (200, login Pengajar, `{nama}` → `SayaResponse` terbaru, lihat F-PROFIL); `POST /ganti-password` (204, login Pengajar, `{password_lama, password_baru, konfirmasi_password_baru}` → tanpa isi, lihat F-PROFIL).
- Registrasi: `nama`, `email`, `password`. Email di-trim dan di-lowercase, lalu HARUS berformat email yang valid; format tidak valid ditolak dengan `VALIDASI_GAGAL` (422). Password minimal 8 karakter dan maksimal 72 byte, disimpan sebagai hash bcrypt. Email yang sudah terdaftar ditolak dengan pesan "Email sudah terdaftar". Setelah sukses, arahkan ke halaman masuk dengan pesan "Akun berhasil dibuat, silakan masuk". Registrasi tidak membuat sesi. Registrasi selalu membuat peran Pengajar.
- Verifikasi email pendaftaran (FR1): setelah form Daftar valid dan email belum terdaftar, backend membuat kode 6 angka (dari `secrets`), menyimpan hash SHA-256-nya bersama nama, email, hash password, waktu, dan hitungan percobaan salah di `Verifikasi_Pendaftaran` (bukan di `Pengguna`), mengirim kode ke email, lalu frontend mengarahkan ke `/verifikasi-email`. Akun Pengajar baru dibuat (dan baris tertunda dihapus) dalam satu transaksi setelah kode benar lewat `POST /verifikasi-email`; perilaku setelah berhasil (arahkan ke masuk dengan pesan "Akun berhasil dibuat, silakan masuk", tanpa sesi) dan penolakan email yang sudah terdaftar (409) tidak berubah. Aturan: kode berlaku 10 menit; kode baru (kirim ulang atau Daftar ulang) menggantikan yang lama; jeda minimal 60 detik antar permintaan kode untuk email yang sama; maksimal 5 permintaan kode per email per jendela satu jam; 5 kali salah berurutan menghanguskan kode (`kode_hash` jadi NULL, baris tetap ada agar hitungan jam tidak ter-reset) dan pengguna harus meminta kode baru. Bila email gagal terkirim (termasuk `SMTP_USER`/`SMTP_PASSWORD` kosong), permintaan ditolak `EMAIL_VERIFIKASI_GAGAL_TERKIRIM` (502) dan kode TIDAK disimpan; ini berbeda dengan email reset dan pembayaran yang kegagalannya hanya dicatat log. Email dikirim langsung (bukan BackgroundTasks) oleh `backend/app/services/email.py`: subjek "Kode verifikasi Koreksi-in", isi singkat (kode besar, masa berlaku 10 menit, "Jangan berikan kode ini kepada siapa pun. Jika Anda tidak memintanya, abaikan email ini."), HTML dengan cadangan teks. Daftar ulang dengan email yang sama menimpa nama dan hash password tertunda, sedangkan hitungan permintaan dan jeda tetap berlaku.
- Pembersihan oportunistik: pada setiap permintaan kode (`POST /daftar` dan `POST /kirim-ulang-kode`), backend menghapus baris `Verifikasi_Pendaftaran` yang kodenya sudah kedaluwarsa (lebih dari 10 menit), jendela satu jam batas permintaannya sudah lewat, dan `kode_dibuat_pada`-nya lebih dari 24 jam lalu (ketiganya harus terpenuhi). Tanpa tugas terjadwal, layanan, atau dependensi baru.
- Keterbatasan yang diketahui (verifikasi email pendaftaran): (1) pembersihan baris tertunda terjadi saat ada aktivitas permintaan kode, bukan terjadwal; (2) pendaftaran baru dengan email yang sama menimpa data tertunda sebelumnya.
- Login: `email` dan `password`. Jika gagal, pesan generik "Email atau password salah" (tanpa membedakan email atau password; diputuskan tetap generik pada 31 Okt 2026 agar daftar email terdaftar tidak mudah ditebak). Jika sukses, buat satu baris `Sesi` dan kirim access token. Admin dan Pengajar memakai endpoint login yang sama.
- Access token: JWT (HS256, rahasia `SECRET_KEY` dari environment), berlaku 15 menit, berisi `id_pengguna`, `id_sesi`, `exp`. Frontend menyimpannya di memori saja (bukan localStorage).
- Refresh token: string acak (`secrets.token_urlsafe`), BUKAN JWT. Yang disimpan di `Sesi.refresh_token_hash` hanya hash SHA-256-nya. Dikirim lewat cookie `refresh_token`: httpOnly, Path=/api/auth, masa 7 hari, tanpa atribut Domain (host-only di host API). Flag Secure dikendalikan environment variable `COOKIE_SECURE` (false di localhost http, true di produksi). SameSite dikendalikan `COOKIE_SAMESITE` (default `Lax`; `None` wajib disertai `COOKIE_SECURE=true`, divalidasi saat start). Default `Lax` cukup untuk deploy produksi (bagian 11) karena frontend Netlify dan API Fly.io berada di dua subdomain dari satu registrable domain yang sama (same-site menurut Public Suffix List), sehingga cookie tetap terkirim pada `POST /refresh` lintas-origin itu. **Kesimpulan CSRF**: dengan `SameSite=Lax`, halaman di site lain tidak bisa memicu `/refresh` atau `/keluar`; token CSRF terpisah TIDAK ditambahkan karena berlebihan untuk risiko yang tersisa (gangguan logout, bukan kebocoran data).
- Refresh: endpoint membaca cookie, cari `Sesi` dengan hash itu, `dicabut_pada` NULL, `kedaluwarsa_pada` belum lewat. Jika valid, set `terakhir_dipakai_pada` dan `kedaluwarsa_pada` menjadi sekarang + 7 hari (sliding), dan terbitkan access token baru. Refresh token TIDAK dirotasi. Jika tidak valid, 401.
- Setiap request ke endpoint terproteksi: verifikasi JWT, lalu cek di database bahwa `Sesi` itu belum dicabut dan belum kedaluwarsa, lalu baca `Pengguna`. Sesi yang dicabut langsung tidak berlaku.
- Logout: mengisi `dicabut_pada` pada sesi perangkat itu dan menghapus cookie. Tidak ada menu "keluar dari semua perangkat". Reset password dan penonaktifan akun (FR25) mencabut semua sesi akun.
- Frontend: saat aplikasi dibuka (termasuk reload), panggil endpoint refresh untuk memulihkan sesi. Jika access token habis atau menerima 401 pada request, panggil refresh sekali (single-flight: request paralel menunggu satu panggilan refresh yang sama), lalu ulangi request. Jika refresh gagal di halaman terproteksi, arahkan ke halaman masuk dengan pesan "Sesi berakhir, silakan masuk kembali." Saat sistem dibuka di alamat utama tanpa sesi yang valid, tampilkan Halaman Pemasaran. Setelah Pengajar atau Admin menekan Keluar, arahkan ke Halaman Pemasaran (tanpa pesan sesi berakhir).
- Semua halaman dan endpoint kecuali registrasi (termasuk halaman `/verifikasi-email` serta `POST /api/auth/verifikasi-email` dan `POST /api/auth/kirim-ulang-kode`), login, refresh, lupa password dan atur ulang password (halaman `/lupa-password` dan `/atur-ulang-password` serta `POST /api/auth/lupa-password` dan `POST /api/auth/atur-ulang-password`), Halaman Pemasaran, dan webhook Payment Gateway membutuhkan login.
- Peran (NFR9, Selesai): peran diperiksa di sisi server pada SETIAP request lewat dependensi (`pengajar_saat_ini` atau `admin_saat_ini`), bukan dari klaim JWT di frontend. Endpoint Admin hanya untuk peran Admin dan menolak Pengajar dengan 403 `AKSES_DITOLAK`. Endpoint Pengajar menolak Admin dengan 403. Akun dengan `dinonaktifkan_pada` terisi ditolak di login (`401 LOGIN_GAGAL`, pesan generik "Email atau password salah"), refresh token (`401 SESI_BERAKHIR`), semua request terproteksi (`401 SESI_BERAKHIR`), permintaan lupa password (tidak membuat token/email, tetap merespons generik), dan atur-ulang password (`400 TOKEN_RESET_TIDAK_VALID`), serta seluruh sesinya dicabut saat penonaktifan (FR25).
- Akun Admin dibuat developer lewat skrip `backend/scripts/buat_admin.py` (interaktif: nama, email, password via getpass min 8 karakter). Skrip dapat dijalankan: lokal `python -m scripts.buat_admin`, Docker `docker compose run --rm backend python -m scripts.buat_admin`, produksi Fly.io `fly console` lalu jalankan skrip di sana (paling aman, mesin sementara dengan TTY). Kredensial TIDAK BOLEH ditulis di kode, argumen CLI, atau log. Email yang sudah terdaftar ditolak.
- Rate limit login TIDAK diterapkan. Permintaan tautan reset password hanya dibatasi oleh jeda 60 detik per akun (F-RESET). Risiko brute force admin login dicatat sebagai temuan (layak pertimbangan di PR terpisah saat analisis multi-pengguna).
- Reset password (FR1): lewat tautan yang dikirim ke email, tanpa tabel baru, lihat F-RESET di bagian 9. Token disimpan sebagai hash di dua kolom `Pengguna` (bagian 5), sama seperti pola refresh token di `Sesi`. Endpoint backend (`POST /api/auth/lupa-password` dan `POST /api/auth/atur-ulang-password`) dan halaman frontend (`/lupa-password` dan `/atur-ulang-password`).

## 7. Penilaian (LLM-judge)

Keputusan 17 Okt 2026: penentu skor adalah LLM-judge `gemini-3.5-flash-lite`. Embedding dan cosine similarity sudah diuji di Spike dan gagal membedakan jawaban salah (0 dari 21 terdeteksi), sehingga TIDAK dipakai. Jangan menulis kode embedding.

- Input: pasangan (kunci jawaban, teks jawaban hasil OCR) untuk semua item dalam satu grup file, dikirim dalam SATU request dengan structured output.
- Output terstruktur per item: id item yang dikembalikan apa adanya dan `skor` (integer 0 sampai 100). Tanpa alasan.
- Skala berjangkar yang HARUS ada di prompt: 0 sampai 10 untuk jawaban salah atau hampir tidak sesuai kunci; 11 sampai 49 untuk sebagian kecil benar; 50 sampai 79 untuk sebagian benar; 80 sampai 100 untuk benar. Penilaian menilai kesetaraan klaim dengan kunci jawaban, bukan kemiripan topik atau kata: kunci jawaban adalah satu-satunya acuan isi (bukan pengetahuan umum model), dan parafrase, sinonim, gaya penulisan, ejaan, atau kesalahan baca OCR yang kecil TIDAK mengurangi skor selama klaimnya tetap setara. Jawaban yang membahas topik yang sama tetapi klaimnya, angka, atau arahnya berbeda atau terbalik dari kunci TIDAK dianggap bermakna sama dan diberi skor rendah, 0 bila bertentangan langsung. Jawaban yang memuat sebagian klaim kunci diberi skor sebagian sesuai porsi yang tercakup, bukan 0. Aturan ini (dengan beberapa contoh pendek bertopik netral) dikirim lewat `system_instruction`, bukan sebagai bagian awal pesan, dan `temperature`/`top_p`/`top_k` sangat disarankan tidak diubah dari default sesuai panduan resmi Gemini 3.x untuk model ini.
- Jika teks jawaban kosong (jawaban untuk nomor itu tidak ditemukan), judge TIDAK dipanggil untuk item itu: `skor_sistem` = 0, `kategori` = `tidak_mirip`, `teks_ocr` = ''. UI menampilkan "(jawaban tidak ditemukan)".
- Kategori dari satu fungsi `kategori_dari_skor(skor)`: skor >= 80 `sangat_mirip` (Sangat Mirip), 50 sampai 79 `cukup_mirip` (Cukup Mirip), 11 sampai 49 `kurang_mirip` (Kurang Mirip), 0 sampai 10 `tidak_mirip` (Tidak Mirip). Konstanta ini tetap dan tidak bisa diubah Pengajar.
- Skor adalah pendapat model dan dapat bervariasi antar run. Ditampilkan sebagai rekomendasi. Konsistensi untuk masukan yang sama dijaga dengan memakai ulang hasil tersimpan (bagian 5, NFR14).
- Hasil Spike untuk acuan: jawaban benar mendapat skor 95 ke atas, jawaban salah 0, jawaban sebagian tersebar luas (sekitar 20 sampai 100) dan paling rawan meleset.
- Skor untuk soal berbentuk poin dihitung atas seluruh teks jawaban, bukan per poin.

## 8. Pemrosesan

- Berjalan async dengan FastAPI `BackgroundTasks`, satu worker, tanpa Celery atau Redis. Background task memakai sesi database pendek per fase agar koneksi pool tidak pernah ditahan selama pembacaan berkas atau panggilan Gemini: (a) sesi pendek untuk membaca metadata `File_Jawaban` dan `Soal` lalu menyalinnya ke struktur data polos dan menutup sesi; (b) memuat berkas dari penyimpanan dan menjalankan panggilan Gemini (OCR, judge) tanpa sesi database terbuka; (c) sesi baru per grup untuk menyimpan `Hasil_Koreksi` dan memperbarui status `File_Jawaban`.
- Setelah unggahan lolos validasi dan tersimpan, semua file berstatus `diproses` dan pemrosesan dimulai. Respons unggahan tidak menunggu pemrosesan.
- Pengelompokan: file dibagi ke grup menurut urutan unggah. Satu grup berisi maksimal 5 file, total 10 MB, dan total 15 halaman (gambar dihitung 1 halaman). Satu file selalu muat dalam satu grup. Batas ukuran grup 10 MB karena payload dikirim ke Gemini dalam bentuk base64 yang menambah sekitar 33% ukuran.
- Per grup, dua panggilan Gemini berurutan:
  1. OCR: satu request berisi semua file dalam grup dan daftar nomor soal batch itu. Output terstruktur per file: daftar `{no_soal, teks}`. Hanya nomor soal yang ada di batch. Jika jawaban untuk suatu nomor tidak ditemukan, JANGAN dimasukkan (kosong). Model TIDAK BOLEH menebak nomor soal, termasuk pada lembar tanpa nomor (Spike: Flash-Lite menebak jika lembar tanpa nomor). Jika ada file dalam grup yang sama sekali tidak mendapat item valid untuk nomor soal mana pun, file-file tersebut di-OCR ulang sekali dalam satu panggilan sebelum diputuskan kosong (bila panggilan ulang gagal, hanya file yang diulang yang ditandai gagal dengan pesan galat sesuai penyebabnya sementara file lain di grup tetap dilanjutkan ke judge).
  2. Judge (bagian 7): satu request untuk semua item (file x soal) dalam grup.
- Lalu simpan `Hasil_Koreksi` untuk setiap pasangan (file, soal batch itu), idempotent (unik per file dan soal), dan ubah status file menjadi `selesai`.
- Maksimal 2 panggilan Gemini paralel (semaphore). Panggilan lain menunggu.
- Semua panggilan Gemini HARUS lewat satu modul layanan (`backend/app/services/gemini.py`). Tidak ada file lain yang mengimpor `google-genai`. Modul itu memuat fungsi OCR grup, fungsi judge grup, retry, semaphore, dan penghitung anggaran.
- Penghitung anggaran: menghitung jumlah panggilan per model per hari (hari mengikuti zona waktu `America/Los_Angeles`, sama dengan reset kuota Google), disimpan secara persisten di tabel `Pemakaian_Gemini` (bagian 5) supaya tahan terhadap restart server dan mesin Fly.io yang tidur. Batas diambil dari environment variable `GEMINI_RPD_LIMIT` (default 450, di bawah batas 500). Klaim kuota dilakukan per percobaan panggilan (termasuk setiap percobaan retry) tepat saat panggilan benar-benar akan dikirim di dalam blok semaphore (`_SEM`), menggunakan sesi database pendek tersendiri (`AsyncSessionLocal`) yang langsung di-commit dan ditutup sebelum memanggil SDK Gemini sehingga tidak menahan koneksi pool dan tidak ikut hilang bila transaksi permintaan pemanggil di-rollback. Pemeriksaan batas dan penambahan hitungan (`+1`) dilakukan secara atomik lewat satu pernyataan PostgreSQL `INSERT ... ON CONFLICT (tanggal, model) DO UPDATE SET jumlah_panggilan = jumlah_panggilan + 1 WHERE jumlah_panggilan < :batas RETURNING jumlah_panggilan` (`INSERT` pertama hari itu mengisi `jumlah_panggilan = 1` dan `id_pemakaian_gemini` UUID secara eksplisit), sehingga aman untuk panggilan bersamaan (maks 2 paralel). Jika batas sudah tercapai (baik pada panggilan awal maupun saat akan melakukan retry), panggilan tidak dikirim dan diperlakukan sebagai kuota harian habis (`KuotaHarianHabis`, tanpa retry lanjutan). Setiap operasi database yang berhasil menyinkronkan hitungan di memori proses ke angka database; seluruh operasi database klaim dibatasi maksimal 5 detik (`_BATAS_WAKTU_DB_ANGGARAN`) supaya database yang lambat tidak menahan slot semaphore, dan bila database gagal diakses atau melewati batas waktu tersebut saat membaca atau menulis hitungan, kegagalan dicatat di log secara aman (hanya jenis exception, tanpa parameter SQL atau isi sensitif) lalu penghitung jatuh ke angka di memori proses agar kegagalan database anggaran tidak menggagalkan OCR atau judge. Batasan yang diketahui: setelah server restart, hitungan di memori proses mulai dari 0 sampai operasi database pertama berhasil; bila database langsung gagal diakses tepat setelah restart sebelum sempat tersinkron, fallback memori mulai menghitung dari 0 dan untuk sementara tidak mengetahui pemakaian yang sudah tercatat di database sebelum restart. Riwayat baris harian di `Pemakaian_Gemini` tidak dibersihkan otomatis. Setiap panggilan dicatat di log: model, jumlah item, dan hitungan harian, tanpa isi file, teks, atau kunci. Angka pemakaian di tabel `Pemakaian_Gemini` ini juga menjadi sumber "pemakaian kuota API harian" di Dashboard Pantauan Admin (FR26).
- Retry otomatis per grup: maksimal 3 kali dengan jeda 10, 30, 60 detik, hanya untuk 429 per menit dan kegagalan sementara (503, timeout). TIDAK ada retry jika kuota harian (RPD) habis. Jika kegagalan tidak dapat dibedakan dari kuota harian, perlakukan sebagai kuota harian.
- Jika sebuah grup gagal permanen: semua file di grup itu menjadi `gagal` dengan `pesan_error`, grup lain tidak terpengaruh. Jika OCR sudah berhasil tetapi judge gagal, simpan `teks_ocr` dengan `skor_sistem` NULL, file tetap `gagal`. Kegagalan pada fase 1 (pembacaan data awal `File_Jawaban`/`Soal`) ditangani dengan pola yang sama: seluruh `id_file` pada tugas tersebut ditandai `gagal` dengan pesan umum lewat helper aman `_tandai_id_gagal_aman` (log `DBAPIError` tanpa parameter SQL) agar Pengajar langsung dapat memakai Coba Lagi tanpa menunggu restart server. Jika penandaan status `gagal` itu sendiri juga gagal (misalnya database tidak terjangkau), kegagalan dicatat ke log secara aman tanpa parameter SQL, tidak melempar ke pemanggil, dan pemrosesan tetap lanjut ke grup berikutnya; baris yang tertinggal berstatus `diproses` akan disapu oleh `sapu_proses_tergantung` saat server dimulai ulang.
- Pesan `pesan_error` ditulis dalam Bahasa Indonesia, tanpa detail teknis atau kunci. Untuk 429, kuota, dan 503: "Layanan AI sedang sibuk atau kuota harian habis, coba lagi nanti." Untuk lainnya: "Gagal membaca file, silakan coba lagi."
- Saat server start, semua file berstatus `diproses` diubah menjadi `gagal` dengan pesan "Pemrosesan terhenti karena server dimulai ulang."
- Hemat API: panggilan dibatch seperti di atas, hasil disimpan sehingga tidak dihitung ulang tanpa alasan, API key hanya dari `GEMINI_API_KEY`. Semua test memakai mock Gemini, termasuk skenario yang tidak bisa dipicu dari luar (kegagalan satu grup, 503, timeout, retry 10/30/60 detik).
- Frontend polling status tiap 5 detik (rantai `setTimeout` setelah permintaan sebelumnya selesai), hanya selama ada file `diproses` pada batch yang sedang dibuka; polling berhenti dan menampilkan galat hanya setelah 3 kegagalan beruntun (hitungan direset ke 0 saat berhasil).
- Pengecualian (F-KUNCI-FILE, FR5-FR7): jalur OCR kunci jawaban (satu file, sinkron, tanpa judge) TIDAK memakai kebijakan retry di atas. Retry maksimal 1 kali (jeda 10 detik, bukan 10/30/60 detik 3x), tanpa retry bila kuota harian habis (sama seperti jalur lain), timeout per panggilan 50 detik (bukan 120 detik), dan seluruh panggilan (termasuk antrean semaphore) dibungkus batas waktu total 115 detik agar NFR1 (120 detik) tetap terjaga. Anggaran RPD dan semaphore maks 2 paralel tetap dipakai bersama. Lihat F-KUNCI-FILE untuk detail.

## 9. Layar dan alur

Halaman dan rute lengkap ada di `docs/UI.md` (Inventaris halaman). Halaman Batch punya DUA tab: Kunci dan Jawaban, dan tabel Dashboard Hasil Koreksi. Tab Status Pemrosesan DIHAPUS (diputuskan 31 Okt 2026): status tiap file tampil di daftar pada seksi Jawaban Peserta Didik. Semua teks UI Bahasa Indonesia.

Halaman statis `/kebijakan-privasi` dapat dibuka sebelum dan sesudah login tanpa pengalihan, dengan bilah atas menyesuaikan status login (Publik, Pengajar, atau Admin). Jika dibuka dari dalam aplikasi, navigasi kembali mengarah ke halaman sebelumnya; jika dibuka langsung lewat alamat, pengguna yang belum login diarahkan ke Pemasaran (`/`) dan pengguna yang sudah login diarahkan ke beranda sesuai perannya (`/` untuk Pengajar, `/admin` untuk Admin). Komponen `Footer` bersama dipasang pada tata letak publik konten (`/`, `/kebijakan-privasi`) dan tata letak halaman setelah login (`TataLetakTerproteksi`; tidak tampil di halaman kartu publik maupun 404, dan disembunyikan saat cetak). Isi teks, struktur kartu, dan rincian tampilan keduanya ada di `docs/UI.md` (bagian 14 dan Footer).

Aturan form (berlaku untuk semua form): validasi masukan menghasilkan pesan dari aplikasi persis seperti tertulis di bagian 10 (pesan galat) dan `docs/UI.md` (teks layar non-galat), ditampilkan di bawah form atau di dekat kolomnya. TIDAK BOLEH bergantung pada bubble validasi bawaan browser (misalnya atribut `required` tanpa `noValidate`).

### F-AUTH (FR1)
Mengikuti bagian 6. Setelah form Daftar valid, kode verifikasi dikirim ke email dan pengguna diarahkan ke `/verifikasi-email` (rancangan di `docs/UI.md`); frontend hanya menyimpan `{email, waktuBerakhir}` hitung mundur kirim ulang di `sessionStorage` (pola Lupa Password), dan tanpa data itu halaman mengarahkan ke `/daftar`. Beranda hanya dapat diakses setelah login. Tombol Keluar tersedia di semua halaman terproteksi.

### F-BATCH (FR3, UC-02, UC-25)
Endpoint (prefix `/api/batch`, semua butuh login Pengajar): `GET /api/batch` (daftar batch milik pengguna, `dibuat_pada` terbaru dulu), `POST /api/batch` (`{nama_batch}` → `BatchResponse`), `GET /api/batch/{id_batch}` (detail satu batch), `PATCH /api/batch/{id_batch}` (`{nama_batch}` → `BatchResponse`, berlaku untuk batch Aktif maupun Selesai).
1. Di Beranda, Pengajar melihat daftar batch miliknya (nama, tanggal dibuat) dan dapat membuat batch baru (teks sapaan, keadaan kosong, dan label tombol ada di `docs/UI.md` bagian 4). Daftar batch di Beranda diurutkan di klien dengan batch Aktif di atas dan batch Selesai di bawah, serta terbaru di atas di dalam tiap kelompok.
2. Form meminta nama batch. Sistem memvalidasi nama tidak kosong (setelah trim), membuat batch berstatus `aktif`, lalu membuka Halaman Batch yang baru.
- Nama kosong: tolak dengan `NAMA_BATCH_KOSONG` (bagian 10), tidak menyimpan.
- Gagal simpan: `GAGAL_BUAT_BATCH` (bagian 10), batch tidak dibuat.
- Akun Free yang sudah punya 1 batch aktif (FR18): tolak dengan `BATAS_BATCH_AKTIF_TERCAPAI` (bagian 10) disertai tautan ke `/langganan` pada frasa "Upgrade ke Pro".

Edit Nama Batch (FR3, UC-25): Pengajar mengubah nama batch berstatus `aktif` maupun `selesai` lewat `PATCH /api/batch/{id_batch}` (isolasi batch sama seperti `GET /api/batch/{id_batch}` → `404 BATCH_TIDAK_DITEMUKAN`). Aturan nama sama seperti pembuatan batch: spasi tepi dipangkas, kosong setelah dipangkas ditolak `400 NAMA_BATCH_KOSONG`, lebih dari 100 karakter ditolak `422 VALIDASI_GAGAL`, gagal simpan `500 GAGAL_UBAH_NAMA_BATCH` (semua pesan di bagian 10), dan bila nama tidak berubah form ditutup tanpa mengirim permintaan ke server. Nama baru langsung tampil di Beranda tanpa muat ulang. Tampilan dan perilaku form sebaris (pemicu di Beranda dan Halaman Batch, fokus, penguncian tombol, `Enter`/`Esc`) mengikuti `docs/UI.md` bagian 4 dan bagian 5 ("Edit Nama Batch").

### F-KUNCI (FR4, UC-04, hanya ketik)
Endpoint (prefix `/api/batch/{id_batch}/soal`, semua butuh login Pengajar): `GET` (daftar soal urut `no_soal`), `POST` (`{kunci_jawaban}` → `SoalResponse`, `no_soal` dibuat sistem berurutan, tidak diterima dari klien).
Di tab Kunci dan Jawaban (`docs/UI.md` bagian 5, Seksi "Kunci Jawaban"):
1. Pengajar menambah kunci jawaban berikutnya ("Kunci Jawaban Soal ke-N"), mengetik kunci, lalu menyimpan.
2. Sistem memvalidasi tidak kosong dan tidak mengandung emoji, menyimpan, dan menambahkan kunci jawaban ke daftar (hanya baca).
- Kunci kosong atau hanya spasi: tolak di aplikasi dengan `KUNCI_KOSONG` (bagian 10), tanpa permintaan terkirim.
- Kunci mengandung emoji: tolak di aplikasi dan di server dengan `KUNCI_MENGANDUNG_EMOJI` (bagian 10), tanpa permintaan terkirim bila tertolak di aplikasi. Simbol ilmiah biasa tetap diterima; definisi rentang emoji ada di implementasi (`backend/app/services/soal.py`).
- Kunci jawaban di atas batas jenis akun (15 untuk Free, 50 untuk Pro; FR18) atau penambahan setelah ada lembar jawaban: ditolak dengan `BATAS_SOAL_TERLAMPAUI` atau `SOAL_SETELAH_JAWABAN` (bagian 4 dan 10). Saat batas sudah tercapai, tombol "Tambah Kunci Jawaban" diganti pesan `BATAS_SOAL_TERLAMPAUI` agar Pengajar tidak membuka form yang pasti ditolak.
- Gagal simpan: `GAGAL_TAMBAH_SOAL` (bagian 10), kunci jawaban tidak ditambahkan, Pengajar boleh mencoba lagi.

### F-UNGGAH (FR8, FR9, FR11 bagian tampilan, UC-05, UC-06)
Endpoint (prefix `/api/batch/{id_batch}/file-jawaban`, semua butuh login Pengajar, isolasi batch sama seperti F-KUNCI): `GET` (daftar file jawaban batch itu urut `diunggah_pada` naik, masing-masing `{id_file, nama_peserta_didik, status_proses, pesan_error}`), `POST` (multipart: `files` (0-10 file) dan `nama_peserta_didik` (daftar nama sejajar urutan file) → daftar `FileJawabanResponse` yang baru dibuat, status 201).
Prasyarat: batch memiliki minimal satu soal (jika belum ada soal: `BELUM_ADA_SOAL`, tombol unggah tidak dirender). Teks layar, label tombol, tata letak kartu, dialog konfirmasi batal/tinggalkan halaman, dan pesan kemajuan ada di `docs/UI.md` bagian 5 (Seksi "Jawaban Peserta Didik").
1. Pengajar memilih file jawaban hingga sisa slot jawaban batch sesuai jenis akun (Free 15, Pro 50 dikurangi jawaban yang sudah tersimpan di batch itu; duplikat tidak dihapus). Penambahan yang melebihi sisa slot ditolak langsung tanpa mengubah daftar. Sebelum dikirim, Pengajar dapat mengklik nama berkas di daftar file terpilih untuk membuka pratinjau file lokal di tab baru lewat peramban tanpa melibatkan server (nama asli file tetap tidak disimpan di server).
2. Di browser sebelum mengirim ke API, tiap file diperiksa ukurannya (`<= 10 MB`, `FILE_TERLALU_BESAR`) dan signature byte-nya (`%PDF-`, PNG, JPEG; `FORMAT_FILE_TIDAK_DIDUKUNG`), dan nama peserta didik wajib diisi maksimal 100 karakter (`NAMA_PESERTA_KOSONG`, `NAMA_PESERTA_TERLALU_PANJANG`). Selama ada baris bermasalah, pengiriman diblokir.
3. Saat dikirim, frontend mengirim daftar secara berurutan per 10 file ke `POST /api/batch/{id_batch}/file-jawaban`. Jika satu kiriman gagal di tengah, pengiriman berhenti: kiriman sebelumnya yang sudah berhasil tetap tersimpan dan keluar dari daftar, sedangkan kiriman yang gagal beserta sisanya tetap di daftar (dengan pemetaan `file_bermasalah` ke baris daftar atau pesan galat umum).
4. Di tiap kiriman, backend memvalidasi semua nama terisi dan semua file valid (bagian 4). Jika ada yang tidak valid pada kiriman itu, tolak seluruh kiriman itu tanpa menyimpan apa pun dan tampilkan alasannya; daftar file yang belum terkirim tetap tampil. Urutan pemeriksaan di backend: (1) status batch aktif dan ada minimal satu soal, (2) jumlah file (1 sampai 10) dan jumlah nama sama dengan jumlah file, (3) batas jawaban akun per batch (tolak seluruh unggahan jika `jumlah_tersimpan + len(files)` melebihi batas), (4) nama peserta didik (tidak kosong, maksimal 100 karakter), (5) format, ukuran, dan isi file (`baca_dan_validasi_file`), lalu (6) tulis berkas dan baris database. Langkah (5) memeriksa SEMUA file dalam permintaan, bukan berhenti di file bermasalah pertama, dan mengumpulkan semua yang gagal; `kode` dan `pesan` tingkat atas tetap milik file bermasalah pertama (urutan sesuai `files` pada permintaan), ditambah field `file_bermasalah` (daftar `{indeks, kode}`, `indeks` berbasis 0) berisi setiap file yang gagal pada langkah ini. Field ini hanya muncul untuk galat dari langkah (5); galat dari langkah (1) sampai (4) tidak membawa field ini.
5. Sistem menyimpan file dan nama, mengelompokkan, memulai pemrosesan (bagian 8), dan menampilkan status "Diproses".
Daftar file jawaban yang sudah diunggah (di seksi Jawaban Peserta Didik):
- Tiap baris: nama peserta didik dan lencana status (Diproses, Selesai, Gagal). Untuk Gagal, tampilkan `pesan_error` di bawah nama.
- Selama ada file Diproses, daftar diperbarui tiap 5 detik. Kegagalan polling sementara diabaikan secara diam-diam sampai 3 kegagalan beruntun (hitungan direset ke 0 saat berhasil); baru pada kegagalan ke-3 beruntun polling berhenti dan menampilkan galat (teks di `docs/UI.md` bagian 5).
- Tombol "Coba Lagi" untuk file Gagal (F-RETRY, bagian 9), kolom Aksi, hanya batch Aktif.
Kode galat (pesan kanonik di bagian 10) dan aturan tambahan:
- Melebihi batas jawaban per batch (FR18): `BATAS_JAWABAN_TERLAMPAUI` (untuk akun Free disertai tautan ke `/langganan` pada frasa "upgrade ke Pro").
- Nama kosong: `NAMA_PESERTA_KOSONG`; lebih dari 10 file: `MAKS_FILE_TERLAMPAUI`; tidak ada file dipilih: `TIDAK_ADA_FILE`; belum ada soal: `BELUM_ADA_SOAL`.
- Gagal simpan: `GAGAL_SIMPAN_JAWABAN`, tidak ada file tersimpan (hapus berkas yang sempat tertulis lewat lapisan penyimpanan, bagian 11; kegagalan DB maupun kegagalan lapisan penyimpanan sama-sama dipetakan ke `GAGAL_SIMPAN_JAWABAN`). Pengajar dapat mengunggah ulang. Batasan yang diketahui: pembersihan berkas dijalankan dengan `asyncio.shield` agar tidak ikut terhenti bila permintaan dibatalkan; bila pembatalan terjadi LAGI tepat bersamaan dengan thread penulisan atau pembersihan yang sedang menyelesaikan operasinya, berkas bisa tertinggal sesaat sebelum pembersihan itu benar-benar tuntas di background (bukan kebocoran permanen, hanya penyelesaian asinkron yang tidak disinkronkan ulang pada pembatalan kedua).
- Pesan sukses simpan kunci (F-KUNCI) disembunyikan dan peringatan sebelum unggahan pertama hilang begitu batch sudah punya file jawaban (`docs/UI.md` bagian 5).
- Konfirmasi meninggalkan halaman hanya aktif selama ada file terpilih yang belum diunggah (teks dialog di `docs/UI.md` bagian 5); tanpa file terpilih, TIDAK ada dialog karena pemrosesan berjalan di server.

### F-DASHBOARD (FR12, FR13, FR14, UC-07, UC-26)
Endpoint `GET /api/batch/{id_batch}/hasil` (login Pengajar, isolasi batch sama seperti F-KUNCI): daftar `{id_file, nama_peserta_didik, no_soal, teks_ocr, skor_sistem, kategori}` hanya untuk `File_Jawaban` berstatus `selesai`, digabung dengan `Hasil_Koreksi` dan `Soal`, urut `diunggah_pada` naik lalu `no_soal` naik.
Tab tabel Dashboard Hasil Koreksi (`docs/UI.md` bagian 5, Tab Dashboard Hasil Koreksi):
1. Menampilkan pilihan soal ("Soal 1", "Soal 2", dst; soal pertama terpilih awal) dan tabel satu baris per peserta didik yang file-nya berstatus Selesai: Peserta Didik, Teks OCR, Skor Kemiripan (0 sampai 100), Kategori Kualitatif (teks, bukan hanya warna), dan Nilai Akhir.
2. Tidak ada kolom alasan, tidak ada pratinjau gambar asli, tidak ada nilai huruf. Keadaan kosong dan gagal memuat mengikuti `docs/UI.md` bagian 5.
- Urutkan Hasil Koreksi (FR14, UC-26, hanya frontend — tidak mengubah data server maupun Ekspor Rekap Nilai): aturan pengurutan memakai pembanding nama natural tidak peka huruf besar-kecil menurut bahasa Indonesia (`Intl.Collator("id", { numeric: true, sensitivity: "base" })`), skor dan nilai akhir menurut angka, kategori menurut tingkat kemiripan (`sangat_mirip` > `cukup_mirip` > `kurang_mirip` > `tidak_mirip`), nilai kosong selalu terakhir pada arah mana pun, nilai seri diputus menurut nama A–Z, dan larik data asli tidak diubah. Pilihan urutan tetap saat berganti soal dan kembali ke "Default" saat berpindah tab atau meninggalkan halaman. Daftar 9 opsi, interaksi header kolom di desktop (`aria-sort`, header menempel), penonaktifan saat mode edit, fokus pasca-simpan, dan pengumuman pembaca layar mengikuti `docs/UI.md` bagian 5 ("Urutkan Hasil Koreksi").

### Rincian per fitur
Bagian ini memuat aturan dan pesan fitur supaya agent tahu batasnya. Status tiap fitur mengacu ke bagian 3. Untuk fitur yang masih berstatus "Belum dikerjakan", endpoint, nama kolom baru, dan kode error diputuskan di Plan mode saat fitur diminta.

**F-KUNCI-FILE (FR5, FR6, FR7, UC-04 alur alternatif, backend dan frontend lolos ujung ke ujung di localhost).** Di form "Tambah Kunci Jawaban" ada opsi "Upload File" (gambar atau PDF) berdampingan dengan kolom teks kunci (bukan mode terpisah). Di seksi "Kunci Jawaban" (tepat di bawah judul seksi dan di atas daftar kunci) tersedia tombol "Unduh Template Kunci Jawaban" (mengunduh berkas statis `/Template_Kunci_Jawaban.pdf` dari `frontend/public/`) beserta petunjuk singkat satu berkas untuk satu kunci jawaban soal tanpa pertanyaan; blok ini hanya tampil selama kunci jawaban masih bisa ditambah (batch Aktif, belum ada jawaban terunggah, dan batas jumlah kunci belum tercapai). File dikirim ke OCR (satu panggilan Gemini, lewat `services/gemini.py`, dengan indikator loading), hasilnya mengisi kolom teks yang sama dan dapat diedit sebelum "Simpan Kunci Jawaban" (yang sudah ada, F-KUNCI, tetap satu-satunya aksi yang menyimpan).

Backend: `POST /api/batch/{id_batch}/soal/ocr-kunci` (login Pengajar, isolasi batch sama seperti F-KUNCI), multipart dengan **satu** field `file` (bukan daftar — desain endpoint sendiri yang membatasi satu file per panggilan, tanpa kode error terpisah untuk itu). Sukses → `{teks}`, status 200. **Stateless**: file tidak pernah ditulis ke `UPLOAD_DIR` atau database, hanya diproses lalu dibuang; tidak menyentuh tabel `Soal`. Pemeriksaan SEBELUM memanggil Gemini (hemat kuota untuk file yang pasti ditolak), memakai fungsi bersama `pastikan_bisa_tambah_soal` yang juga dipakai F-KUNCI (bukan disalin): batch Aktif (`BATCH_SUDAH_SELESAI`), belum ada lembar jawaban (`SOAL_SETELAH_JAWABAN`), belum mencapai batas soal (`BATAS_SOAL_TERLAMPAUI`). Setelah pemeriksaan tersebut selesai, transaksi baca database segera diakhiri agar koneksi pool dilepaskan sebelum validasi berkas dan pemanggilan Gemini. Lalu validasi file memakai ulang `baca_dan_validasi_file` dari F-UNGGAH (`TIDAK_ADA_FILE` bila kosong, `FORMAT_FILE_TIDAK_DIDUKUNG`, `FILE_TERLALU_BESAR`, `PDF_TERLALU_BANYAK_HALAMAN`, `PDF_TIDAK_DAPAT_DIBACA`). Hasil OCR kosong, hanya spasi, atau mengandung penanda khusus `[[TIDAK_ADA_TEKS]]` (prompt di `gemini.py` meminta model membalas PERSIS dengan penanda ini, tanpa kalimat penjelas, bila berkas tidak berisi teks yang dapat dibaca — menghindari kalimat bebas lolos masuk ke kolom kunci) diperlakukan sebagai gagal dengan `OCR_KUNCI_GAGAL` (500, bagian 10; menutupi kuota harian habis, gagal sementara setelah retry, gagal permanen, hasil kosong, dan penanda tidak ada teks). Pemeriksaan memakai "mengandung" bukan "sama dengan", agar tetap tertangkap bila model menambahkan spasi atau teks lain di sekitar penanda. Batas yang diketahui: penanda ini bergantung pada kepatuhan model terhadap instruksi prompt (bukan dijamin struktur keluaran), jadi tinjauan Pengajar di kolom teks sebelum "Simpan Kunci Jawaban" tetap jaring pengaman terakhir bila model lolos membalas kalimat bebas lain.

Aturan waktu (NFR1, pengecualian dari kebijakan retry OCR jawaban/judge di bagian 8): OCR sinkron dengan indikator loading, total waktu maksimal 120 detik. Jalur ini memakai retry terpisah di `services/gemini.py`: maksimal **1** retry (jeda 10 detik, bukan 10/30/60 detik 3x), **tanpa** retry bila kuota harian habis (sama seperti jalur lain), dan timeout per panggilan diturunkan ke 50 detik (bukan 120 detik milik client bersama OCR jawaban/judge, yang tidak disentuh). Anggaran waktu: 50 + 10 + 50 = 110 detik, menyisakan margin 10 detik. Seluruh panggilan (termasuk antrean semaphore maks 2 paralel yang dipakai bersama OCR jawaban/judge) dibungkus batas waktu total terpisah 115 detik; jika terlampaui (misalnya semaphore penuh terus-menerus), permintaan tetap berakhir dengan `OCR_KUNCI_GAGAL` dalam 120 detik, bukan menggantung. Anggaran RPD harian tetap dipakai bersama OCR jawaban/judge (model sama), dihitung lewat fungsi yang sama.

Panggilan OCR kunci memakai anggaran RPD harian yang sama dengan pemrosesan jawaban (setiap panggilan "berharga" 1); tidak ada batas pemakaian per Pengajar.

Frontend (`HalamanBatch.jsx`): gagal baca menampilkan `OCR_KUNCI_GAGAL` (bagian 10) di slot galat yang sama dengan `KUNCI_KOSONG` tanpa mengubah isi kolom. Jika kolom sudah berisi teks, dialog konfirmasi penggantian muncul **sebelum** OCR dipanggil agar menekan Batal tidak memboroskan kuota Gemini. File kunci disimpan di state terpisah dari file jawaban sehingga tidak memicu peringatan tinggalkan halaman milik F-UNGGAH. Detail tombol, tautan "Unduh Template Kunci Jawaban", penguncian `aria-disabled`/`readOnly`, pengosongan `<input type="file">`, dan teks dialog mengikuti `docs/UI.md` bagian 5 (Seksi "Kunci Jawaban").

**F-RETRY (FR11 bagian retry, UC-06).** Backend dan frontend lolos ujung ke ujung di localhost. Tombol "Coba Lagi" pada file berstatus Gagal mengirim ulang file itu sendiri (bukan grup aslinya) ke OCR, selalu mulai dari OCR lagi (tidak ada jalur "hanya judge" meski OCR sebelumnya sudah berhasil), dan mengubah status file itu menjadi Diproses. Tidak ada batas jumlah Coba Lagi. `File_Jawaban.jumlah_retry` bertambah satu setiap Coba Lagi manual diterima; retry otomatis (bagian 8) tidak dihitung. Tidak tersedia untuk batch Selesai.
Backend: `POST /api/batch/{id_batch}/file-jawaban/{id_file}/coba-lagi` (login Pengajar, isolasi batch sama seperti F-KUNCI) → `FileJawabanResponse` dengan `status_proses = "diproses"`, status 200. Hanya file berstatus `gagal` yang bisa dicoba ulang: peralihan `gagal` → `diproses` beserta `jumlah_retry + 1` dan pengosongan `pesan_error` dilakukan lewat satu UPDATE bersyarat (`WHERE status_proses = 'gagal'`) agar dua klik berturut-turut tidak memicu dua pemrosesan — klik kedua tidak mengubah baris apa pun dan mendapat galat yang sama seperti file bukan Gagal. Pemrosesan berjalan di latar belakang seperti unggahan (endpoint langsung merespons, lalu memanggil ulang fungsi pemrosesan yang sama persis dengan unggahan — tidak ada jalur Gemini baru); hasil koreksi memakai upsert yang sudah ada (kunci `id_file` + `id_soal`) sehingga `skor_revisi` dan `skor_hitung_ulang` tidak pernah tersentuh oleh Coba Lagi. File berstatus `diproses` atau `selesai`: 400 `FILE_BUKAN_GAGAL`. Batch Selesai: 400 `BATCH_SUDAH_SELESAI`. File tidak ada atau bukan milik batch itu: 404 `FILE_JAWABAN_TIDAK_DITEMUKAN`. Kegagalan tak terduga saat commit: 500 `GAGAL_COBA_LAGI`. Sama seperti unggahan (F-UNGGAH): jika server mati di antara commit status `diproses` dan mulainya tugas latar pemrosesan, file tertinggal berstatus `diproses` selamanya (server restart menandainya `gagal` lewat aturan bagian 8) — sifat ini tidak diselesaikan khusus oleh F-RETRY.
Frontend: tombol "Coba Lagi" hanya untuk file Gagal di batch Aktif (`docs/UI.md` bagian 5, Seksi "Jawaban Peserta Didik"). Setelah diklik, polling 5 detik (bagian 8, F-UNGGAH) mengambil alih; khusus galat `FILE_BUKAN_GAGAL` (baris sudah berubah di server, misalnya dari tab lain), daftar file jawaban dimuat ulang agar sinkron. Aturan "Selesaikan Batch ditolak bila ada file Diproses" (F-SELESAI) tetap berlaku untuk file yang sedang dicoba ulang.

**F-EDIT-OCR (FR15, UC-08).** Di tabel Dashboard Hasil Koreksi, teks OCR pada baris batch Aktif dapat diedit dan disimpan untuk dihitung ulang lewat judge (tampilan tombol, area teks, penguncian satu baris aktif, dan dropdown Soal nonaktif mengikuti `docs/UI.md` bagian 5). Teks kosong ditolak `TEKS_OCR_KOSONG` dan batas 10.000 karakter ditolak `TEKS_OCR_TERLALU_PANJANG` (bagian 10). Jika teks tidak berubah DAN `skor_hitung_ulang` sudah false, hasil tersimpan dipakai ulang (NFR14) dan judge TIDAK dipanggil; jika teks tidak berubah TAPI `skor_hitung_ulang` masih true (percobaan hitung ulang sebelumnya gagal), judge dipanggil lagi. Jika judge gagal: teks baru tetap tersimpan, skor lama tetap tampil, dan `skor_hitung_ulang` = true sampai berhasil (pesan status di `docs/UI.md` bagian 5). Tidak tersedia untuk batch Selesai. Backend: `PATCH /api/batch/{id_batch}/hasil/{id_koreksi}` (login Pengajar, isolasi batch sama seperti F-KUNCI), body `{teks_ocr}`, mengembalikan `{id_koreksi, teks_ocr, skor_sistem, kategori, skor_hitung_ulang}` dengan status 200 baik saat hitung ulang berhasil maupun gagal. `id_koreksi` yang tidak ada, bukan milik batch itu, atau file induknya belum berstatus Selesai: 404 `HASIL_KOREKSI_TIDAK_DITEMUKAN`. `skor_revisi` TIDAK disentuh oleh endpoint ini. `GET /api/batch/{id_batch}/hasil` (F-DASHBOARD) juga diperluas dengan `id_koreksi` dan `skor_hitung_ulang`.

**F-NILAI (FR16, UC-09).** Aksi "Ubah Nilai Akhir" pada baris tabel Dashboard Hasil Koreksi (batch Aktif) membuka form dengan nilai awal sama dengan Nilai Akhir tersimpan, atau skor kemiripan bila belum pernah diisi (tampilan kolom, tanda kosong, dan penguncian saling-eksklusif dengan Edit teks OCR mengikuti `docs/UI.md` bagian 5). Validasi: angka bulat 0 sampai 100 (`400 NILAI_AKHIR_TIDAK_VALID`), gagal simpan `500 GAGAL_SIMPAN_NILAI_AKHIR` (bagian 10). Disimpan di kolom terpisah dari `skor_sistem` (yang tetap apa adanya). Tidak tersedia untuk batch Selesai, dan tidak ada aksi untuk mengosongkan kembali Nilai Akhir yang sudah diisi. Backend: `PATCH /api/batch/{id_batch}/hasil/{id_koreksi}/nilai-akhir` (login Pengajar, isolasi batch sama seperti F-KUNCI), body `{skor_revisi}` (harus bilangan bulat 0-100, bukan desimal/boolean/string/null), mengembalikan `{id_koreksi, skor_revisi}` dengan status 200. `id_koreksi` yang tidak ada, bukan milik batch itu, atau file induknya belum berstatus Selesai: 404 `HASIL_KOREKSI_TIDAK_DITEMUKAN`. Batch Selesai: 400 `BATCH_SUDAH_SELESAI`. Endpoint ini TIDAK menyentuh `skor_sistem`, `kategori`, `teks_ocr`, atau `skor_hitung_ulang`; sebaliknya `PATCH /api/batch/{id_batch}/hasil/{id_koreksi}` (F-EDIT-OCR) TIDAK menyentuh `skor_revisi`. Kolom `Hasil_Koreksi.skor_revisi` memakai CHECK constraint rentang 0-100 di database, sama seperti `skor_sistem`. `GET /api/batch/{id_batch}/hasil` (F-DASHBOARD) diperluas dengan `skor_revisi`.

**F-SELESAI (FR22, UC-14).** Selesai (backend dan frontend). Endpoint `POST /api/batch/{id_batch}/selesaikan` (login Pengajar, isolasi batch sama seperti F-KUNCI) → `BatchResponse` dengan `status` = `selesai`. Ditolak dengan `MASIH_ADA_FILE_DIPROSES` (400) bila masih ada file berstatus Diproses, `BATCH_SUDAH_SELESAI` (400) bila batch sudah Selesai, dan `GAGAL_SELESAIKAN_BATCH` (500) bila gagal menyimpan (pesan di bagian 10). Tombol "Selesaikan Batch" tersedia di kepala Halaman Batch dan menu aksi Beranda (hanya batch Aktif). Di Halaman Batch, bila masih ada file terpilih yang belum diunggah, aksi ditolak sebelum dialog konfirmasi dibuka. Sukses mengubah batch menjadi baca-saja kecuali nama batch (`POST /api/batch/{id_batch}/soal` dan `POST /api/batch/{id_batch}/file-jawaban` ditolak `400 BATCH_SUDAH_SELESAI`, bagian 4). Dialog konfirmasi, catatan batch Selesai, dan pesan layar mengikuti `docs/UI.md` bagian 4 dan bagian 5 ("Batch Selesai" dan "Perilaku tombol aksi di kepala").

**F-HAPUS (FR3, UC-03).** Selesai (backend dan frontend). Endpoint `DELETE /api/batch/{id_batch}` (login Pengajar, isolasi batch sama seperti F-KUNCI) → 204. Menghapus baris `Batch` beserta turunannya lewat cascade (Soal, File_Jawaban, Hasil_Koreksi), lalu menghapus seluruh berkas fisik batch itu lewat lapisan penyimpanan (bagian 11, `hapus_prefix`) secara best-effort: kegagalan hapus berkas hanya dicatat di log, tidak membatalkan atau mengembalikan error (baris database sudah pasti terhapus, tidak ada jalan mundur). Berlaku untuk batch Aktif dan Selesai, dan boleh dilakukan meskipun masih ada file berstatus Diproses (berbeda dari F-SELESAI) — tugas latar yang sedang memproses batch itu tidak melempar error dan tidak menulis hasil untuk batch yang sudah hilang (dibuktikan lewat test race di `test_pemrosesan.py`). Gagal hapus baris database: `GAGAL_HAPUS_BATCH` (500, bagian 10). Tombol "Hapus Batch" dan dialog konfirmasinya mengikuti `docs/UI.md` bagian 4 dan bagian 5 ("Perilaku tombol aksi di kepala").

**F-LANGGANAN (FR2, FR19, FR20, FR27, UC-01, UC-10, UC-11, UC-19).** Selesai (backend dan frontend). FR2: label "PRO" atau "FREE" di sebelah profil di bilah atas (teks galat muat di `docs/UI.md` bagian 4). Backend: `POST /api/langganan/transaksi` (login Pengajar; body `paket` = `pro_1_bulan` atau `pro_3_bulan`; membuat transaksi Snap Midtrans Sandbox lewat `backend/app/services/midtrans.py`, lalu mencatatnya `menunggu` di `Transaksi_Pembayaran`; mengembalikan `redirect_url` checkout) dan `GET /api/langganan/transaksi` (login Pengajar; daftar transaksi miliknya sendiri, terbaru lebih dulu). Transaksi dicatat berstatus `menunggu`. Webhook publik `POST /api/midtrans/notifikasi` memperbarui status (`berhasil`, `gagal`, `kedaluwarsa`; penolakan, pembatalan, dan `failure` dicatat sebagai `gagal`; `capture` dengan `fraud_status` `challenge` tetap `menunggu`); signature (SHA512 dari `order_id`+`status_code`+`gross_amount`+Signature Secret Key, dibandingkan ke `signature_key`; sebelum 28 Oktober 2026 memakai Server Key, Midtrans memisahkan kedua key ini sejak tanggal itu — lihat docs.midtrans.com/docs/access-keys) divalidasi, notifikasi palsu ditolak dengan 401 tanpa mengubah apa pun (NFR8); body tidak valid atau field wajib hilang ditolak 400 tanpa menyentuh DB; `order_id` tidak dikenal ditolak 404; notifikasi dengan `gross_amount` tidak cocok dengan nominal transaksi diabaikan (200, status tetap seperti sebelumnya, untuk ditinjau manual); hanya `berhasil` dan `kedaluwarsa` yang status akhir -- notifikasi apa pun sesudahnya di-no-op, dicegah oleh status `berhasil`/`kedaluwarsa` itu sendiri (setiap notifikasi berikutnya langsung dihentikan sebelum mengubah apa pun, sehingga Pro tidak bisa diperpanjang dua kali oleh notifikasi `settlement` duplikat); `gagal` bukan status akhir karena Snap mengizinkan pembayar mencoba kartu lain pada `order_id` yang sama setelah kartu pertama ditolak -- notifikasi sukses berikutnya (signature valid, `gross_amount` cocok, `capture`/`settlement` dengan `fraud_status` bukan `challenge`) memindahkan status `gagal` ke `berhasil` dan mengaktifkan Pro, sama seperti dari `menunggu`; notifikasi lain pada transaksi `gagal` (ditolak/dibatalkan lagi, `pending`, dll.) tetap di-no-op. Setiap notifikasi dikunci dengan `SELECT ... FOR UPDATE` saat diproses, menjamin dua notifikasi paralel untuk `order_id` yang sama diproses berurutan (bukan yang mencegah perpanjangan ganda, yang dijaga oleh status final seperti dijelaskan di atas). Jika berhasil, status akun menjadi Pro dengan masa berlaku 1 bulan (30 hari tetap) atau 3 bulan (90 hari tetap) sejak pembayaran dikonfirmasi (dibulatkan ke 23:59:59 WIB pada hari jatuh tempo), tanpa perpanjangan otomatis. Akun Pro yang masa berlakunya belum habis boleh membeli paket lagi (perpanjangan manual): masa berlaku baru adalah masa berlaku saat ini ditambah durasi paket, bukan dihitung dari hari pembayaran (akun Pro aktif tapi `masa_berlaku_pro` NULL dihitung dari sekarang, sama seperti Free). Masa berlaku habis: akun kembali Free otomatis (bagian 4, U7). `GET /api/auth/saya` menyertakan `masa_berlaku_pro` (`null` bila akun efektif Free). Frontend (`/langganan`, hanya Pengajar, detail tampilan dan teks layar di `docs/UI.md` bagian 6): menampilkan status akun (`Asia/Jakarta`), pilihan paket, ringkasan paket yang mengarahkan ke `redirect_url` Midtrans, serta seksi "Status transaksi terakhir". Selama transaksi terakhir berstatus `menunggu`, halaman melakukan polling terbatas tiap 3 detik (maksimal 10 percobaan, atau berhenti setelah 3 kegagalan beruntun); saat status menjadi `berhasil`, profil dimuat ulang sehingga label di bilah atas dan kartu status akun langsung berubah menjadi PRO; jika polling berhenti sementara status masih `menunggu`, tampil pesan konfirmasi tertunda dan tombol "Periksa Status" (`docs/UI.md` bagian 6). Kode galat (bagian 10): `TRANSAKSI_GAGAL_DIBUAT` (panggilan Snap gagal — tanpa retry otomatis karena berisiko membuat dua transaksi Snap untuk satu `id_order`), `GAGAL_MENCATAT_TRANSAKSI` (Snap sukses tapi pencatatan lokal gagal). Semua panggilan Midtrans HARUS lewat satu modul layanan (`backend/app/services/midtrans.py`, pola sama seperti Gemini).

FR27/UC-19 (hubungi Admin terkait kendala pembayaran): `GET /api/langganan/transaksi` dan `GET /api/auth/saya` masing-masing menyertakan `id_order` (`TransaksiResponse`) dan `email` (`SayaResponse`) agar frontend dapat menyusun pesan WhatsApp tanpa permintaan tambahan. Kartu "Ada kendala pembayaran?" di `/langganan` disembunyikan bila `VITE_NOMOR_WA_ADMIN` kosong; saat terisi, tombol "Hubungi Admin via WhatsApp" membuka `https://wa.me/<nomor>?text=<pesan>` di tab baru (`rel="noopener noreferrer"`). Pesan berisi, baris per baris: "Nama: {nama}", "Email akun: {email}", dan bila ada transaksi terakhir: "Paket: {ringkasan paket}", "Nominal: {nominal}", "Status: {label status}", "Waktu transaksi: {tanggal dan jam WIB}", "Order ID: {id_order}"; baris yang datanya tidak ada dilewati, tidak pernah menulis "undefined". Di seksi "Status transaksi terakhir", hanya saat `VITE_NOMOR_WA_ADMIN` terisi, tampil petunjuk kontekstual memakai tautan WhatsApp yang sama untuk status `gagal`/`kedaluwarsa` dan `menunggu` setelah polling berhenti (teks di `docs/UI.md` bagian 6); status `berhasil` tidak ada petunjuk tambahan. Alur UC-19: Pengajar membuka Langganan, menekan "Hubungi Admin via WhatsApp", WhatsApp terbuka dengan pesan terisi, Pengajar mengirim; Admin memeriksa di Midtrans lalu memakai UC-16 bila pembayaran terbukti berhasil. Alternatif: nomor admin kosong berarti kartu dan tautan tidak tampil. Pascakondisi: tidak ada perubahan data (aksi ini hanya membuka tautan eksternal, tidak memanggil API). Pesan WhatsApp dibangun oleh fungsi murni di `frontend/src/lib/kontakAdmin.js` dengan tes `node --test`.

**F-EKSPOR (FR17, UC-12).** Tombol "Ekspor Rekap Nilai" di kepala Halaman Batch (tampil untuk batch Aktif maupun Selesai, serta untuk akun Pro maupun Free). Hanya akun Pro efektif (`jenis_akun_efektif`, bagian 4); akun Free (atau Pro yang `masa_berlaku_pro`-nya sudah lewat) ditolak `403 EKSPOR_KHUSUS_PRO` (disertai tautan ke `/langganan` pada kata "Upgrade"), batch tanpa `File_Jawaban` ditolak `400 BATCH_BELUM_ADA_JAWABAN`, dan gagal membuat file `500 GAGAL_EKSPOR` (semua pesan di bagian 10).
- Backend: `GET /api/batch/{id_batch}/ekspor` (login Pengajar, cek Pro terlebih dahulu lalu isolasi batch lewat `ambil_batch` → 404 `BATCH_TIDAK_DITEMUKAN`, batch Selesai tetap boleh diekspor). Menghasilkan berkas `.xlsx` di memori lewat `XlsxWriter` (dijalankan di `asyncio.to_thread` setelah seluruh data ORM disalin ke struktur polos dan transaksi baca diakhiri lewat `rollback`), respons `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` dengan header `Content-Disposition: attachment; filename="rekap-nilai-<nama batch>-<yyyy-mm-dd>.xlsx"` (karakter tak aman pada nama batch dibersihkan menjadi slug ASCII `[a-z0-9-]`, maks 80 karakter, fallback `"batch"`; tanggal memakai WIB `UTC+7`) dan `Cache-Control: no-store`.
- Isi workbook: satu sheet bernama `"Rekap Nilai"`. Header 2 baris: `No`, `Nama Peserta Didik`, `Status` (masing-masing digabung vertikal baris 1–2), lalu untuk setiap soal (urut `no_soal` naik) tiga kolom `Skor`, `Kategori` (teks: `Sangat Mirip` / `Cukup Mirip` / `Kurang Mirip` / `Tidak Mirip`), `Nilai Akhir` dengan header `"Soal N"` digabung horizontal di atas ketiganya, diakhiri kolom `Rata-rata` (digabung vertikal baris 1–2). Satu baris per `File_Jawaban` pada batch, urut `diunggah_pada` naik lalu `id_file` naik. `Nilai Akhir` diisi `skor_revisi` dan dibiarkan kosong bila `NULL` (tidak pernah diisi `skor_sistem`). `Rata-rata` per peserta didik adalah rata-rata dari soal yang memiliki nilai, memakai `Nilai Akhir` bila ada dan `skor_sistem` bila belum direvisi (dibulatkan 2 desimal, format `0.00`), kosong bila tidak ada satu soal pun bernilai; soal Selesai tanpa baris `Hasil_Koreksi` dibiarkan kosong tanpa memengaruhi rata-rata. Baris berstatus `Diproses` atau `Gagal` tetap muncul dengan seluruh sel nilai dan rata-rata kosong (mengabaikan baris `Hasil_Koreksi` parsial/sisa). Semua sel teks asal pengguna ditulis sebagai string OOXML murni (`strings_to_formulas: False`, `write_string`, format teks `@`, dan `quote_prefix: True` untuk awalan `=`, `+`, `-`, `@`, tab, CR termasuk setelah spasi awal) sehingga tidak pernah menjadi formula.
- Frontend: `eksporRekapNilai` di `api/batch.js` memanggil `permintaan(..., { respons: "blob" })` di `api/klien.js` (memakai header `Authorization`, single-flight refresh 401, dan membaca JSON galat sebelum membaca blob sehingga galat 403/400/500 tidak pernah menghasilkan file rusak). Nama file diambil dari `Content-Disposition` (diekspos lewat `Access-Control-Expose-Headers` di CORS) dengan fallback statis `rekap-nilai.xlsx`, lalu diunduh lewat `Blob` + `URL.createObjectURL` + tautan unduhan sementara.

**F-RINGKASAN (FR21, UC-13).** Di Beranda: jumlah total batch, jumlah peserta didik yang sudah dikoreksi, sisa slot jawaban batch aktif (semua jenis akun), dan khusus akun Free: sisa slot batch aktif. Gagal: "Gagal memuat ringkasan, coba muat ulang halaman". Endpoint `GET /api/ringkasan` (login Pengajar, semua query disaring `id_pengguna`) → `{total_batch, peserta_didik_dikoreksi, sisa_slot_batch_aktif, sisa_slot_jawaban}`. `total_batch`: semua batch milik Pengajar (Aktif dan Selesai). `peserta_didik_dikoreksi`: jumlah `File_Jawaban` berstatus Selesai di semua batch milik Pengajar (termasuk batch Selesai); Diproses dan Gagal tidak dihitung. `sisa_slot_batch_aktif`: `null` untuk akun Pro efektif (lihat `jenis_akun_efektif`, FR18) karena jumlah batch Aktif Pro tidak dibatasi; untuk Free, `max(0, maks_batch_aktif - jumlah batch Aktif milik Pengajar)`. `sisa_slot_jawaban` dihitung untuk Pro maupun Free dengan rumus yang sama, hanya `maks_jawaban_per_batch` yang berbeda sesuai jenis akun efektif: per batch Aktif milik Pengajar sebagai `max(0, maks_jawaban_per_batch - jumlah File_Jawaban semua status pada batch itu)`, lalu dijumlahkan atas semua batch Aktif tersebut (batch Aktif tanpa `File_Jawaban` ikut terhitung dengan sisa penuh); bila Pengajar tidak punya batch Aktif, nilainya `maks_jawaban_per_batch`. Akun yang punya lebih dari satu batch Aktif (akun Pro yang turun ke Free) menjumlahkan sisa dari semua batch Aktif tersebut, bukan hanya batch Aktif yang paling baru dibuat.

**F-ADMIN (FR23 sampai FR26, UC-15 sampai UC-18).** Setelah login, Admin masuk ke Dashboard Pantauan. Navigasi Admin: Dashboard Pantauan, Akun Pengajar, Keluar. Semua endpoint Admin memakai dependensi `admin_saat_ini` (menolak Pengajar dengan `403 AKSES_DITOLAK`).
- Akun Pengajar (FR23): endpoint `GET /api/admin/akun-pengajar` (query opsional: `cari`, `status_langganan` = `free`|`pro`, `status_akun` = `aktif`|`nonaktif`; tanpa pagination) → daftar `{id_pengguna, nama, email, status_langganan, masa_berlaku_pro, dinonaktifkan_pada, dibuat_pada, jumlah_batch}` urut `dibuat_pada` terbaru dulu (`id_pengguna` penentu kedua). Hanya `peran = 'pengajar'` (Admin tidak tampil). Status langganan pada tampilan dan filter memakai `jenis_akun_efektif` (akun Pro yang kedaluwarsa tampil dan tersaring sebagai `free` dengan `masa_berlaku_pro = null`). Pencarian `cari` (live dengan debounce di frontend) mencocokkan `nama` atau `email` secara case-insensitive dengan wildcard `%`/`_` di-escape. Tabel, filter, dan teks keadaan kosong/gagal mengikuti `docs/UI.md` bagian 8.
- Ubah langganan (FR24): endpoint `PATCH /api/admin/akun-pengajar/{id_pengguna}/langganan` (body `{status_langganan, masa_berlaku_pro}` → `AkunPengajarResponse`). Target wajib ber-peran Pengajar (ID tidak ada atau milik Admin → `404 AKUN_TIDAK_DITEMUKAN`). Mengubah ke `free` mengosongkan `masa_berlaku_pro`; mengubah ke `pro` wajib mengisi tanggal `YYYY-MM-DD` setelah hari ini menurut WIB (`UTC+7`) dan disimpan sebagai `23:59:59+07:00` (berlaku inklusif sampai `23:59 WIB` pada tanggal masa berlaku). Kode galat (bagian 10): `400 MASA_BERLAKU_TIDAK_VALID`, `500 GAGAL_UBAH_LANGGANAN`; pesan sukses dan galat jaringan di `docs/UI.md` bagian 8.
- Nonaktifkan atau aktifkan (FR25): endpoint `POST /api/admin/akun-pengajar/{id_pengguna}/nonaktifkan` dan `POST /api/admin/akun-pengajar/{id_pengguna}/aktifkan` → `AkunPengajarResponse` (idempoten; target bukan Pengajar atau tidak ada → `404 AKUN_TIDAK_DITEMUKAN`). Tombol menyesuaikan status akun; dialog konfirmasi menyebut nama akun dan tindakan. Menonaktifkan mengisi `dinonaktifkan_pada` dan mencabut seluruh sesi akun dalam satu transaksi; data tetap tersimpan; tidak ada penghapusan akun. Kode galat (bagian 10): `500 GAGAL_UBAH_STATUS_AKUN`; pesan sukses di `docs/UI.md` bagian 8.
- Dashboard Pantauan (FR26): endpoint `GET /api/admin/ringkasan` (login Admin) → `{jumlah_akun_pengajar, jumlah_akun_free, jumlah_akun_pro, jumlah_batch, jumlah_file_diproses, jumlah_file_selesai, jumlah_file_gagal, kuota: {terpakai, batas, nama_model}}`. Hitungan akun hanya `peran = 'pengajar'` (Admin dikecualikan; akun nonaktif tetap dihitung), dengan Pro efektif memakai syarat yang sama seperti `jenis_akun_efektif` (Pro tanpa `masa_berlaku_pro` atau yang masa berlakunya belum lewat; Pro kedaluwarsa masuk Free) dan Free = total Pengajar − Pro. Hitungan batch dan file berlaku untuk seluruh waktu, memakai `COUNT` agregat tanpa data pribadi; file dikelompokkan per status Diproses, Selesai, dan Gagal. Kuota `terpakai` adalah `SUM(Pemakaian_Gemini.jumlah_panggilan)` untuk `tanggal` hari ini menurut `America/Los_Angeles` dan `model` Gemini yang aktif (0 bila belum ada baris), sedangkan `batas` berasal dari `GEMINI_RPD_LIMIT`. Tanggal Pasifik memakai satu sumber `tanggal_hari_ini_pasifik()` di `services/gemini.py`, yang juga dipakai `_Anggaran.klaim`. Frontend menampilkan angka agregat (termasuk 0 bila kosong), pemakaian kuota dengan persentase, sisa panggilan, status ambang, catatan reset harian, dan nama model dari server; keadaan memuat, gagal awal, memuat ulang, dan gagal muat ulang mengikuti `docs/UI.md` bagian 7. Gagal: "Gagal memuat dashboard pantauan, coba muat ulang halaman."

**F-PEMASARAN.** Halaman publik di alamat utama (`/`) untuk pengunjung yang belum login: penjelasan fitur, cara kerja, perbedaan akun Free dan Pro, serta tautan ke Daftar dan Masuk, dengan bilah atas varian Publik yang menempel di atas (`sticky`) beserta tiga tautan jangkar ("Cara kerja", "Fitur utama", "Free dan Pro") mulai lebar 1024 px. Isi dan rancangan visual mengikuti `docs/UI.md` bagian 1. Perilaku alamat `/` dan sesi: pengunjung tanpa sesi melihat Halaman Pemasaran; pengguna dengan sesi Pengajar tetap melihat Beranda di `/` seperti sebelumnya, sedangkan Admin diarahkan ke Dashboard Pantauan. Setelah menekan Keluar dari halaman terproteksi mana pun, pengguna diarahkan ke `/` (Halaman Pemasaran) tanpa pesan sesi berakhir. Jika sesi berakhir saat pengguna sedang berada di halaman terproteksi (termasuk Beranda di `/`), pengguna tetap diarahkan ke `/masuk` dengan pesan `SESI_BERAKHIR` (bagian 10).

**F-RESET (FR1, reset password, diputuskan 31 Okt 2026).** Halaman `/lupa-password` dan `/atur-ulang-password`, publik (tanpa login). Hanya untuk akun Pengajar yang aktif (`dinonaktifkan_pada` ditegakkan sejak FR25: akun nonaktif tidak mendapat token/email pada lupa password dan ditolak `TOKEN_RESET_TIDAK_VALID` pada atur-ulang password).
1. Di halaman Masuk ada tautan "Lupa password?" ke halaman Lupa Password.
2. Pengajar mengisi email lalu menekan "Kirim Tautan" (`POST /api/auth/lupa-password`, lihat bagian 6). Frontend memvalidasi format email lebih dulu sebelum mengirim (`docs/UI.md` bagian 9). Di backend, email di-trim dan di-lowercase, format tidak valid ditolak dengan `VALIDASI_GAGAL` (422) — sama seperti registrasi (bagian 6), bukan pesan khusus.
3. Apa pun hasilnya (email terdaftar atau tidak, akun aktif atau tidak, atau sedang dalam jeda 60 detik), API (`POST /api/auth/lupa-password`) selalu membalas 200 dengan `{pesan}` yang sama; teks default field `pesan` tetap "Tautan Atur Ulang Password Telah Dikirim" (backend tidak berubah). Di tampilan, frontend TIDAK memakai field `pesan` dari API melainkan menampilkan pesan konfirmasi miliknya (`docs/UI.md` bagian 9). Jawaban TIDAK BOLEH membedakan, agar daftar email terdaftar tidak bisa ditebak (selaras dengan pesan login generik).
4. Jika email terdaftar dan akun aktif, sistem membuat token acak (`secrets.token_urlsafe`), menyimpan HASH SHA-256-nya di `Pengguna.reset_token_hash` dan waktunya di `reset_dibuat_pada` (token asli tidak disimpan), lalu mengirim email berisi tautan ke `/atur-ulang-password?token=...`. Aturan token: berlaku 30 menit sejak `reset_dibuat_pada`; hanya dapat dipakai sekali (kedua kolom dikosongkan setelah password berhasil diganti); permintaan tautan baru MENIMPA kedua kolom sehingga tautan sebelumnya otomatis tidak sah. Jeda permintaan: jika `reset_dibuat_pada` kurang dari 60 detik yang lalu, tautan baru TIDAK dibuat dan email TIDAK dikirim, tetapi jawaban ke pengguna tetap sama seperti langkah 3. Tanpa tabel baru. Kegagalan mengirim email dicatat di log (tanpa isi token, tautan reset, maupun alamat email — hanya jenis galat dan kode SMTP) dan dijawab sama seperti langkah 3. Pengiriman dijadwalkan lewat `BackgroundTasks` agar waktu respons sama baik email dikirim maupun tidak.
5. Pengajar membuka tautan dan mengisi password baru dan konfirmasinya (aturan password sama seperti registrasi: minimal 8 karakter, maksimal 72 byte) lalu menekan "Simpan Password" (`POST /api/auth/atur-ulang-password`, body `{token, password_baru}` — konfirmasi dicek di frontend saja, backend tidak menerimanya, lihat bagian 6).
6. Sukses: password diganti, SEMUA sesi akun dicabut, Pengajar diarahkan ke Masuk dengan pesan sukses frontend (`docs/UI.md` bagian 3 dan 10; backend membalas 204 tanpa isi).
- Begitu halaman Atur Ulang Password dibuka (sebelum langkah 5), frontend memeriksa token satu kali lewat `POST /api/auth/periksa-token-reset` (body `{token}`, lihat bagian 6) yang memakai aturan validasi sama seperti langkah 5 (hash token, belum kedaluwarsa 30 menit, akun tidak nonaktif) TANPA mengonsumsi token. Selama memeriksa, tampilkan keadaan memeriksa (`docs/UI.md` bagian 10). Hasil tidak sah (`TOKEN_RESET_TIDAK_VALID`) menampilkan tampilan token tidak sah langsung, tanpa form. Jika pemeriksaan gagal karena jaringan atau server (bukan `TOKEN_RESET_TIDAK_VALID`), frontend tetap menampilkan form seperti semula; langkah 5 (Simpan Password) tetap memeriksa ulang token secara independen.
- Validasi klien per kolom, semua diperiksa sekaligus saat submit dan fokus pindah ke kolom bermasalah pertama (Password baru lalu Konfirmasi password): password baru kosong/konfirmasi kosong/tidak sama memakai teks di `docs/UI.md` bagian 10; password di luar 8–72 byte UTF-8 memakai `PASSWORD_TERLALU_PENDEK`/`PASSWORD_TERLALU_PANJANG` (bagian 10). Galat kolom hilang saat kolomnya diketik (mengetik di password baru juga membersihkan galat konfirmasi). Banner di atas form hanya untuk galat umum.
- Password terlalu pendek atau panjang: `PASSWORD_TERLALU_PENDEK`/`PASSWORD_TERLALU_PANJANG` (bagian 10), tampil di bawah kolom password baru baik dari pemeriksaan klien maupun balasan server. Password tidak valid TIDAK membakar/mengonsumsi token.
- Token kedaluwarsa, sudah dipakai, atau tidak sah (tanpa dibedakan): `TOKEN_RESET_TIDAK_VALID` (400, bagian 10), dengan tautan untuk meminta tautan baru.
- Gagal menyimpan di Atur Ulang Password dan gagal mengirim permintaan di Lupa Password: teks galat frontend di `docs/UI.md` bagian 9 dan 10.
- Semua pengiriman email HARUS lewat satu modul layanan `backend/app/services/email.py` (pola sama seperti Gemini dan Midtrans), memakai `smtplib` (stdlib, tanpa dependency baru) dengan STARTTLS, SMTP Gmail dengan App Password dari environment variable (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, bagian 11). Tidak ada file lain yang mengirim email. Jika `SMTP_USER` atau `SMTP_PASSWORD` kosong, email TIDAK dikirim (dicatat di log, diperlakukan seperti kegagalan kirim).
- Batas ini khusus permintaan tautan reset (jeda 60 detik per akun). Rate limit login tetap tidak diterapkan (bagian 6).
- Konkurensi: permintaan tautan mengunci baris `Pengguna` (`SELECT ... FOR UPDATE`, pola FR18) sebelum menulis token baru; atur ulang password mencari baris lewat hash token lalu menguncinya juga, sehingga dari dua permintaan paralel dengan token yang sama, tepat satu yang berhasil.

**F-PROFIL (FR29, FR30, UC-20, UC-21, UC-22, backend dan frontend lolos ujung ke ujung di localhost).** Halaman `/profil`, khusus Pengajar (Admin tidak dapat membukanya). Endpoint (prefix `/api/auth`, login Pengajar via `pengajar_saat_ini`): `GET /saya` (sudah ada, bagian 6, kini menyertakan `dibuat_pada`), `PATCH /profil` (`{nama}` → `SayaResponse`), `POST /ganti-password` (`{password_lama, password_baru, konfirmasi_password_baru}` → 204). Tautan ke Profil di bilah atas Pengajar adalah lingkaran inisial dan nama sebagai TAUTAN LANGSUNG ke `/profil` (bukan menu/dropdown); lingkaran inisial dibangun oleh fungsi bersama `inisialDariNama` (`frontend/src/lib/inisial.js`), dipakai juga di judul halaman Profil.

UC-20 (lihat halaman Profil): Pengajar membuka Profil dengan mengklik lingkaran inisial atau nama di bilah atas, yang merupakan tautan langsung ke `/profil` (bukan menu). Halaman menampilkan informasi akun (nama, email hanya baca, tanggal bergabung dari `dibuat_pada`), paket (label Free/Pro dari `status_langganan` efektif, "Aktif sampai {tanggal}" untuk Pro, tautan ke `/langganan`; riwayat pembayaran tetap di halaman Langganan, tidak diduplikasi di sini), dan form ganti kata sandi. Tanpa kartu pemakaian, hapus akun, atau ubah email. Alternatif: gagal memuat profil — "Gagal memuat profil, coba muat ulang halaman".

UC-21 (ubah nama): baris Nama di kartu "Informasi akun" berganti di tempat menjadi form saat ikon pensil diklik (bukan kartu terpisah): label Nama, satu kolom isian terisi nama saat ini, tombol Simpan dan Batal; Batal atau sukses mengembalikan baris itu ke tampilan teks dan ikon pensil. Fokus pindah ke kolom isian saat form dibuka, dan kembali ke ikon pensil saat ditutup (Batal maupun sukses). Validasi sama persis dengan registrasi (`UbahProfilRequest.nama`, aturan sama seperti `DaftarRequest.nama`, bagian 6): tidak kosong setelah trim, maksimal 100 karakter; galat tampil di bawah kolom isian yang sama. Sukses: `PATCH /api/auth/profil` menyimpan dan mengembalikan `SayaResponse` terbaru; nama di bilah atas dan judul halaman Profil berubah tanpa muat ulang halaman. Alternatif: nama kosong atau melebihi batas — `VALIDASI_GAGAL` (422), sama seperti registrasi. Form ganti kata sandi (UC-22) tetap kartu tersendiri, tidak terpengaruh perubahan ini.

UC-22 (ganti kata sandi): form terpisah (kata sandi saat ini, kata sandi baru, ulangi kata sandi baru), tombol simpan sendiri. `konfirmasi_password_baru` harus sama dengan `password_baru` (divalidasi di schema, `VALIDASI_GAGAL` bila tidak cocok, backend tidak menerima pasangan yang tidak sama — beda dari F-RESET yang konfirmasinya hanya diperiksa di frontend). Kata sandi saat ini diverifikasi di backend dalam permintaan yang sama (tanpa endpoint cek terpisah, field tidak digembok menunggu verifikasi). Kata sandi baru memakai aturan sama seperti registrasi dan reset (minimal 8 karakter, maksimal 72 byte) dan TIDAK BOLEH sama dengan kata sandi lama. Sukses: kata sandi diganti, SEMUA sesi akun ini KECUALI sesi yang sedang dipakai untuk permintaan itu dicabut (beda dari F-RESET yang mencabut semua sesi termasuk sesi sendiri). Alternatif (pesan kanonik di bagian 10):
- Kata sandi saat ini salah: `PASSWORD_LAMA_SALAH` (400) — pesan umum, tanpa petunjuk lain, dan menambah hitungan percobaan gagal.
- Kata sandi baru di luar 8–72 byte: `PASSWORD_TERLALU_PENDEK`/`PASSWORD_TERLALU_PANJANG` (400), sama seperti registrasi.
- Kata sandi baru sama dengan kata sandi lama: `PASSWORD_BARU_SAMA` (400).
- 5 kali salah berurutan: `GANTI_PASSWORD_TERKUNCI` (429), berlaku 15 menit sejak percobaan ke-5, direset begitu kata sandi lama benar, kunci kedaluwarsa, atau reset password lewat email (F-RESET) berhasil (lihat bagian 5, aturan data `Pengguna`).
- Akun nonaktif atau sesi tidak valid/kedaluwarsa: `SESI_BERAKHIR` (401), ditegakkan `pengajar_saat_ini` sebelum mencapai logic ganti kata sandi, sama seperti seluruh endpoint terproteksi (bagian 6).
- Dua permintaan ganti kata sandi bersamaan pada akun yang sama: baris `Pengguna` dikunci `SELECT ... FOR UPDATE` dan dibaca ulang sebelum diproses (pola sama seperti F-RESET), sehingga permintaan kedua tidak memakai hitungan percobaan yang sudah basi dari sebelum permintaan pertama commit.

**F-INVOICE (FR28, FR31, UC-23, UC-24). Backend dan frontend selesai.** Email FR28 dikirim otomatis saat webhook Midtrans (`POST /api/midtrans/notifikasi`, F-LANGGANAN) memproses transisi status transaksi menjadi `berhasil` atau `kedaluwarsa`; endpoint dan halaman FR31 menampilkan bukti pembayaran lunas yang dapat dicetak atau disimpan sebagai PDF lewat fitur cetak peramban.

Kolom baru `Transaksi_Pembayaran.metode_pembayaran` (bagian 5) diisi dari `payment_type` pada payload notifikasi Midtrans, dipetakan ke label singkat (`credit_card`→"Kartu Kredit/Debit", `bank_transfer`→"Transfer Bank", `echannel`→"Transfer Bank (Mandiri Bill)", `gopay`→"GoPay", `shopeepay`→"ShopeePay", `qris`→"QRIS", `cstore`→"Gerai Retail", `akulaku`→"Akulaku", `kredivo`→"Kredivo"); tipe yang tidak dikenal disimpan mentah apa adanya. Diisi di titik tulis yang sama dengan `status`/`diperbarui_pada` di `proses_notifikasi` (`backend/app/services/transaksi.py`), jadi hanya berubah saat ada transisi status sungguhan. Transaksi lama tetap `NULL`.

UC-23 (lihat halaman invoice): backend `GET /api/langganan/invoice/{id_order}` (login Pengajar via `pengajar_saat_ini`) mengembalikan nomor invoice (`id_order`), tanggal dibayar (`diperbarui_pada`; nilai ini final begitu status `berhasil` karena `proses_notifikasi` berhenti sebelum menulis apa pun pada transaksi yang sudah `berhasil`/`kedaluwarsa`), nama dan email Pengajar, metode pembayaran, nama paket, dan nominal. Hanya transaksi berstatus `berhasil` milik Pengajar yang login; milik Pengajar lain, tidak ada, atau belum lunas semuanya dibalas `404 INVOICE_TIDAK_DITEMUKAN` yang sama (bagian 10), supaya tidak membocorkan keberadaan transaksi orang lain. Admin tidak punya akses (`403 AKSES_DITOLAK` dari `pengajar_saat_ini`, sama seperti rute Pengajar lain). Frontend menyediakan rute `/invoice/:idOrder` di dalam `TataLetakTerproteksi peran="pengajar"` (`frontend/src/pages/Invoice.jsx`, menu "Langganan" di bilah atas tetap bertanda aktif `aria-current="page"`) dengan empat keadaan (memuat, `INVOICE_TIDAK_DITEMUKAN`, gagal dimuat, dan berhasil) serta aturan cetak `window.print()` sesuai `docs/UI.md` bagian 13. Di halaman `/langganan` (`frontend/src/pages/Langganan.jsx`), seksi "Riwayat transaksi" menampilkan daftar transaksi dari panggilan `daftarTransaksi()` yang sama dengan "Status transaksi terakhir" (disembunyikan bila belum ada transaksi), dengan tautan "Lihat invoice" ke `/invoice/{id_order}` hanya pada baris berstatus `berhasil`.

UC-24 (terima email pembayaran): webhook Midtrans menjadwalkan email lewat `BackgroundTasks` setelah transisi status transaksi (ke `berhasil` atau `kedaluwarsa`) ter-`commit`, memakai fungsi `proses_notifikasi` yang mengembalikan status baru beserta transaksi dan penggunanya hanya saat ada transisi sungguhan -- notifikasi Midtrans yang dikirim ulang untuk status yang sama (termasuk guard Gagal→Berhasil F-LANGGANAN) tidak menjadwalkan email kedua. Dua email, keduanya HTML tata letak tabel bergaya inline dengan cadangan teks biasa yang selaras (isi dipisah dari logika kirim di `backend/app/services/email_templates.py`, modul murni tanpa `smtplib`, dipasang oleh `backend/app/services/email.py` yang tetap satu-satunya modul yang mengirim email): "Pembayaran berhasil" (lencana LUNAS, ringkasan No. invoice, Paket, Total, dan "Dibayar pada" dari `diperbarui_pada` yang diformat ke WIB memakai selisih tetap `UTC+7` tanpa `zoneinfo`, serta tombol "Lihat invoice" ke `{FRONTEND_URL}/invoice/{id_order}`) dan "Pembayaran kedaluwarsa" (lencana KEDALUWARSA, ringkasan Paket, Nominal, dan "No. pesanan" `id_order`, serta tombol "Kembali ke Langganan" ke `{FRONTEND_URL}/langganan`). Kedua email memuat gambar logo `{FRONTEND_URL}/logo-ikon.png` dengan `alt="Logo Koreksi-in"` dan meng-escape seluruh nilai dari pengguna pada HTML. Kegagalan kirim (termasuk `SMTP_USER`/`SMTP_PASSWORD` kosong) hanya dicatat log, tidak pernah memengaruhi response webhook maupun status transaksi (konsisten dengan F-RESET).

## 10. Pesan error

Backend mengembalikan kode error yang stabil; frontend memetakan kode ke teks Indonesia. Teks tidak boleh membocorkan detail teknis, jejak stack, atau isi rahasia. Bagian ini adalah satu-satunya sumber pesan galat kanonik; bagian 9 hanya merujuk kode galatnya.

Kode error autentikasi (bagian 6):

| Kode | Status | Pesan |
|---|---|---|
| `VALIDASI_GAGAL` | 422 | "Data yang dikirim tidak valid." |
| `EMAIL_SUDAH_TERDAFTAR` | 409 | "Email sudah terdaftar" |
| `PASSWORD_TERLALU_PENDEK` | 400 | "Password minimal 8 karakter" |
| `PASSWORD_TERLALU_PANJANG` | 400 | "Password maksimal 72 karakter" |
| `LOGIN_GAGAL` | 401 | "Email atau password salah" |
| `SESI_BERAKHIR` | 401 | "Sesi berakhir, silakan masuk kembali." |
| `AKSES_DITOLAK` | 403 | "Anda tidak memiliki akses ke fitur ini." |

Kode error verifikasi email pendaftaran (bagian 6):

| Kode | Status | Pesan |
|---|---|---|
| `KODE_VERIFIKASI_SALAH` | 400 | "Kode verifikasi tidak sesuai." |
| `KODE_VERIFIKASI_TIDAK_VALID` | 400 | "Kode tidak berlaku atau sudah kedaluwarsa. Kirim ulang kode." |
| `KODE_VERIFIKASI_TERLALU_SERING` | 429 | "Terlalu sering meminta kode. Coba lagi beberapa saat lagi." |
| `EMAIL_VERIFIKASI_GAGAL_TERKIRIM` | 502 | "Kode verifikasi gagal dikirim. Coba lagi beberapa saat lagi." |

`EMAIL_SUDAH_TERDAFTAR`, `PASSWORD_TERLALU_PENDEK`, `PASSWORD_TERLALU_PANJANG`, dan `VALIDASI_GAGAL` (kode bukan 6 digit angka) dipakai ulang.

Kode error reset password (bagian 9, F-RESET):

| Kode | Status | Pesan |
|---|---|---|
| `TOKEN_RESET_TIDAK_VALID` | 400 | "Tautan tidak berlaku atau sudah kedaluwarsa." |

`PASSWORD_TERLALU_PENDEK`, `PASSWORD_TERLALU_PANJANG`, dan `VALIDASI_GAGAL` (bagian 6) dipakai ulang untuk F-RESET. `TOKEN_RESET_TIDAK_VALID` juga dipakai ulang oleh `POST /api/auth/periksa-token-reset`.

Kode error ubah profil dan ganti kata sandi (bagian 9, F-PROFIL):

| Kode | Status | Pesan |
|---|---|---|
| `PASSWORD_LAMA_SALAH` | 400 | "Kata sandi saat ini tidak sesuai." |
| `PASSWORD_BARU_SAMA` | 400 | "Password baru tidak boleh sama dengan password saat ini." |
| `GANTI_PASSWORD_TERKUNCI` | 429 | "Terlalu banyak percobaan gagal. Coba lagi beberapa menit lagi." |

`PASSWORD_TERLALU_PENDEK`, `PASSWORD_TERLALU_PANJANG`, `VALIDASI_GAGAL`, `AKSES_DITOLAK`, dan `SESI_BERAKHIR` (bagian 6) dipakai ulang untuk F-PROFIL.

Kode error batch dan soal (bagian 4, 9):

| Kode | Status | Pesan |
|---|---|---|
| `BATCH_TIDAK_DITEMUKAN` | 404 | "Batch tidak ditemukan" |
| `NAMA_BATCH_KOSONG` | 400 | "Nama batch tidak boleh kosong." |
| `BATAS_BATCH_AKTIF_TERCAPAI` | 400 | "Batas batch aktif untuk akun Free telah tercapai. Upgrade ke Pro untuk batch tidak terbatas." |
| `KUNCI_KOSONG` | 400 | "Kunci jawaban tidak boleh kosong" |
| `KUNCI_MENGANDUNG_EMOJI` | 400 | "Kunci jawaban tidak boleh mengandung emoji." |
| `BATAS_SOAL_TERLAMPAUI` | 400 | "Sudah mencapai jumlah maksimal N kunci jawaban per batch." (N = 15 untuk Free, 50 untuk Pro) |
| `SOAL_SETELAH_JAWABAN` | 400 | "Kunci jawaban tidak dapat ditambah setelah jawaban diunggah." |
| `GAGAL_BUAT_BATCH` | 500 | "Gagal membuat batch, silakan coba lagi" |
| `GAGAL_UBAH_NAMA_BATCH` | 500 | "Gagal mengubah nama batch, silakan coba lagi" |
| `GAGAL_TAMBAH_SOAL` | 500 | "Gagal menambah kunci jawaban, silakan coba lagi." |

Kode error unggah jawaban (bagian 4, 9):

| Kode | Status | Pesan |
|---|---|---|
| `BELUM_ADA_SOAL` | 400 | "Tambahkan minimal satu kunci jawaban sebelum mengunggah jawaban." |
| `MAKS_FILE_TERLAMPAUI` | 400 | "Maksimal 10 file per unggahan." |
| `BATAS_JAWABAN_TERLAMPAUI` | 400 | Free: "Upload ditolak: batas jawaban akun Free adalah 15, tersisa N slot. Kurangi jumlah file atau upgrade ke Pro." / Pro: "Upload ditolak: batas jawaban akun Pro adalah 50, tersisa N slot. Kurangi jumlah file." |
| `TIDAK_ADA_FILE` | 400 | "Pilih minimal satu file untuk diunggah." |
| `NAMA_PESERTA_KOSONG` | 400 | "Nama peserta didik wajib untuk semua file" |
| `NAMA_PESERTA_TERLALU_PANJANG` | 400 | "Nama peserta didik maksimal 100 karakter." |
| `FORMAT_FILE_TIDAK_DIDUKUNG` | 400 | "Format file tidak didukung. Gunakan PDF, PNG, atau JPG." |
| `FILE_TERLALU_BESAR` | 400 | "Ukuran file maksimal 10 MB." |
| `PDF_TERLALU_BANYAK_HALAMAN` | 400 | "PDF maksimal 15 halaman." |
| `PDF_TIDAK_DAPAT_DIBACA` | 400 | "File PDF rusak atau tidak dapat dibaca." |
| `GAGAL_SIMPAN_JAWABAN` | 500 | "Gagal menyimpan jawaban, silakan coba lagi." |
| `UKURAN_REQUEST_TERLALU_BESAR` | 413 | "Total ukuran file yang dikirim terlalu besar. Kurangi jumlah file lalu coba lagi." |

Galat `FORMAT_FILE_TIDAK_DIDUKUNG`, `FILE_TERLALU_BESAR`, `PDF_TERLALU_BANYAK_HALAMAN`, `PDF_TIDAK_DAPAT_DIBACA` dari langkah (5) F-UNGGAH (unggah jawaban, bukan OCR kunci) membawa field tambahan `file_bermasalah: [{indeks, kode}]` berisi semua file bermasalah dalam permintaan itu, `indeks` berbasis 0 mengikuti urutan `files`; `kode` dan `pesan` tingkat atas tetap milik file bermasalah pertama. Endpoint OCR kunci (F-KUNCI-FILE) memakai ulang kode yang sama tanpa field ini (satu file per panggilan).

Kode error selesaikan dan hapus batch (bagian 9, F-SELESAI, F-HAPUS):

| Kode | Status | Pesan |
|---|---|---|
| `MASIH_ADA_FILE_DIPROSES` | 400 | "Tunggu hingga semua file selesai diproses." |
| `BATCH_SUDAH_SELESAI` | 400 | "Batch yang sudah selesai tidak dapat diubah lagi." |
| `GAGAL_SELESAIKAN_BATCH` | 500 | "Gagal menyelesaikan batch, silakan coba lagi" |
| `GAGAL_HAPUS_BATCH` | 500 | "Gagal menghapus batch, silakan coba lagi" |

`GAGAL_AKSES_PENYIMPANAN` (500, "Gagal mengakses penyimpanan berkas, silakan coba lagi.") adalah kode internal lapisan penyimpanan (bagian 11): kegagalan baca saat pemrosesan atau hapus saat hapus batch ditangkap dan dilog, tidak pernah dikembalikan sebagai respons endpoint; kegagalan simpan saat unggah dipetakan ke `GAGAL_SIMPAN_JAWABAN` di atas (frontend `api/pesan.js` TIDAK perlu memetakan `GAGAL_AKSES_PENYIMPANAN`).

Kode error edit teks OCR (bagian 9, F-EDIT-OCR):

| Kode | Status | Pesan |
|---|---|---|
| `TEKS_OCR_KOSONG` | 400 | "Teks jawaban tidak boleh kosong" |
| `TEKS_OCR_TERLALU_PANJANG` | 400 | "Teks jawaban maksimal 10.000 karakter." |
| `HASIL_KOREKSI_TIDAK_DITEMUKAN` | 404 | "Hasil koreksi tidak ditemukan." |

`BATCH_SUDAH_SELESAI` dan `BATCH_TIDAK_DITEMUKAN` dipakai ulang untuk F-EDIT-OCR (batch Selesai, dan batch yang bukan milik Pengajar itu atau tidak ada).

Kode error ubah nilai akhir (bagian 9, F-NILAI):

| Kode | Status | Pesan |
|---|---|---|
| `NILAI_AKHIR_TIDAK_VALID` | 400 | "Nilai akhir harus bilangan bulat 0 sampai 100." |
| `GAGAL_SIMPAN_NILAI_AKHIR` | 500 | "Nilai gagal disimpan, silakan mencoba menyimpan kembali." |

`BATCH_SUDAH_SELESAI`, `BATCH_TIDAK_DITEMUKAN`, dan `HASIL_KOREKSI_TIDAK_DITEMUKAN` dipakai ulang untuk F-NILAI.

Kode error OCR kunci jawaban (bagian 9, F-KUNCI-FILE):

| Kode | Status | Pesan |
|---|---|---|
| `OCR_KUNCI_GAGAL` | 500 | "Gagal membaca file, silakan coba lagi atau masukkan teks secara manual" |

`BATCH_TIDAK_DITEMUKAN`, `BATCH_SUDAH_SELESAI`, `SOAL_SETELAH_JAWABAN`, `BATAS_SOAL_TERLAMPAUI` (dari F-KUNCI/F-BATCH) dan `TIDAK_ADA_FILE`, `FORMAT_FILE_TIDAK_DIDUKUNG`, `FILE_TERLALU_BESAR`, `PDF_TERLALU_BANYAK_HALAMAN`, `PDF_TIDAK_DAPAT_DIBACA` (dari F-UNGGAH) dipakai ulang untuk F-KUNCI-FILE.

Kode error Coba Lagi (bagian 9, F-RETRY):

| Kode | Status | Pesan |
|---|---|---|
| `FILE_JAWABAN_TIDAK_DITEMUKAN` | 404 | "File jawaban tidak ditemukan." |
| `FILE_BUKAN_GAGAL` | 400 | "File ini tidak berstatus Gagal." |
| `GAGAL_COBA_LAGI` | 500 | "Gagal mengirim ulang file, silakan coba lagi." |

`BATCH_SUDAH_SELESAI` dan `BATCH_TIDAK_DITEMUKAN` dipakai ulang untuk F-RETRY.

Kode error ekspor rekap nilai (bagian 9, F-EKSPOR):

| Kode | Status | Pesan |
|---|---|---|
| `EKSPOR_KHUSUS_PRO` | 403 | "Fitur ekspor hanya tersedia untuk akun Pro. Upgrade untuk mengakses fitur ini." |
| `BATCH_BELUM_ADA_JAWABAN` | 400 | "Belum ada jawaban peserta didik pada batch ini untuk diekspor." |
| `GAGAL_EKSPOR` | 500 | "Gagal membuat file ekspor, silakan coba lagi" |

`SESI_BERAKHIR` (401) dan `BATCH_TIDAK_DITEMUKAN` (404) dipakai ulang untuk F-EKSPOR.

Kode error Admin Akun Pengajar (bagian 9, F-ADMIN):

| Kode | Status | Pesan |
|---|---|---|
| `AKUN_TIDAK_DITEMUKAN` | 404 | "Akun Pengajar tidak ditemukan." |
| `MASA_BERLAKU_TIDAK_VALID` | 400 | "Masa berlaku wajib diisi dengan tanggal setelah hari ini." |
| `GAGAL_UBAH_LANGGANAN` | 500 | "Gagal mengubah status langganan, silakan coba lagi." |
| `GAGAL_UBAH_STATUS_AKUN` | 500 | "Gagal mengubah status akun, silakan coba lagi." |

`SESI_BERAKHIR` (401), `AKSES_DITOLAK` (403), dan `VALIDASI_GAGAL` (422) dipakai ulang untuk F-ADMIN.

Kode error F-LANGGANAN (FR19/FR20, `backend/app/services/transaksi.py`):

| Kode | Status | Pesan |
|---|---|---|
| `TRANSAKSI_GAGAL_DIBUAT` | 500 | "Transaksi gagal dibuat, silakan coba lagi." |
| `GAGAL_MENCATAT_TRANSAKSI` | 500 | "Gagal mencatat transaksi, silakan coba lagi." |
| `NOTIFIKASI_TIDAK_VALID` | 400 | "Notifikasi tidak valid." (webhook, body bukan JSON atau field wajib hilang) |
| `SIGNATURE_TIDAK_VALID` | 401 | "Signature tidak valid." (webhook) |
| `TRANSAKSI_TIDAK_DITEMUKAN` | 404 | "Transaksi tidak ditemukan." (webhook, `order_id` tidak dikenal) |
| `INVOICE_TIDAK_DITEMUKAN` | 404 | "Invoice tidak ditemukan." (`GET /api/langganan/invoice/{id_order}`, FR31; satu kode untuk milik orang lain, tidak ada, maupun belum lunas -- tidak dibedakan agar tidak membocorkan keberadaan transaksi orang lain) |

`SESI_BERAKHIR` (401) dan `AKSES_DITOLAK` (403) dipakai ulang untuk `POST`/`GET /api/langganan/transaksi` dan `GET /api/langganan/invoice/{id_order}`; `VALIDASI_GAGAL` (422) dipakai ulang bila `paket` tidak valid. Tiga kode webhook di atas tidak user-facing (dibaca Midtrans, bukan UI), jadi tidak dipetakan di `frontend/src/api/pesan.js`.

Kode error gangguan database dan kesalahan server (handler global di `backend/app/core/errors.py` dan `main.py`):

| Kode | Status | Pesan |
|---|---|---|
| `GANGGUAN_DATABASE` | 503 | "Layanan sedang mengalami gangguan, silakan coba lagi." |
| `KESALAHAN_SERVER` | 500 | "Terjadi kesalahan, silakan coba lagi." |

Handler `DBAPIError` membatasi `GANGGUAN_DATABASE` (503) khusus untuk kegagalan koneksi (`connection_invalidated=True`, `OperationalError`, atau `InterfaceError`), sedangkan `DBAPIError` lain (`IntegrityError`, `DataError`, `ProgrammingError`, dst.) mengembalikan `KESALAHAN_SERVER` (500); keduanya dicatat dengan log aman tanpa parameter SQL agar teks jawaban, kunci, atau hash kredensial tidak bocor ke log. Handler `Exception` menjadi jaring pengaman terakhir yang mencatat traceback penuh di log server dan mengembalikan `KESALAHAN_SERVER` (500) tanpa mengirim detail internal ke klien. Kedua handler tidak mengubah perilaku `HTTPException`, `RequestValidationError` (`VALIDASI_GAGAL`, 422), maupun `AppError`. Keduanya tidak perlu dipetakan khusus di `frontend/src/api/pesan.js` karena frontend otomatis memetakan kode tak dikenal ke pesan umum di bawah.

Kegagalan jaringan atau kode error yang tidak dikenal frontend: "Terjadi kesalahan, silakan coba lagi." (tanpa detail teknis). Kode error untuk fitur Belum dikerjakan ditambahkan saat fiturnya dikerjakan.

## 11. Lingkungan pengembangan (localhost)

Keputusan lingkungan dan deploy. Langkah pelaksanaan cara menjalankan di localhost, Docker, Fly.io, dan Netlify ada di `README.md`.

- Database: PostgreSQL lewat Docker Compose. Backend di port 8000, frontend (Vite) di port 5173 dengan proxy `/api` ke backend, sehingga satu origin dan cookie httpOnly bekerja tanpa CORS khusus saat `VITE_API_URL` dikosongkan.
- Environment variable di `.env` (contoh tanpa nilai di `.env.example`): `DATABASE_URL`, `SECRET_KEY`, `GEMINI_API_KEY`, `GEMINI_RPD_LIMIT`, `MIDTRANS_SERVER_KEY` (wajib, tanpa default), `MIDTRANS_SIGNATURE_SECRET_KEY` (wajib, tanpa default), `UPLOAD_DIR`, `STORAGE_BACKEND` (default `lokal`), `S3_ENDPOINT_URL`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `COOKIE_SECURE`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `FRONTEND_URL`. Opsional dengan default aman (tidak di `.env.example`): `ENV` (default `produksi`, gagal-aman), `COOKIE_SAMESITE` (default `lax`), `MAX_REQUEST_SIZE_MB` (default `105`).
- Pengaturan pool koneksi database (`backend/app/core/database.py`): `pool_pre_ping=True` permanen; `pool_size`, `max_overflow`, `pool_recycle` opsional lewat `DB_POOL_SIZE` (default `5`), `DB_MAX_OVERFLOW` (default `5`), `DB_POOL_RECYCLE_SECONDS` (default `300`).
- Lapisan penyimpanan berkas jawaban (`backend/app/storage/`): dipilih lewat `STORAGE_BACKEND` (`lokal` dev/test di bawah `UPLOAD_DIR`; `s3` produksi ke Supabase Storage bucket "jawaban" region ap-southeast-1 via S3). Format kunci objek identik di kedua backend, tanpa migrasi saat pindah backend. Secret S3 tidak dicatat log.
- Logging aplikasi (`backend/app/core/logging.py`): logger `app` level `INFO` ke `stdout`, format ISO+offset, idempoten, dipanggil dari `buat_app()`; tidak mencatat parameter SQL, kunci jawaban, isi file/jawaban, password, token, tautan reset, atau email.
- Dokumentasi API (`/docs`, `/redoc`, `/openapi.json`): dinonaktifkan saat `ENV == "produksi"`; aktif hanya di `dev`.
- Direktori unggahan dan `.env` masuk `.gitignore`.
- Deploy: backend di Fly.io (satu mesin, satu worker uvicorn, `fly deploy --ha=false`, `release_command = "alembic upgrade head"`), database dan berkas di Supabase, frontend di Netlify. Mesin tidur saat idle (`auto_stop_machines = "stop"`, `min_machines_running = 0`) dan bangun otomatis saat ada request (sebelum demo dikembalikan ke `"off"` dan `1`). Domain dan HTTPS di domain sendiri sudah diputuskan (U13, bagian 13). Detail deploy lain (rotasi rahasia produksi, backup) belum diputuskan.
- Deploy lintas-subdomain (produksi): frontend (`https://koreksi-in.sulthanfarizan.my.id`, Netlify) dan API (`https://api.sulthanfarizan.my.id`, Fly.io) adalah dua origin berbeda tapi same-site (`my.id` di Public Suffix List); tidak ada alamat tertanam di kode, semuanya lewat environment variable.
  - CORS: origin tunggal diturunkan dari `FRONTEND_URL`, ditambah `http://localhost:5173` saat `ENV != "produksi"`; `allow_credentials=True`; `expose_headers=["Content-Disposition"]`. **Alasan:** frontend dan API berada di subdomain berbeda tapi same-site, sehingga cookie httpOnly dapat dikirim lintas-origin tanpa CORS khusus.
  - Cookie refresh: `SameSite` dari `COOKIE_SAMESITE` (default `lax`), tanpa atribut `Domain`; `Secure` dari `COOKIE_SECURE`.
  - Batas ukuran request total: `MAX_REQUEST_SIZE_MB` (default `105`); kode galat `UKURAN_REQUEST_TERLALU_BESAR` (413, bagian 10). **Alasan:** middleware dipasang di dalam `CORSMiddleware` dan menangani body chunked dengan menyerap serta menghitung sendiri sebelum diteruskan ke FastAPI, agar respons 413 ikut membawa header CORS.
  - Netlify: `frontend/netlify.toml`, build `npm run build`, publish `dist`, `NODE_VERSION=22`, SPA redirect, tanpa proxy `/api`. **Alasan:** timeout fungsi Netlify terlalu pendek untuk `ocr-kunci`, jadi frontend memanggil API langsung lewat origin lain.
  - `VITE_NOMOR_WA_ADMIN` (opsional): nomor admin WhatsApp; kosong = kartu "Ada kendala pembayaran?" dan petunjuk "Hubungi Admin" di halaman Langganan disembunyikan.
  - 500 tak terduga: handler `Exception` dibubuhi header CORS (`Access-Control-Allow-Origin`, `Access-Control-Allow-Credentials`, `Vary: Origin`) langsung karena `ServerErrorMiddleware` berada di luar `CORSMiddleware`, agar respons 500 tidak tampil sebagai "network error" di browser.
  - HEALTHCHECK: `GET /api/health` di `Dockerfile` dan `fly.toml`; `--proxy-headers` dipakai uvicorn di Fly.io agar header klien terdeteksi melalui reverse proxy.

## 12. Persyaratan non-fungsional

Target resmi sistem penuh (NFR1 sampai NFR17).

| NFR | Isi | Catatan |
|---|---|---|
| NFR1 | OCR satu file (sampai 10 MB) selesai maksimal 2 menit | |
| NFR2 | Satu batch 15 file selesai maksimal 30 menit (Free), 50 file maksimal 100 menit (Pro), selama kuota API tersedia | |
| NFR3 | Halaman dashboard termuat maksimal 5 detik pada 10 Mbps | |
| NFR4 | Password di-hash (bcrypt) | |
| NFR5 | HTTPS untuk semua komunikasi | Saat deploy; localhost memakai http |
| NFR6 | Isolasi data antar Pengajar | Bagian 4 |
| NFR7 | API key hanya dari environment variable | Termasuk kredensial SMTP |
| NFR8 | Validasi signature webhook Payment Gateway | Selesai |
| NFR9 | Fitur dan endpoint Admin hanya untuk peran Admin, dicek di server tiap request | Selesai |
| NFR10 | Operasi non-AI tetap responsif (maksimal 5 detik) sampai 50 pengguna aktif bersamaan | |
| NFR11 | Pesan error jelas bila proses gagal | |
| NFR12 | Data yang sudah berhasil diproses tetap tersimpan walau sebagian file gagal | |
| NFR13 | Backup lewat database dump dan file unggahan, dapat direstore ke instance kosong | |
| NFR14 | Skor sama untuk masukan identik, dengan memakai ulang hasil tersimpan | Bagian 5 |
| NFR15 | Dapat dipakai Pengajar non-teknis | |
| NFR16 | Indikator loading pada unggah, OCR, dan penilaian | |
| NFR17 | Responsif, dioptimalkan untuk desktop | |

Tampilan mengikuti `docs/UI.md` (Tailwind CSS, token warna dari logo, logo, kontras). Tanpa warna hardcode di komponen.

## 13. Undecided

Item di sini TIDAK BOLEH diimplementasikan berdasarkan asumsi. Angkat saat Plan mode.

| # | Hal | Keterangan |
|---|---|---|
| U4 | Mekanisme reset password | Diputuskan 31 Okt 2026: tautan lewat email (F-RESET), SMTP Gmail, token disimpan sebagai hash di dua kolom `Pengguna`. SRS 3.2, SRS 2.5, FR1, NFR7, SDD (tabel 2.3, ERD, DFD), perlu disesuaikan (layanan email dan kolom baru belum ada di sana) |
| U5 | Kolom persis `Transaksi_Pembayaran` | Diputuskan dan diimplementasikan (PR D1, 2026-11-23): kolom dari ERD pemilik proyek (bagian 5); `paket` = `pro_1_bulan`, `pro_3_bulan`; `status` = `menunggu`, `berhasil`, `gagal`, `kedaluwarsa`. SDD menyebut status "dibatalkan" dan "menunggu konfirmasi"; SDD perlu disesuaikan |
| U7 | Perilaku data saat akun turun dari Pro ke Free dan datanya melebihi batas Free (batch aktif, soal, jawaban) | Diputuskan 31 Okt 2026 (bagian 4). Sisa pertanyaan: apakah edit teks OCR (FR15) dan Nilai Akhir (FR16) pada batch aktif yang melewati batas tetap boleh. Aturan di bagian 4 tidak membatasinya |
| U10 | Harga paket Pro 1 dan 3 bulan | Diputuskan 31 Okt 2026: 1 bulan Rp 30.000, 3 bulan Rp 80.000. SRS tidak menyebut harga; SRS/SDD perlu disesuaikan bila ingin mencantumkannya |
| U13 | Rancangan deploy | Sebagian besar sudah diputuskan dan diimplementasikan (rincian hosting Fly.io/Supabase/Netlify, S3, domain, HTTPS, CORS, cookie, dan `auto_stop_machines` ada di bagian 11). **Masih DITUNDA dan tetap TIDAK BOLEH ditebak:** rotasi rahasia produksi, backup (NFR13), CI/CD, dan Fly Volume |

## 14. Changelog

| Tanggal | Perubahan |
|---|---|
| 2026-10-17 | Draf awal SPEC Koreksi-in. |
| 2026-10-17 | Tetapkan batas 10 file per unggahan, satu layanan Gemini beranggaran (bagian 8), panduan Tailwind di `docs/UI.md`, dan tanpa berkas `docs/ERD.md` terpisah. |
| 2026-10-17 | Selaraskan SPEC dengan SRS: 24 FR awal, penamaan mengikuti ERD Indonesia (bagian 5), tabel `Sesi`, kategori Sangat/Cukup/Kurang Mirip, dan aturan soal tak dapat ditambah setelah ada jawaban (bagian 4). |
| 2026-10-18 | Selaraskan nama kolom dengan ERD final SDD (`nama_batch`, `no_soal`, `id_file`, `status_proses`, `diunggah_pada`, `id_koreksi`, `skor_hitung_ulang`), termasuk menetapkan `id_koreksi` sebagai PK `Hasil_Koreksi` (lihat bagian 5). |
| 2026-10-18 | Lengkapi detail skema database bagian 5 dari ERD final: panjang VARCHAR, constraint NOT NULL pada semua foreign key, serta default kolom waktu pada `Sesi` dan `Batch`. |
| 2026-10-18 | Implementasi autentikasi backend (FR1): tambah endpoint `/api/auth/{daftar,masuk,refresh,keluar,saya}` dan 6 kode galat autentikasi (lihat bagian 6 dan 10). |
| 2026-10-18 | Implementasi autentikasi frontend (FR1) dan tambah pesan galat umum jaringan/kode tak dikenal di bagian 10. |
| 2026-10-18 | Implementasi backend batch dan soal (FR3, FR4, UC-02, UC-04): tambah endpoint batch/soal dan 7 kode galat terkait (lihat F-BATCH, F-KUNCI, bagian 10). |
| 2026-10-18 | Implementasi frontend Beranda dan Halaman Batch (FR3, FR4): daftar batch, form Buat Batch Baru, dan tab Soal dan Jawaban; pesan sesi berakhir dipindah ke state AuthContext agar bertahan saat navigasi (lihat F-BATCH, F-KUNCI, `docs/UI.md`). |
| 2026-10-18 | Perbaiki UI batas soal (FR4, F-KUNCI): saat batas soal tercapai, tombol Tambah Soal diganti pesan batas agar Pengajar tidak membuka form yang pasti ditolak. |
| 2026-10-18 | Implementasi unggah lembar jawaban backend (FR8, FR9, UC-05): tambah endpoint file-jawaban, 10 kode galat validasi, dan dependensi `python-multipart` serta `pypdf` tanpa pemrosesan OCR (lihat F-UNGGAH, bagian 10). |
| 2026-10-18 | Implementasi unggah lembar jawaban frontend (FR8, FR9): bagi tab Soal dan Jawaban menjadi dua seksi, tampilkan peringatan sebelum unggahan pertama dan lencana status, serta ganti tombol Tambah Soal dengan `SOAL_SETELAH_JAWABAN` setelah ada jawaban (lihat F-UNGGAH). |
| 2026-10-18 | Perbaiki UI unggah jawaban (FR8, F-UNGGAH): tambah tombol Batal untuk mengosongkan pilihan file dan sembunyikan pesan sukses simpan kunci setelah batch memiliki file jawaban. |
| 2026-10-18 | Implementasi pemrosesan OCR dan LLM-judge backend (FR10, FR12, FR13): tambah layanan Gemini dan pemrosesan latar, sapu file `diproses` saat startup, serta turunkan batas grup ke 10 MB akibat inflasi base64 (lihat bagian 7, 8). Skor di luar 0–100 disimpan NULL (tidak di-clamp) dan `id_item` tak dikenal diabaikan. |
| 2026-10-18 | Implementasi backend status pemrosesan dan hasil koreksi (FR11, FR14, UC-06, UC-07): tambah endpoint `GET /api/batch/{id_batch}/hasil` memakai ulang `BATCH_TIDAK_DITEMUKAN` (lihat F-DASHBOARD). |
| 2026-10-18 | Implementasi frontend status pemrosesan dan hasil koreksi (FR11, FR14): tambah polling status 5 detik selama ada file `diproses` dan tabel hasil per soal (lihat F-STATUS, F-DASHBOARD, `docs/UI.md`). |
| 2026-10-31 | Sinkronisasi SPEC dengan SRS v1.2 dan SDD: cakupan 28 FR, peran Pengajar/Admin, kolom `peran`/`dinonaktifkan_pada` dan tabel `Transaksi_Pembayaran`, batas akun FR18, sesi multi-perangkat, NFR1–NFR17, serta item terbuka di bagian 13 termasuk U4, U5, U7, dan U10 (lihat bagian 3–6, 12, 13). |
| 2026-10-31 | Catat keputusan pengujian prototipe: pesan login tetap generik, tab Status Pemrosesan dihapus dan digabung ke tab Soal dan Jawaban, konfirmasi tinggal halaman hanya saat ada file belum diunggah, validasi email 422, pesan form dari aplikasi, dan uji Gemini pakai mock. |
| 2026-10-31 | Putuskan 6 item terbuka: U4 (reset password via email SMTP Gmail), U5 (skema `Transaksi_Pembayaran`), U7 (aturan Pro turun ke Free), logout dan membuka alamat utama tanpa sesi menampilkan Pemasaran, U10 (harga Pro 1 dan 3 bulan), dan pemetaan `skor_revisi`/`skor_hitung_ulang`; tambah catatan batas permintaan tautan reset password (lihat bagian 13). |
| 2026-10-31 | Putuskan batas permintaan dan penyimpanan reset password (FR1): tambah `reset_token_hash` dan `reset_dibuat_pada` di `Pengguna`, tautan baru menimpa yang lama, token kosong setelah dipakai, dengan jeda 60 detik per akun (lihat F-RESET, bagian 5, 6). |
| 2026-10-31 | Perbarui cakupan deploy: ganti pernyataan hanya-localhost, ubah bagian 11 menjadi lingkungan pengembangan, dan tambah U13 untuk rancangan deploy. |
| 2026-10-31 | Putuskan U13 sebagian: deploy memakai Docker dengan batasan satu worker dan penyimpanan permanen, sedangkan detail penyedia ditunda (lihat bagian 13). |
| 2026-11-01 | Sediakan aksi Selesaikan Batch dan Hapus Batch di menu titik tiga daftar batch Beranda selain di Halaman Batch (FR3, FR22; lihat F-SELESAI, F-HAPUS). |
| 2026-11-01 | Indonesiakan teks UI langganan dan tambah aturan perpanjangan akun Pro aktif dengan masa berlaku baru dihitung dari masa berlaku saat ini ditambah durasi paket (FR19, FR20; lihat F-LANGGANAN). |
| 2026-11-01 | Perbaiki ejaan baku kata `silahkan` menjadi `silakan` pada pesan F-NILAI dan pesan transaksi (lihat bagian 10). |
| 2026-11-02 | Implementasi backend hapus batch (FR3, UC-03): tambah endpoint hapus batch dan kode `GAGAL_HAPUS_BATCH`; baris DB dihapus dulu lalu berkas fisik best-effort (lihat F-HAPUS, bagian 10). Hapus tetap aman saat ada file `diproses` karena tugas latar menelan `StaleDataError`/`ObjectDeletedError`. |
| 2026-11-02 | Implementasi backend selesaikan batch (FR22, UC-14): tambah endpoint selesaikan batch, 3 kode galat terkait, dan penolakan `BATCH_SUDAH_SELESAI` pada tambah soal serta unggah jawaban (lihat F-SELESAI, bagian 4, 10). |
| 2026-11-02 | Implementasi frontend hapus dan selesaikan batch (FR3, FR22): tambah lencana status, tombol aksi di kepala Halaman Batch, mode baca-saja batch Selesai, dan pencegahan selesai saat ada file belum diunggah; status FR3 dan FR22 Selesai (lihat F-HAPUS, F-SELESAI). |
| 2026-11-02 | Sinkronkan status fitur bagian 3 dengan kode `main` (FR1 registrasi/login/logout, FR4, dan FR11 bagian status menjadi Selesai) serta ringkas paragraf status bagian 1. |
| 2026-11-02 | Implementasi backend edit teks OCR (FR15, UC-08): tambah endpoint PATCH teks OCR, 3 kode galat baru, dan batas 10.000 karakter (lihat F-EDIT-OCR, bagian 10). NFR14 hanya berlaku bila `skor_hitung_ulang` false; simpan memakai dua transaksi tanpa menahan lock saat panggilan judge. |
| 2026-11-02 | Implementasi frontend edit teks OCR (FR15, UC-08): tambah tombol Edit, form ubah teks di tabel Dashboard Hasil Koreksi dengan penguncian satu baris aktif, dan pemetaan 3 kode galat baru; status FR15 Selesai (lihat F-EDIT-OCR, `docs/UI.md`). |
| 2026-11-02 | Implementasi nilai akhir manual backend dan frontend (FR16, UC-09): tambah endpoint nilai akhir, CHECK rentang 0–100 `skor_revisi`, 2 kode galat baru, serta kolom Nilai Akhir dan tombol Ubah Nilai Akhir yang saling mengunci dengan Edit; status FR16 Selesai (lihat F-NILAI). |
| 2026-11-02 | Implementasi Coba Lagi manual backend dan frontend (FR11, UC-06): tambah endpoint coba-lagi per file yang selalu mengulang dari OCR dengan UPDATE bersyarat anti-klik-ganda, 3 kode galat baru, dan tombol Coba Lagi di daftar jawaban; status FR11 Selesai (lihat F-RETRY). |
| 2026-11-02 | Implementasi Halaman Pemasaran frontend: tambah halaman publik `/`, bilah atas varian publik dengan tautan jangkar, serta pengalihan logout dan rute `/` tanpa sesi ke Pemasaran; status Selesai (lihat F-PEMASARAN, `docs/UI.md`). |
| 2026-11-03 | Implementasi kunci jawaban dari file backend dan frontend (FR5–FR7, UC-04): tambah endpoint stateless `ocr-kunci` dengan jalur retry/timeout khusus (bagian 8), kode `OCR_KUNCI_GAGAL`, dan tombol Upload File berdampingan di form Tambah Soal; status FR5–FR7 Selesai (lihat F-KUNCI-FILE). |
| 2026-11-03 | Perbaiki deteksi berkas kunci tanpa teks terbaca (FR5–FR7, F-KUNCI-FILE): tambah penanda `[[TIDAK_ADA_TEKS]]` pada prompt OCR kunci agar jawaban bebas model tetap ditolak sebagai `OCR_KUNCI_GAGAL`. |
| 2026-11-03 | Turunkan batas sementara prototipe dari 20 menjadi 15 soal per batch agar selaras dengan batas akun Free FR18 (bagian 4) tanpa mengubah batch lama. |
| 2026-11-08 | Implementasi status langganan di profil backend dan frontend (FR2, UC-01): perluas `GET /api/auth/saya` dengan `status_langganan`, tampilkan lencana FREE/PRO di bilah atas, dan tangani galat muat di Beranda; status FR2 Selesai (lihat `docs/UI.md`). |
| 2026-11-08 | Implementasi batas kuota per jenis akun backend dan frontend (FR18, UC-02, UC-04, UC-05): tambah helper `jenis_akun_efektif` untuk menghitung masa berlaku Pro saat dibaca, 2 kode galat batas, penguncian `SELECT ... FOR UPDATE`, dan validasi batas di frontend (lihat bagian 4, F-BATCH, F-KUNCI, F-UNGGAH). |
| 2026-11-09 | Tambah tombol Batal pada form Buat Batch di Beranda dengan reset bersama saat ditutup lewat Batal atau toggle serta penguncian `aria-disabled` saat menyimpan (FR3; lihat `docs/UI.md`). |
| 2026-11-09 | Tetapkan status FR18 menjadi Selesai di bagian 3 setelah seluruh skenario uji batas akun Free, Pro, dan Pro kedaluwarsa lolos. |
| 2026-11-09 | Perbaiki konsistensi LLM-judge (bagian 7): pindah aturan penilaian ke `system_instruction` dengan prinsip kesetaraan klaim dan ubah input judge ke JSON. Parameter `temperature`, `top_p`, `top_k`, `thinking_level`, dan `seed` dibiarkan default sesuai dokumentasi Gemini 3.x. |
| 2026-11-10 | Implementasi backend reset password (FR1, F-RESET): tambah endpoint lupa/atur-ulang password, kolom reset di `Pengguna`, layanan email SMTP, kode `TOKEN_RESET_TIDAK_VALID`, dan pencabutan seluruh sesi saat sukses (lihat bagian 5, 6, 10, 11). |
| 2026-11-10 | Tetapkan reset password backend (FR1, F-RESET) Selesai di bagian 3 setelah seluruh alur SMTP lokal, jeda 60 detik, kedaluwarsa token, dan pencabutan sesi terverifikasi. |
| 2026-11-10 | Implementasi frontend reset password (FR1, F-RESET): tambah halaman Lupa Password dan Atur Ulang Password, hapus token dari URL setelah dibaca, tambah `meta referrer no-referrer`, dan arahkan ke Masuk setelah sukses; reset password Selesai (lihat `docs/UI.md`). |
| 2026-11-12 | Sinkronisasi dokumen dengan kode `main` (tanpa perubahan kode): selaraskan status inventaris `docs/UI.md`, pengecualian login F-RESET di bagian 6, zona waktu `timestamptz` di bagian 5, ringkasan status bagian 1/`CLAUDE.md`, dan variabel SMTP di `README.md`. |
| 2026-11-13 | Perbaiki validasi multi-file backend (FR8, F-UNGGAH): periksa seluruh file per kiriman dengan field `file_bermasalah` (bagian 10), pindahkan hitung halaman PDF dan tulis disk ke `asyncio.to_thread`, serta rapikan pembersihan berkas saat gagal atau dibatalkan. |
| 2026-11-14 | Rombak form unggah jawaban frontend menjadi daftar banyak file (FR8, FR9, F-UNGGAH): dukung tambah/hapus baris hingga sisa slot akun, validasi ukuran dan signature byte di browser, kirim berurutan per 10 file, dan hapus baris batas per unggahan dari tabel Free/Pro. |
| 2026-11-14 | Implementasi backend ringkasan Beranda (FR21, UC-13): tambah endpoint `GET /api/ringkasan` khusus Pengajar dengan isolasi `id_pengguna` dan aturan hitung sisa slot Free (lihat F-RINGKASAN). |
| 2026-11-15 | Implementasi frontend kartu ringkasan Beranda (FR21, UC-13): tambah komponen `KartuAngka`, pemuatan terpisah dari daftar batch dengan muat ulang otomatis pasca-aksi batch, dan status FR21 Selesai (lihat F-RINGKASAN, `docs/UI.md`). |
| 2026-11-16 | Tambah abstraksi penyimpanan berkas `lokal`/`s3` dengan dependensi `boto3` dan kode internal `GAGAL_AKSES_PENYIMPANAN`, serta penguatan pool koneksi database (`pool_pre_ping`, `DB_POOL_*`); putuskan lokasi penyimpanan unggahan pada U13 (lihat bagian 10, 11, 13). |
| 2026-11-20 | Pecah pemrosesan jawaban ke sesi DB pendek per fase agar koneksi tidak ditahan saat panggilan Gemini, tambah handler global `DBAPIError` (503/500) dan `Exception` (500) tanpa membocorkan detail, serta tambah tes regresi timeout `ocr-kunci` (lihat bagian 8, 10). |
| 2026-11-21 | Tambah konfigurasi deploy backend (`Dockerfile`, `.dockerignore`, `fly.toml`, service `backend` di `docker-compose.yml`) dan panduan Docker/Fly.io di `README.md`; putuskan sebagian U13 untuk Fly.io, Supabase, dan Netlify (lihat bagian 11, 13). |
| 2026-11-21 | Siapkan deploy lintas-subdomain (Netlify dan Fly.io): tambah `VITE_API_URL`, `netlify.toml`, `CORSMiddleware` + header CORS pada 500, `BatasUkuranRequest` (413), `ENV`/`COOKIE_SAMESITE`/`MAX_REQUEST_SIZE_MB`, dan sinkronkan atribut `delete_cookie`; putuskan domain dan HTTPS di U13 (lihat bagian 6, 10, 11, 13). |
| 2026-11-22 | Tambah logging aplikasi `INFO` ke `stdout` tanpa bocoran data sensitif, tandai gagal saat fase-1 pemrosesan gagal, tahan 3 kegagalan beruntun pada polling frontend, dan nonaktifkan `/docs` di produksi (lihat bagian 11). Rotasi refresh token sengaja tidak diterapkan karena berisiko logout paksa pada multi-tab dan jaringan putus. |
| 2026-11-22 | Implementasi ekspor rekap nilai `.xlsx` backend dan frontend (FR17, UC-12): tambah endpoint ekspor khusus Pro dengan `XlsxWriter`, proteksi injeksi formula OOXML, `expose_headers=Content-Disposition`, dan tombol Ekspor di Halaman Batch; status FR17 Selesai (lihat F-EKSPOR, bagian 10). |
| 2026-11-22 | Implementasi kelola Akun Pengajar Admin dan penegakan `dinonaktifkan_pada` (FR23–FR25, UC-15–UC-17): tambah 4 endpoint Admin, halaman `/admin/akun-pengajar`, 4 kode galat F-ADMIN, dan pesan generik `LOGIN_GAGAL` bagi akun nonaktif; status FR23–FR25 Selesai (lihat F-ADMIN, bagian 6, 10). |
| 2026-11-23 | Implementasi backend pembayaran Midtrans Sandbox (FR19, FR20, UC-10, UC-11): tambah tabel `Transaksi_Pembayaran`, endpoint transaksi dan webhook idempoten, durasi paket 30/90 hari hingga 23:59:59 WIB, serta 5 kode galat baru; U5 selesai (lihat F-LANGGANAN, bagian 5, 10, 11). |
| 2026-11-23 | Implementasi frontend Halaman Langganan (FR19, FR20, UC-10, UC-11): tambah `/langganan`, perluas `/api/auth/saya` dengan `masa_berlaku_pro`, polling status transaksi terbatas, dan tautan upgrade pada pesan penolakan kuota/ekspor; status FR19–FR20 Selesai (lihat F-LANGGANAN, `docs/UI.md`). |
| 2026-11-23 | Hotfix webhook Midtrans (FR19, FR20, NFR8): pisahkan validasi signature ke `MIDTRANS_SIGNATURE_SECRET_KEY` sesuai perubahan Midtrans 28 Oktober 2026 (Snap tetap memakai `MIDTRANS_SERVER_KEY`) dan perbarui status NFR8 menjadi Selesai (lihat bagian 11, 12). |
| 2026-11-23 | Perbaiki UX form autentikasi frontend (FR1): tambah toggle lihat password, pesan validasi per kolom untuk Daftar/Masuk (`LOGIN_GAGAL` tetap ambigu di banner), validasi panjang Unicode dan `REGEX_EMAIL` selaras backend, serta pembaruan `docs/UI.md`. |
| 2026-11-24 | Implementasi Dashboard Pantauan Admin dan kuota Gemini persisten (FR26, UC-18): tambah tabel `Pemakaian_Gemini` dengan klaim atomik per percobaan, endpoint `GET /api/admin/ringkasan`, halaman `/admin`, serta sinkronisasi domain produksi; status FR26 Selesai (lihat bagian 5, 8, F-ADMIN). |
| 2026-11-25 | Polish halaman autentikasi publik (`docs/UI.md` bagian 2, 3, 9, 10): tambah deskripsi, ikon input, tautan kembali, hitungan mundur 60 detik Lupa Password dengan pemulihan `sessionStorage`, serta dokumentasi kartu kendala pembayaran dan Halaman 404 kustom di `docs/UI.md`. |
| 2026-11-26 | Perbarui seksi hero, tombol ajakan, dan ilustrasi alur tiga kartu di Halaman Pemasaran serta sinkronkan `docs/UI.md` bagian 1. |
| 2026-11-27 | Implementasi Hubungi Admin di Langganan (FR27, UC-19): tambah `id_order` dan `email` di respons API, kartu kendala pembayaran WhatsApp via `VITE_NOMOR_WA_ADMIN`, serta petunjuk kontekstual pada status transaksi (lihat F-LANGGANAN, bagian 11, `docs/UI.md`). |
| 2026-11-27 | Perbaiki webhook Midtrans (F-LANGGANAN): transaksi `gagal` kini dapat pulih menjadi `berhasil` bila ada notifikasi sukses berikutnya pada `order_id` yang sama, sementara `berhasil` dan `kedaluwarsa` tetap status akhir. |
| 2026-11-27 | Implementasi halaman Profil Pengajar backend dan frontend (FR29, FR30, UC-20–UC-22): tambah endpoint ubah nama dan ganti password dengan lockout 5 kali/15 menit (`SELECT ... FOR UPDATE` memakai `populate_existing=True`), 3 kode galat baru, dan `/profil`; status FR29–FR30 Selesai (lihat F-PROFIL). |
| 2026-11-27 | Implementasi backend email konfirmasi pembayaran dan endpoint invoice (FR28, FR31, UC-23, UC-24): tambah kolom `metode_pembayaran`, endpoint `GET /api/langganan/invoice/{id_order}`, kode `INVOICE_TIDAK_DITEMUKAN`, dan pengiriman email latar saat status jadi berhasil/kedaluwarsa (lihat F-INVOICE, bagian 5, 10). |
| 2026-11-28 | Implementasi frontend halaman Invoice, Riwayat transaksi di Langganan, dan template email final (FR28, FR31, UC-23, UC-24): tambah `/invoice/:idOrder` dengan cetak/simpan PDF, seksi riwayat transaksi, dan HTML/teks email final; status FR28 dan FR31 Selesai (lihat F-INVOICE, `docs/UI.md`). |
| 2026-11-30 | Tambah halaman publik Kebijakan Privasi (`/kebijakan-privasi`) dan komponen `Footer` bersama pada tata letak publik/terproteksi (tersembunyi saat cetak Invoice, dengan tautan WhatsApp bila `VITE_NOMOR_WA_ADMIN` terisi; lihat `docs/UI.md`). |
| 2026-12-01 | Implementasi Edit Nama Batch backend dan frontend (FR3, UC-25): tambah `PATCH /api/batch/{id_batch}` untuk batch Aktif maupun Selesai, kode `GAGAL_UBAH_NAMA_BATCH`, komponen form sebaris di Beranda dan Halaman Batch, serta penyesuaian pesan batch Selesai (lihat F-BATCH, bagian 10). |
| 2026-12-01 | Implementasi Urutkan Hasil Koreksi frontend (FR14, UC-26): tambah 9 opsi urutan (nama natural Indonesia, skor, kategori, nilai akhir kosong terakhir), header kolom klik di desktop, dan pengumuman pembaca layar; status FR14 Selesai (lihat F-DASHBOARD, `docs/UI.md`). |
| 2026-12-02 | Perapian dokumentasi (tanpa perubahan kode): penomoran ulang menjadi 32 FR tanpa celah dan hapus label persetujuan; selaraskan pembagian peran SPEC/UI/README/STYLE/CLAUDE, ringkas SPEC bagian 11 beserta alasannya, kurangi pengulangan pesan galat dan teks layar di SPEC bagian 9 dan UI.md, serta ringkas changelog bagian 14. |
| 2026-12-04 | Pemasaran dan Kebijakan Privasi dikeluarkan dari FR (halaman pendukung, bukan FR atau UC), total jadi 31 FR, FR28–FR32 menjadi FR27–FR31. |
| 2026-12-05 | Verifikasi email kode 6 angka pada registrasi (FR1): tabel `Verifikasi_Pendaftaran`, `POST /daftar` hanya mengirim kode, endpoint `/verifikasi-email` dan `/kirim-ulang-kode`, 4 kode galat baru, pembersihan oportunistik, halaman `/verifikasi-email` (lihat bagian 5, 6, 10, `docs/UI.md`). |
| 2026-12-06 | Perbaiki inisial nama agar aman terhadap emoji, tolak emoji pada kunci jawaban (`KUNCI_MENGANDUNG_EMOJI`), ganti istilah UI "soal" menjadi "kunci jawaban" (tab Kunci dan Jawaban, pesan galat terkait), dan tambah tombol "Unduh Template Kunci Jawaban" (`Template_Kunci_Jawaban.pdf`) di seksi Kunci Jawaban (FR4–FR7, lihat bagian 9, 10, `docs/UI.md`). |
| 2026-12-06 | Atur Ulang Password memeriksa token saat halaman dibuka, bukan hanya saat Simpan (FR1, F-RESET): endpoint baru `POST /api/auth/periksa-token-reset` (baca saja, tidak mengonsumsi token), keadaan memeriksa dengan spinner di frontend sebelum menampilkan form atau tampilan token tidak sah (lihat bagian 6, 9, 10, `docs/UI.md`). |
| 2026-12-07 | Perbaiki F-RINGKASAN (FR21): `sisa_slot_jawaban` (sebelumnya `sisa_slot_jawaban_per_batch`) kini menjumlahkan sisa slot semua batch Aktif Pengajar (bukan hanya batch Aktif terbaru), agar akun Free dengan beberapa batch Aktif (bekas Pro) menampilkan sisa yang benar (lihat F-RINGKASAN, `docs/UI.md`). |
| 2026-12-10 | Perluas kategori kemiripan menjadi 4 tingkat (ambang 80, 50, 11; jawaban kosong masuk `tidak_mirip`) beserta penyelarasan pita skor judge, dan naikkan batas Pro menjadi 50 kunci jawaban per batch (lihat bagian 2, 4, 5, 7, 9, 10, `docs/UI.md`). |
