# Panduan Penggunaan Aplikasi SIP Posyandu Sesandan

Aplikasi **SIP Posyandu Sesandan** dirancang untuk mendukung pelayanan tumbuh kembang balita di **Poskesdes Sesandan, Tabanan** secara terintegrasi antara **Kader Posyandu** (Meja 1–4) dan **Bidan Desa** (Validasi & Meja 5).

> **Catatan Penyimpanan Data:** Secara default, aplikasi bekerja dalam mode **offline/lokal** menggunakan `AsyncStorage` sehingga data tetap tersimpan permanen meskipun aplikasi ditutup. Saat siap online (Supabase / REST API PHP-MySQL), cukup isi konfigurasi di `src/services/api.js`.

---

## Bagian 1: Panduan untuk Kader Posyandu

### 1. Login ke Akun Kader
1. Buka aplikasi **SIP Posyandu Sesandan**.
2. Pada halaman **Masuk ke Akun**, pilih tab peran **Masuk sebagai Kader**.
3. Masukkan **Username/Email** (contoh demo: `kader_sesandankaja`) dan **Kata Sandi** (`sesandan123`), lalu tekan **Masuk (Kader Posyandu)**.
4. Untuk pengujian cepat tanpa mengetik kredensial, tekan tombol **Demo Kader** pada kotak *Login Cepat*.
5. Sesi login tersimpan otomatis sehingga Anda tidak perlu login ulang saat membuka kembali aplikasi.

### 2. Mendaftarkan Balita Baru (Meja 1)
1. Dari halaman **Beranda**, tekan tombol **Daftarkan Balita**, **atau** buka tab **Balita** di navigasi bawah lalu tekan **Daftarkan Balita Baru**.
2. Lengkapi seluruh kolom bertanda bintang merah (`*`):
   - **Nama Lengkap Balita**
   - **Tanggal Lahir** (ketik angka `DDMMYYYY`, garis miring akan terformat otomatis menjadi `DD/MM/YYYY`)
   - **Jenis Kelamin** (`Laki-laki (L)` atau `Perempuan (P)`)
   - **Nama Orang Tua / Wali**
3. Kolom **Posyandu Terdaftar** terisi dan terkunci otomatis sesuai unit tugas Kader.
4. Tekan **Simpan Data Balita**. Setelah tersimpan, Anda dapat langsung memilih **Catat Kunjungan** atau kembali ke **Data Balita**.

### 3. Mencatat Kunjungan & Penimbangan (Meja 2–4)
1. Tekan tombol bulat **`+` (Catat)** di tengah navigasi bawah, atau tombol **Catat Kunjungan Hari Ini** di Beranda.
2. **Langkah 1 — Kehadiran:**
   - Cari dan pilih nama balita pada kolom **Cari Balita** (jika belum terdaftar, gunakan pintasan **Daftarkan Balita Baru**).
   - Tanggal kunjungan terisi otomatis sesuai jadwal hari ini.
   - Pilih status **Hadir** atau **Tidak Hadir**.
3. **Langkah 2 — Pengukuran Fisik** *(jika Hadir)*:
   - Umur balita dalam bulan dihitung otomatis dari tanggal lahir.
   - Isi **Berat Badan (kg)** dan **Tinggi / Panjang Badan (cm)** *(wajib diisi untuk grafik KMS & pemantauan stunting)*.
   - Isi **Lingkar Kepala (cm)** dan **Lingkar Lengan / LiLA (cm)** sesuai hasil pengukuran.
   - Pilih **Status Imunisasi / Vitamin** yang diterima (mis. *Vitamin A Biru/Merah*, *Imunisasi Lengkap*, *PMT Pemulihan*).
   - Tambahkan **Catatan Kunjungan** dan aktifkan switch **Tandai Rujukan Meja 5** bila balita membutuhkan konsultasi Bidan Desa.
4. Tekan **Simpan Kunjungan**. Status gizi dihitung otomatis dan data langsung muncul di **Beranda**, **Grafik KMS**, serta **Dashboard & Rekap Bidan**.

### 4. Membaca Grafik KMS
1. Buka tab **Grafik** pada navigasi bawah (atau tekan **Lihat Grafik KMS** di Beranda / modal detail balita).
2. Tekan kotak **Pilih Balita** untuk memilih nama balita yang ingin dipantau.
3. Gunakan tab metrik di bawah profil untuk beralih antara **Berat Badan (BB/U)**, **Tinggi (TB/U)**, dan **Lingkar (LiK/LiLA)**.
4. Pahami arti warna pada kurva KMS:
   - **Pita Hijau:** *Gizi Baik (Normal)* sesuai standar Kemenkes RI.
   - **Pita Kuning / Oranye:** *Waspada / Pantau* — perlu edukasi gizi dan pemantauan rutin.
   - **Garis Merah Tipis (BGM):** *Bawah Garis Merah* — segera arahkan orang tua ke Meja 5 (Bidan Desa).
   - **Garis Teal + Titik:** Kurva pertumbuhan aktual balita tiap bulan.
5. **Fitur Interaktif:** Ketuk titik mana saja pada kurva untuk menampilkan ringkasan **Umur (bulan)**, **Tanggal**, **Berat/Tinggi**, dan **Status Gizi** pada bulan tersebut.
6. Gulir ke bawah untuk melihat **Hasil Timbang Terakhir** dan tabel **Riwayat Kunjungan & Penimbangan**.

### 5. Mengecek & Memfilter Data Balita
1. Buka tab **Balita** pada navigasi bawah.
2. Gunakan kolom pencarian untuk mencari berdasarkan nama balita atau nama orang tua.
3. Tekan tombol **Filter** di sebelah kanan kolom pencarian untuk menyaring berdasarkan **Jenis Kelamin** (`L`/`P`) dan **Kelompok Umur** (`0–12`, `13–24`, `25+ bulan`).
4. Ketuk kartu balita untuk melihat detail identitas serta pintasan ke **Grafik KMS** atau **Catat Kunjungan**.

