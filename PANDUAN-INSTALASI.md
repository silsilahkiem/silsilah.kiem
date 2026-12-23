# Panduan Instalasi — KIEM, Silsilah Keluarga Besar Kiem

Situs ini terdiri dari dua bagian:

| Bagian | Isi | Tempatnya |
|---|---|---|
| **Backend** | `Kode.gs` (diberikan terpisah, tidak ada di ZIP) | Google Apps Script + Google Sheets |
| **Frontend** | Isi ZIP ini: `index.html`, `css/`, `js/`, `assets/` | GitHub → Vercel / GitHub Pages |

Selama `js/config.js` belum diisi, situs berjalan dalam **mode contoh** (data fiktif). Dengan begitu tampilannya bisa dicoba dulu sebelum backend dipasang.

---

## A. Backend (Google Sheets + Apps Script)

1. Buka <https://sheets.google.com> → **Spreadsheet kosong**, beri nama misalnya **Database KIEM**.
2. Menu **Ekstensi → Apps Script**. Ganti nama proyek menjadi `KIEM Silsilah`.
3. Hapus isi `Kode.gs`, tempel **seluruh** isi `Kode.gs` versi terbaru.
4. Isi nomor HP admin di baris paling atas:
   ```js
   const ADMIN_PERTAMA_HP   = '081234567890';   // nomor HP Anda
   const ADMIN_PERTAMA_NAMA = 'Nama Anda';
   ```
5. Simpan (Ctrl+S). Pilih fungsi **`setupAppEnvironment`** → **▶ Jalankan** → **Tinjau izin** → pilih akun → **Lanjutan → Buka (tidak aman) → Izinkan**.
6. Catat dari **Log eksekusi**:
   ```
   🔐 AKUN ADMIN PERTAMA (catat sekarang — PIN hanya tampil sekali)
      Nomor HP : 081234567890
      PIN      : 8 angka
   ```
   Spreadsheet tadi kini berisi sheet Anggota, Akun, Usulan, Arsip, Pengaturan, Log, Galeri, Agenda, Kehadiran, Kabar, AppConfig. Folder **📁 KIEM — Silsilah Keluarga** dibuat di Drive untuk foto.
7. **Terapkan → Deployment baru → ⚙️ Aplikasi web** → Jalankan sebagai **Saya**, akses **Siapa saja** → **Terapkan** → salin URL `/exec`.
8. Uji: buka URL `/exec` di browser → tampil `"message":"API KIEM aktif."`.

> PIN admin hilang → jalankan `resetPinAdminPertama`.
>
> Setiap kali `Kode.gs` diubah: **Terapkan → Kelola deployment → ✏️ → Versi: Versi baru → Terapkan**. Jangan pakai "Deployment baru" lagi, karena URL `/exec` akan berganti.

## B. Frontend

1. Ekstrak ZIP. **Folder hasil ekstrak itulah folder repository**: `index.html` harus terlihat langsung di dalamnya.
2. Buka `js/config.js`, lalu tempel URL `/exec` tadi:
   ```js
   window.APP_CONFIG = { GAS_URL: 'https://script.google.com/macros/s/AKfycb.../exec' };
   ```
3. Unggah ke GitHub lewat terminal **dari folder itu**:
   ```bash
   git init
   git add .
   git commit -m "Situs silsilah KIEM"
   git branch -M main
   git remote add origin https://github.com/USERNAME/silsilah-kiem.git
   git push -u origin main
   ```
4. Sambungkan repository ke **Vercel** (Add New → Project → pilih repo → Deploy). Bisa juga lewat **GitHub Pages** (Settings → Pages → Branch `main` / root).
5. Buka situsnya. Pita kuning "Mode contoh" harus sudah hilang. Masuk dengan nomor HP admin dan PIN dari log.

## C. Mengisi data pertama kali

- Setup sudah membuat satu leluhur bernama **Kiem** (ID `A0001`). Buka **Panel Admin → Anggota → Daftar anggota → Ubah** untuk melengkapi namanya.
- Tambahkan anak-anak leluhur lewat **Panel Admin → Anggota → Tambah anggota**: pilih Ayah dan/atau Ibu. Pasangan yang menikah masuk keluarga cukup diisi di kolom **Pasangan**.
- Untuk data yang banyak, Anda juga bisa mengetik langsung di sheet **Anggota**. Gunakan kolom `ayah_id`, `ibu_id`, `pasangan_id` (berisi ID seperti `A0002`; isi beberapa pasangan dengan dipisah koma). Perubahan muncul di situs paling lambat 10 menit kemudian karena cache.
- Tulis kisah keluarga di **Panel Admin → Konten → Arsip**.

## D. Cara kerja login & usulan

