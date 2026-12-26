# StrukPro — Aplikasi Web Struk Thermal 58mm & 80mm

Aplikasi web profesional dan gratis untuk membuat, mengedit, menyimpan secara lokal, mengunduh PDF, serta mencetak struk transaksi menggunakan printer thermal **58mm** dan **80mm** (Bluetooth, USB, maupun jaringan/LAN).

Seluruh data pengunjung disimpan secara lokal di browser perangkat masing-masing (`localStorage`). Tidak ada database, tidak ada login, dan tidak ada data pribadi yang dikirim ke server publik.

---

## Fitur Utama

- **Form Transaksi Lengkap**: Nama toko, alamat toko, nama pelanggan (default `"Individu"`), nomor transaksi otomatis, nominal, biaya admin (dengan tombol cepat), total pembayaran otomatis (`nominal + biaya admin`), metode pembayaran (`M-Banking`, `Pulsa`, `E-Wallet`), status transaksi, tanggal, jam, dan keterangan.
- **Konfirmasi Verifikasi Sah**: Status `Terverifikasi` hanya dapat dipilih setelah operator mengonfirmasi secara eksplisit bahwa dana telah benar-benar diterima secara sah melalui mutasi atau sistem resmi.
- **Pratinjau Real-Time**: Desain kertas struk thermal minimalis dengan pilihan lebar **58mm** dan **80mm**.
- **Cetak Fleksibel**:
  - **Cetak Sistem & Jaringan (LAN/WiFi)** via `@media print` dengan ukuran kertas dinamis `58mm` / `80mm`.
  - **Bluetooth Langsung (Web Bluetooth BLE)** dengan perintah binary ESC/POS.
  - **USB Langsung (WebUSB)** dengan perintah binary ESC/POS.
  - **Bridge Jaringan Lokal** (opsional jika Anda menjalankan server cetak lokal sendiri).
- **Unduh PDF Asli**: Menghasilkan file PDF presisi ukuran `58mm` atau `80mm` langsung di browser menggunakan `jsPDF`.
- **Riwayat, Pencarian & Cadangan**: Cari dan filter transaksi lokal, edit, cetak ulang, serta ekspor/impor file cadangan JSON.
- **Salin Teks Struk**: Format rapi untuk langsung ditempel ke WhatsApp atau pesan pelanggan.

---

## Panduan Instalasi Lokal

1. Pastikan **Node.js versi 18+** sudah terpasang.
2. Jalankan perintah berikut di terminal pada folder proyek:
   ```bash
   npm install
   npm run dev
   ```
3. Untuk membangun berkas statis siap publikasi ke folder `dist/`:
   ```bash
   npm run build
   ```

---

## Panduan Publikasi Website Gratis & Mendapatkan Link Publik

### Opsi 1: Netlify Drop (Paling Mudah)
1. Jalankan `npm run build` untuk membuat folder `dist/`.
2. Buka [https://app.netlify.com](https://app.netlify.com) dan masuk dengan akun gratis.
3. Pilih menu **Sites** lalu tarik dan lepas (drag-and-drop) folder `dist/` ke area upload.
4. Netlify akan langsung memberikan satu URL publik permanen (mis. `https://nama-toko-anda.netlify.app`) yang dapat dibuka siapa saja tanpa login.

### Opsi 2: GitHub Pages
1. Unggah proyek ini ke repositori publik GitHub.
2. Pastikan konfigurasi `base: './'` ditambahkan di `vite.config.ts` apabila website akan diakses lewat subfolder (`username.github.io/nama-repo/`).
3. Aktifkan **Settings → Pages** pada repositori menggunakan GitHub Actions untuk menjalankan `npm run build` dan menerbitkan folder `dist/`.
4. Link publik otomatis tersedia di `https://username.github.io/nama-repo/`.

---

## Panduan Penggunaan Printer Thermal

- **Printer Bluetooth (HP Android / Laptop)**:
  - Untuk printer BLE modern, gunakan Google Chrome / Microsoft Edge → tab **Printer** → **Bluetooth Langsung (BLE)** → **Pilih Printer Bluetooth**.
  - Untuk printer Bluetooth Classic di Android, pasangkan printer di pengaturan Bluetooth HP lalu gunakan mode **Cetak Sistem & Jaringan** bersama layanan cetak **RawBT**.
- **Printer USB**:
  - Gunakan mode **USB Langsung (WebUSB)** di Chrome/Edge, atau instal driver resmi printer lalu pilih mode **Cetak Sistem & Jaringan**.
- **Printer Jaringan LAN / WiFi**:
  - Tambahkan printer melalui pengaturan sistem operasi (Windows/macOS/Android), lalu cetak lewat **Cetak Sistem & Jaringan**.
  - Saat dialog cetak browser muncul, atur **Margin = None**, **Skala = 100%**, dan nonaktifkan **Headers and footers**.