### 6. Logout (Keluar Akun)
1. Buka tab **Akun** di pojok kanan bawah (atau ketuk ikon profil di pojok kanan atas).
2. Periksa informasi akun dan unit Posyandu Anda. Anda juga bisa membuka **Panduan Penggunaan** dari halaman ini.
3. Tekan tombol merah **Keluar dari Akun (Logout)** lalu konfirmasi **Logout**.

---

## Bagian 2: Panduan untuk Bidan Desa

### 1. Login ke Akun Bidan Desa
1. Pada halaman **Masuk ke Akun**, pilih tab peran **Masuk sebagai Bidan**.
2. Masukkan **Username/Email** (contoh demo: `bidan_sesandan`) dan **Kata Sandi** (`sesandan123`), lalu tekan **Masuk (Bidan Desa)**.
3. Atau gunakan tombol cepat **Demo Bidan** untuk langsung masuk ke Dashboard Bidan.

### 2. Memantau Dashboard & Peringatan Balita BGM / Stunting
1. Halaman utama **Dashboard Utama** menampilkan 4 kartu ringkasan real-time: **Total Posyandu**, **Total Kader**, **Total Balita**, dan **Laporan Bulan Ini**.
2. Pantau grafik batang **Kehadiran Balita per Posyandu** (ubah periode lewat tombol dropdown periode).
3. Periksa kartu **Laporan Menunggu Validasi**: setiap laporan bulanan dari hasil pencatatan Kader akan muncul di sini — tekan **Validasi** untuk menyetujui atau **Lihat Semua** untuk membuka halaman Rekap.
4. Gunakan **Panduan Operasional & Aksi Cepat** di bagian bawah untuk mendaftarkan unit Posyandu Banjar baru, mengelola akun Kader, atau melihat standar laporan Kemenkes.
5. Gunakan ikon **Menu (☰)** di kiri atas untuk membuka **Drawer Navigasi** atau gunakan **Navigasi Bawah** (*Beranda*, *Pengguna*, *Rekap*, *Balita*, *Akun*).

### 3. Memakai Tabel & Filter Data Responsif
1. Pada halaman **Kelola Pengguna** dan **Rekap & Laporan**, komponen **Tabel & Filter** otomatis menyesuaikan ukuran layar:
   - Di layar **HP**, data tampil sebagai **Daftar Kartu (Card List)** agar mudah dibaca tanpa terpotong.
   - Di layar **Tablet** (atau dengan menekan ikon ubah tampilan di kanan filter), data tampil sebagai **Tabel Horizontal** yang dapat digeser ke samping.
2. Gunakan kolom pencarian, dropdown filter (*Peran*, *Posyandu*, *Bulan*, *Tahun*), tombol **Reset**, serta navigasi halaman (**Sebelumnya / Selanjutnya**) untuk menelusuri data.

### 4. Melihat, Memvalidasi & Mengekspor Rekap Laporan Bulanan
1. Buka tab **Rekap** pada navigasi bawah (atau menu **Rekap dan Laporan** di Drawer).
2. Pilih filter **Posyandu Banjar**, **Bulan Pelayanan**, dan **Tahun**, lalu tekan **Terapkan Filter**.
3. Periksa 3 metrik kehadiran (*Balita Ditimbang*, *Hadir Penimbangan + % Partisipasi*, *Tidak Hadir*) serta daftar **Data Pengukuran & Antropometri** (lengkap dengan indikator status gizi seperti *Gizi Baik*, *Waspada/Pantau*, *BGM*, atau *Stunting*).
4. Pada panel **Status Laporan Bulanan**:
   - Tekan **Validasi Rekap** untuk menyetujui data bulanan.
   - Tekan **Simpan sebagai Final** untuk mengunci status laporan menjadi *Final*.
   - Tekan **Ekspor / Bagikan Laporan** untuk membagikan rekap terformat (siap dicetak/disimpan sebagai laporan PDF/CSV).
   - Tekan **Bagikan Format e-PPGBM** pada kotak *Integrasi e-PPGBM* untuk menyalin/membagikan data siap input ke sistem e-PPGBM Kemenkes RI.

### 5. Mengelola Akun Pengguna (Kader & Bidan)
1. Buka tab **Pengguna** di navigasi bawah.
2. Pantau ringkasan jumlah akun (*Total Pengguna*, *Kader Posyandu*, *Bidan & Nakes*, *Status Aktif*).
3. **Menambah Akun Baru:** Tekan **+ Tambah Pengguna Baru**, isi Nama Lengkap, Username, Kata Sandi, Peran (*Kader Posyandu* atau *Bidan Desa*), serta Unit Posyandu Banjar (khusus Kader), lalu tekan **Simpan Pengguna**.
4. **Mengubah Akun:** Tekan tombol **Edit** pada kartu/baris pengguna untuk memperbarui nama, peran, unit posyandu, atau kata sandi.
5. **Aktivasi / Nonaktifkan Akun:** Tekan tombol **Nonaktifkan** (atau **Aktifkan**) untuk mengatur hak akses login pengguna. Akun berstatus *Nonaktif* tidak dapat login sebelum diaktifkan kembali.
6. Tekan **Ekspor Data** untuk membagikan daftar pengguna terdaftar.

### 6. Logout (Keluar Akun)
1. Buka tab **Akun** di navigasi bawah (atau tekan ikon keluar di bagian bawah **Drawer Menu ☰**).
2. Tekan **Keluar dari Akun (Logout)** dan konfirmasi untuk mengakhiri sesi Bidan Desa secara aman.