- **Pengunjung tanpa login** hanya melihat nama di pohon dan arsip. Nomor HP, alamat, tanggal lahir, foto, dan catatan hanya terlihat setelah masuk. Kalau ingin pohon pun tertutup, buka **Panel Admin → Sistem → Hak Akses** (atau Pengaturan) dan pilih **"Hanya keluarga yang masuk"**.
- **Anggota keluarga** mendaftar sendiri di halaman **Daftar** dengan nomor HP dan PIN buatannya sendiri. Saat mendaftar mereka menjawab soal hitungan (captcha) yang diperiksa server. Admin menerimanya di **Panel Admin → Sistem → Akun & Pengguna**.
- Admin juga bisa **membuat akun** sendiri atau melakukan **Reset PIN**. PIN baru tampil sekali, lengkap dengan tombol untuk mengirimnya lewat WhatsApp.
- **Usulan data** dari anggota (tambah, perbaiki, hapus) masuk ke **Panel Admin → Persetujuan → Usulan Masuk**. Admin bisa **Setujui**, **Periksa & ubah dulu**, atau **Tolak** dengan alasan. Perubahan yang dibuat admin langsung diterapkan.
- Setelah 5 kali salah PIN, nomor itu dikunci 15 menit. Sesi login berlaku 30 hari.

## D1b. Panel Administrasi (v2.4)

Admin membuka panel lewat tombol **Panel Admin** di kanan atas situs (atau langsung `…/#/admin`). Panel terpisah total dari situs publik: kepala hijau berlabel **Panel Administrasi**, menu di sisi kiri, dan area kerja terang.

| Kelompok | Menu |
|---|---|
| Dashboard | Dashboard Utama: total anggota, keluarga, generasi, usulan, yang menunggu, grafik penambahan anggota (jejak perubahan lengkap ada di Log Aktivitas) |
| Manajemen Keluarga | Data Anggota (daftar + tambah & perbaiki data), Pohon Silsilah, Hubungan Keluarga |
| Manajemen Konten | Galeri, Agenda, Kabar, Arsip Sejarah |
| Persetujuan | Usulan Masuk, Disetujui, Ditolak, Riwayat Persetujuan |
| Sistem | Akun & Pengguna (pendaftaran baru, semua akun, peran admin), Hak Akses, Pengaturan Website, Log Aktivitas |

- Setiap daftar punya **pencarian**, **halaman 1-2-3**, dan tabel yang bisa **diurutkan** dengan mengetuk judul kolom.
- Tombol **Ekspor CSV** mengunduh data halaman itu (bisa dibuka di Excel atau Google Sheets).
- **Formulir anggota** kini terbagi 8 bagian (01 Identitas … 08 Konfirmasi), dengan pesan kesalahan langsung di bawah kolom, pratinjau foto, **Simpan draf** (tersimpan di perangkat), dan konfirmasi sebelum menyimpan.
- Menu bisa **diciutkan** jadi ikon. Di tablet otomatis berupa ikon, di ponsel menjadi laci yang dibuka dengan tombol ☰.
- Halaman admin hanya bisa dibuka akun berperan **admin**. Tamu diarahkan ke halaman Masuk, anggota biasa melihat pesan *Akses ditolak*. Server tetap memeriksa ulang setiap perintah.

## D1f. Foto lama di Google Drive (v2.6.1)

Saat foto anggota, galeri, arsip, kabar, atau foto leluhur **diganti**, atau datanya **dihapus**, foto lama otomatis dipindahkan ke **Sampah** Google Drive. Foto dari usulan yang ditolak, atau yang diganti saat usulan diperbaiki, juga ikut dipindahkan. Google mengosongkan Sampah otomatis setelah 30 hari, dan selama itu foto masih bisa dipulihkan.

Yang **tidak** pernah dipindahkan: foto yang masih dipakai di tempat lain, foto di usulan yang masih menunggu, dan berkas di luar folder foto aplikasi (misalnya foto pribadi Anda di Drive yang ditautkan manual).

Foto yang menumpuk dari sebelum versi ini bisa dibersihkan sekali lewat **Panel Admin → Sistem → Pengaturan Website → Penyimpanan foto di Google Drive → Pindahkan foto tak terpakai ke Sampah**. Unggahan yang umurnya kurang dari 1 jam tidak disentuh.

## D1e. Wewenang rumpun keluarga (v2.6)

Anggota keluarga bisa **langsung menambah, memperbaiki, atau menghapus** data di *rumpun keluarganya sendiri* tanpa menunggu admin. Perubahan untuk cabang keluarga lain tetap menjadi **usulan** yang harus disetujui admin.

