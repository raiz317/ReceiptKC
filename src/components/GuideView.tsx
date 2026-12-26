import { BookOpen, Globe, Lock, Printer, ShieldCheck } from 'lucide-react';

export function GuideView() {
  return (
    <section className="space-y-8 max-w-4xl" aria-labelledby="guide-heading">
      <div>
        <h1 id="guide-heading" className="text-2xl font-bold tracking-tight text-slate-900">
          Panduan Instalasi, Publikasi &amp; Penggunaan Printer
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Aplikasi ini dirancang 100% berjalan di browser (tanpa database, tanpa login, tanpa biaya server). Ikuti panduan ringkas berikut untuk memublikasikan website ke satu link publik gratis dan mulai mencetak struk.
        </p>
      </div>

      {/* 1. Publikasi Netlify */}
      <article className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
            <Globe className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            01. Cara Publikasi Website Gratis &amp; Mendapatkan Link Publik
          </h2>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <div>
            <h3 className="font-semibold text-slate-900">
              Opsi A: Netlify (Paling Mudah &amp; Cepat)
            </h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5">
              <li>
                Siapkan folder hasil build website (<code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">dist/</code>) dengan menjalankan perintah{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">npm run build</code> di komputer Anda.
              </li>
              <li>
                Buka situs <strong>app.netlify.com</strong> dan buat akun gratis (bisa login menggunakan email atau GitHub).
              </li>
              <li>
                Masuk ke menu <strong>Sites</strong> lalu tarik &amp; lepas (drag-and-drop) folder{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">dist</code> ke halaman upload Netlify Drop.
              </li>
              <li>
                Dalam beberapa detik, Netlify akan memberikan <strong>satu link publik permanen</strong> (contoh:{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">https://strukpro-anda.netlify.app</code>) yang dapat dibuka siapa saja tanpa login.
              </li>
              <li>
                Anda bisa mengganti nama subdomain melalui menu <strong>Site configuration &rarr; Change site name</strong>.
              </li>
            </ol>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h3 className="font-semibold text-slate-900">
              Opsi B: GitHub Pages (Gratis Permanen)
            </h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5">
              <li>
                Unggah seluruh kode aplikasi ke repositori baru di GitHub (atur visibilitas ke <strong>Public</strong> agar gratis).
              </li>
              <li>
                Tambahkan pengaturan <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">base: &apos;./&apos;</code> di file konfigurasi Vite jika menggunakan alamat subfolder repositori.
              </li>
              <li>
                Buka tab <strong>Settings &rarr; Pages</strong> pada repositori Anda, lalu pilih sumber publikasi <strong>GitHub Actions</strong> atau branch hasil build.
              </li>
              <li>
                Setelah proses selesai, link publik Anda otomatis aktif di{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">https://username.github.io/nama-repo/</code>.
              </li>
            </ol>
          </div>
        </div>
      </article>

      {/* 2. Instalasi Lokal */}
      <article className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <BookOpen className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            02. Cara Instalasi di Komputer Sendiri
          </h2>
        </div>

        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
          <li>
            Pastikan komputer sudah terpasang <strong>Node.js versi 18 atau lebih baru</strong>.
          </li>
          <li>
            Ekstrak atau clone folder aplikasi, lalu buka terminal di dalam folder tersebut.
          </li>
          <li>
            Jalankan <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">npm install</code> untuk mengunduh paket yang diperlukan.
          </li>
          <li>
            Jalankan <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">npm run dev</code> untuk mencoba aplikasi di browser, atau{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">npm run build</code> untuk menghasilkan folder siap publikasi (<code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">dist/</code>).
          </li>
        </ol>
      </article>

      {/* 3. Penggunaan Printer Thermal */}
      <article className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Printer className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            03. Cara Menggunakan Printer Thermal 58mm &amp; 80mm
          </h2>
        </div>

        <div className="divide-y divide-slate-200 text-sm leading-relaxed text-slate-700">
          <div className="pb-4">
            <h3 className="font-semibold text-slate-900">
              Printer Bluetooth (HP Android &amp; Laptop)
            </h3>
            <p className="mt-1">
              Untuk printer thermal <strong>Bluetooth Low Energy (BLE)</strong>, gunakan Google Chrome atau Microsoft Edge, buka tab <strong>Printer</strong>, pilih <strong>Bluetooth Langsung (BLE)</strong>, lalu klik <strong>Pilih Printer Bluetooth</strong>. Untuk printer Bluetooth Classic lama di HP Android (seperti EPPOS / ZJ-5802 / Panda), pasangkan printer di menu Bluetooth HP, lalu gunakan mode <strong>Cetak Sistem</strong> dan arahkan cetak ke layanan cetak RawBT atau plugin printer bawaan.
            </p>
          </div>

          <div className="py-4">
            <h3 className="font-semibold text-slate-900">
              Printer USB (Komputer Windows / macOS / ChromeOS)
            </h3>
            <p className="mt-1">
              Anda dapat memilih mode <strong>USB Langsung (WebUSB)</strong> di Chrome/Edge untuk mencetak cepat ESC/POS tanpa dialog. Jika driver resmi printer sudah terpasang di komputer, mode <strong>Cetak Sistem &amp; Jaringan</strong> adalah cara paling universal: pastikan di jendela cetak browser, <strong>Margin</strong> diset ke <strong>None (Tidak ada)</strong>, skala <strong>100%</strong>, dan matikan <strong>Headers and footers</strong>.
            </p>
          </div>

          <div className="pt-4">
            <h3 className="font-semibold text-slate-900">
              Printer Jaringan LAN / WiFi &amp; Unduh PDF
            </h3>
            <p className="mt-1">
              Tambahkan printer LAN/WiFi melalui pengaturan printer perangkat (Windows/macOS/Android) lalu cetak lewat mode <strong>Cetak Sistem &amp; Jaringan</strong>. Untuk kirim bukti pembayaran digital atau cetak di perangkat lain (termasuk iPhone/iPad), gunakan tombol <strong>Unduh PDF</strong> yang otomatis menyesuaikan ukuran presisi 58mm atau 80mm, atau tombol <strong>Salin Teks</strong> untuk ditempel langsung ke WhatsApp.
            </p>
          </div>
        </div>
      </article>

      {/* 4. Privasi & Verifikasi */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Lock className="h-4.5 w-4.5 text-teal-700" />
            <h2 className="text-base font-semibold">Privasi Data Lokal</h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            Seluruh transaksi, nama toko, pelanggan, dan riwayat hanya tersimpan di <strong>localStorage</strong> perangkat Anda masing-masing. Pengunjung lain yang membuka link publik yang sama tidak dapat melihat data Anda. Gunakan fitur <strong>Cadangkan</strong> di tab Riwayat jika ingin memindahkan data ke perangkat baru atau sebelum membersihkan cache browser.
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 text-slate-900">
            <ShieldCheck className="h-4.5 w-4.5 text-teal-700" />
            <h2 className="text-base font-semibold">Aturan Verifikasi Sah</h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            Untuk menjaga keaslian bukti transaksi, status <strong>Terverifikasi</strong> tidak bisa langsung dipilih tanpa melalui konfirmasi eksplisit dari operator bahwa dana benar-benar sudah diterima dan dicek secara sah melalui mutasi bank atau aplikasi resmi.
          </p>
        </article>
      </div>
    </section>
  );
}