**Cara rumpun dihitung (bawaan: 3 generasi).** Dari orang yang terhubung ke akun, naik 2 generasi ke kakek/nenek. Rumpunnya adalah kakek/nenek itu beserta pasangannya, lalu **seluruh keturunannya** beserta pasangan mereka. Contoh: Ifrah Hamim → rumpunnya Kiem Lian Nio (+ Izuma Takezo, Hj. Ibrahim Lamani), Kiem Lan Dio & Alwi, saudara kandung Ifrah, sepupu, dan semua keturunan Kiem Lian Nio. Akun milik menantu memakai rumpun pasangannya.

**Selalu lewat persetujuan admin:**
- leluhur pangkal dan cabang keluarga lain (rumpun tidak pernah lebih luas dari satu cabang utama);
- menghapus data diri sendiri, menghapus orang yang punya akun, atau menghapus leluhur rumpun;
- mengubah orang tua leluhur rumpun, atau memindahkan anggota keluar dari rumpun;
- perbaikan arsip sejarah.

Orang yang masih punya anak di silsilah tetap tidak bisa dihapus oleh siapa pun sebelum anaknya dipindahkan atau dihapus.

**Mengatur:** Panel Admin → Sistem → **Hak Akses → Wewenang rumpun keluarga**: *Tidak aktif*, *2 generasi* (mulai dari orang tua), *3 generasi* (disarankan), atau *4 generasi* (mulai dari buyut). Setiap perubahan langsung tetap tercatat di **Riwayat Persetujuan** (status Disetujui, diproses oleh "nama (rumpun keluarga)") dan di **Log Aktivitas**. Tidak ada kolom baru di spreadsheet; pengaturannya tersimpan sebagai baris `wewenang_anggota` di sheet Pengaturan.

## D1d. Keamanan masuk & verifikasi WhatsApp (v2.5)

**Berlaku otomatis setelah Kode.gs v2.5.0 dipasang:**

- PIN anggota 6–12 angka, **PIN admin 8–12 angka**. Admin yang masih memakai PIN 6 angka tetap bisa masuk, tetapi diarahkan ke **Akun Saya → Ganti PIN**. Panel Administrasi baru terbuka setelah PIN diganti.
- PIN ditolak bila memakai tanggal lahir yang tercatat di silsilah, potongan nomor HP, angka berurutan (123456), atau berulang (121212).
- **Captcha di halaman Masuk** muncul setelah 2 kali salah PIN pada satu nomor, dan untuk semua nomor bila ada 20 percobaan gagal dalam 10 menit.
- Salah PIN 5 kali → nomor dikunci 15 menit.
- **Sesi anggota 30 hari, sesi admin 7 hari.** Ganti PIN, reset PIN, ubah peran, atau nonaktifkan akun langsung mengeluarkan semua perangkat lain.

**Verifikasi WhatsApp (OTP) — opsional, memakai Fonnte (umumnya berbayar):**

1. Daftar di fonnte.com, lalu hubungkan nomor WhatsApp pengirim (sebaiknya nomor khusus keluarga, bukan nomor pribadi).
2. Salin **token** perangkat dari dashboard Fonnte.
3. Buka **Panel Admin → Sistem → Hak Akses → Verifikasi WhatsApp (OTP)**, tempel token, lalu pilih kapan kode diminta: *Saat mendaftar* atau *Saat mendaftar & setiap masuk*. Klik **Simpan pengaturan OTP**.
4. Klik **Kirim pesan uji ke nomor saya** untuk memastikan pesan sampai.

Token disimpan di **Script Properties** (kunci `FONNTE_TOKEN`), tidak di Spreadsheet maupun GitHub, dan panel hanya menampilkannya tersamar. Untuk menghentikan OTP, pilih *Tidak dipakai* atau klik **Hapus token**. Batas bawaan: 1 kode per menit dan 5 kode per jam untuk satu nomor, serta 60 kode per jam untuk seluruh situs, supaya kuota Fonnte tidak terkuras.

**Tetap penting di luar situs:** aktifkan verifikasi 2 langkah di akun Google pemilik Spreadsheet, dan jangan membagikan Spreadsheet atau proyek Apps Script ke orang lain.

## D1c. Usulan Data & Arsip (v2.4)

- Anggota yang sudah masuk membuka **Usulan Data** (menu Akun, atau tombol di Direktori/Arsip). Ada 3 langkah: pilih jenis → isi data → tinjau & kirim.
- Jenis usulan: **Tambah anggota**, **Perbaiki data**, **Usulan hubungan keluarga** (ayah/ibu/pasangan), **Perbaikan informasi sejarah** (isi Arsip), dan **Hapus data ganda**.
- Status: **Menunggu**, **Perlu perbaikan**, **Disetujui**, **Ditolak**. Admin dapat menekan **Minta perbaikan** dengan catatan. Pengusul melihat catatan itu di daftar *Usulan saya*, lalu menekan **Perbaiki usulan** dan mengirim ulang.
- Server menolak hubungan yang mustahil: ayah tercatat perempuan, ibu tercatat laki-laki, orang tua yang ternyata keturunannya sendiri, atau pasangan yang merupakan orang tua/keturunannya. Pemeriksaan ini juga berlaku untuk admin.
- Fitur ini membutuhkan **Kode.gs v2.6.1** (v2.4.1 captcha pendaftaran, v2.5.0 keamanan masuk & OTP, v2.6.0 wewenang rumpun keluarga, v2.6.1 pembersihan foto lama). Tidak ada kolom baru di spreadsheet.

## D2. Galeri, Milad, Agenda & Makam (Beranda)

- **Galeri foto kegiatan** → Panel Admin → Konten → Galeri. Unggah foto, beri judul dan lokasi. Pilih **Pilihan utama** agar tampil lebih dulu. Foto **Khusus keluarga** hanya terlihat setelah masuk (bawaan), foto **Semua pengunjung** terlihat oleh siapa saja. Unggah hanya dengan izin orang-orang di foto.
- **Milad bulan ini** dihitung otomatis dari tanggal lahir anggota yang masih hidup, dalam kalender Masehi, Hijriah, atau Jawa (lengkap dengan weton). Hanya terlihat oleh keluarga yang sudah masuk. Anggota yang tanggal lahirnya hanya berisi tahun tidak ikut tampil.
- **Agenda haul & pertemuan** → Panel Admin → Konten → Agenda. Agenda terdekat tampil di Beranda. Anggota yang sudah masuk menekan **Saya akan hadir**, dan admin melihat daftar namanya di tab Agenda.
- **Makam leluhur** → Panel Admin → Sistem → Pengaturan, bagian bawah. Isi alamat (kartu tersembunyi selama alamat kosong), tautan Google Maps atau koordinat, serta waktu kunjungan & adab ziarah (satu baris satu poin).

## D3. Kabar, riwayat, unduh pohon (versi 2.2)

- **Kabar keluarga** → Panel Admin → Konten → Kabar: kelahiran, pernikahan, berita duka, kabar gembira, pengumuman. Bawaannya khusus keluarga; pilih "Semua pengunjung" bila boleh dilihat umum.
- **Log aktivitas** → Panel Admin → Sistem → Log Aktivitas: siapa mengubah apa dan kapan (diambil dari sheet Log). Usulan yang sudah diproses ada di **Persetujuan → Riwayat Persetujuan**.
- **Unduh/cetak pohon**: di halaman Pohon, tombol paling bawah pada panel kanan. Hasilnya gambar PNG atau cetak/simpan PDF, dengan warna hijau tua atau putih (hemat tinta).
- **Kebijakan Privasi** ada di kaki halaman (`#/privasi`). Pendaftar baru wajib mencentang persetujuan; waktunya tercatat di kolom `setuju_privasi` sheet Akun (kolom ini ditambahkan otomatis). Isi kebijakan adalah templat umum — sesuaikan bila keluarga punya aturan sendiri, dan konsultasikan dengan ahli hukum bila diperlukan.

## E. Keamanan

- Jangan bagikan spreadsheet database dan jangan menambah editor proyek Apps Script sembarangan. Data dan rahasia sesi tersimpan di sana.
- Kunci rahasia sesi dibuat otomatis dan disimpan di **Setelan Proyek → Properti skrip**, bukan di kode. Fungsi `rotasiSecretSesi` mengeluarkan semua orang sekaligus bila diperlukan.
- `js/config.js` hanya berisi URL `/exec`. URL ini memang boleh publik.

## F. Memperbarui situs nanti

**Bila `Kode.gs` ikut berubah** (seperti versi 2.1 dan 2.2):
1. Buka proyek Apps Script, ganti seluruh isi `Kode.gs` dengan versi baru. Isian `ADMIN_PERTAMA_HP` di baris atas boleh dibiarkan seperti milik Anda.
2. Simpan. Sheet baru (Galeri, Agenda, Kehadiran, Kabar) dan kolom baru akan dibuat otomatis saat pertama dipakai. Bila ingin langsung terlihat, jalankan `setupAppEnvironment` sekali lagi — aman, data dan PIN lama tidak berubah.
3. **Terapkan → Kelola deployment → ✏️ → Versi: Versi baru → Terapkan.** URL `/exec` tetap sama.

**Untuk frontend:**

1. Salin file yang berubah ke folder repository. **Jangan timpa `js/config.js`.** Naikkan nomor versi di `js/versi.js`; nama pencipta yang tampil di kaki halaman juga diatur di file ini.
2. Jalankan:
   ```bash
   git add .
   git commit -m "Perbarui situs"
   git push
   ```
3. Buka situs, lalu tekan **Ctrl+Shift+R** (muat ulang paksa).
