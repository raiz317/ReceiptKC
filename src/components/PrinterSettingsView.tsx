import {
  Bluetooth,
  Check,
  Printer,
  Save,
  Usb,
  Wifi,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  PaperSize,
  PrinterConfig,
  PrinterConnectionMode,
  StoreSettings,
} from '../types/receipt';
import {
  connectBluetoothPrinter,
  connectUsbPrinter,
  detectPrinterCapabilities,
  disconnectCachedPrinters,
} from '../utils/escpos';
import { formatNumberInput, parseNumberInput } from '../utils/format';

interface PrinterSettingsViewProps {
  settings: StoreSettings;
  printerConfig: PrinterConfig;
  onSaveSettings: (next: StoreSettings) => void;
  onSavePrinterConfig: (next: PrinterConfig) => void;
  onTestPrint: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const CONNECTION_OPTIONS: Array<{
  mode: PrinterConnectionMode;
  title: string;
  subtitle: string;
  icon: typeof Printer;
}> = [
  {
    mode: 'system',
    title: 'Cetak Sistem & Jaringan',
    subtitle: 'Cocok untuk semua perangkat, printer LAN/WiFi, Bluetooth OS, dan RawBT.',
    icon: Printer,
  },
  {
    mode: 'bluetooth',
    title: 'Bluetooth Langsung (BLE)',
    subtitle: 'Kirim perintah ESC/POS langsung dari Chrome / Edge ke printer Bluetooth BLE.',
    icon: Bluetooth,
  },
  {
    mode: 'usb',
    title: 'USB Langsung (WebUSB)',
    subtitle: 'Hubungkan printer thermal USB langsung dari Chrome / Edge desktop atau Android.',
    icon: Usb,
  },
  {
    mode: 'network',
    title: 'Bridge Jaringan Lokal',
    subtitle: 'Kirim payload ESC/POS ke server cetak lokal (IP LAN/WiFi milik Anda sendiri).',
    icon: Wifi,
  },
];

export function PrinterSettingsView({
  settings,
  printerConfig,
  onSaveSettings,
  onSavePrinterConfig,
  onTestPrint,
  onNotify,
}: PrinterSettingsViewProps) {
  const [draftSettings, setDraftSettings] = useState<StoreSettings>(settings);
  const [draftPrinter, setDraftPrinter] = useState<PrinterConfig>(printerConfig);
  const [connecting, setConnecting] = useState(false);

  const capabilities = useMemo(() => detectPrinterCapabilities(), []);

  const handleSaveAll = () => {
    onSaveSettings(draftSettings);
    onSavePrinterConfig(draftPrinter);
    onNotify('success', 'Pengaturan toko dan printer berhasil disimpan di perangkat ini.');
  };

  const handleSelectMode = (mode: PrinterConnectionMode) => {
    const next = { ...draftPrinter, mode };
    setDraftPrinter(next);
    onSavePrinterConfig(next);
  };

  const handleConnectBluetooth = async () => {
    setConnecting(true);
    try {
      const name = await connectBluetoothPrinter();
      const next: PrinterConfig = {
        ...draftPrinter,
        mode: 'bluetooth',
        lastDeviceName: name,
      };
      setDraftPrinter(next);
      onSavePrinterConfig(next);
      onNotify('success', `Printer Bluetooth terhubung: ${name}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal menghubungkan printer Bluetooth.';
      onNotify('error', message);
    } finally {
      setConnecting(false);
    }
  };

  const handleConnectUsb = async () => {
    setConnecting(true);
    try {
      const name = await connectUsbPrinter();
      const next: PrinterConfig = {
        ...draftPrinter,
        mode: 'usb',
        lastDeviceName: name,
      };
      setDraftPrinter(next);
      onSavePrinterConfig(next);
      onNotify('success', `Printer USB terhubung: ${name}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghubungkan printer USB.';
      onNotify('error', message);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = () => {
    disconnectCachedPrinters();
    const next = { ...draftPrinter, lastDeviceName: '' };
    setDraftPrinter(next);
    onSavePrinterConfig(next);
    onNotify('info', 'Koneksi perangkat cetak langsung telah diputuskan.');
  };

  return (
    <section className="space-y-6" aria-labelledby="printer-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 id="printer-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            Pengaturan Printer & Toko
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pilih metode koneksi printer thermal 58mm atau 80mm dan simpan profil toko default di perangkat Anda.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTestPrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4" />
            Tes Cetak
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="h-4 w-4" />
            Simpan Pengaturan
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Koneksi Printer */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              01. Metode Koneksi Printer
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Dukungan browser ini: Cetak Sistem ({capabilities.systemPrint ? 'Tersedia' : 'Tidak'}) · Bluetooth BLE ({capabilities.bluetooth ? 'Didukung' : 'Tidak didukung'}) · WebUSB ({capabilities.usb ? 'Didukung' : 'Tidak didukung'})
            </p>
          </div>

          <div className="space-y-2.5">
            {CONNECTION_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = draftPrinter.mode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => handleSelectMode(opt.mode)}
                  className={`flex w-full items-start gap-3.5 rounded-lg border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-teal-700 bg-teal-50/50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                      selected ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{opt.title}</span>
                      {selected && <Check className="h-4 w-4 text-teal-700 shrink-0" />}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {opt.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {draftPrinter.mode === 'bluetooth' && (
            <div className="space-y-3 border-t border-slate-200 pt-4">
              <p className="text-xs text-slate-600">
                Pastikan printer thermal Bluetooth dalam keadaan menyala. Sebagian printer Bluetooth Classic lama di Android lebih stabil menggunakan mode Cetak Sistem + aplikasi RawBT.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={connecting || !capabilities.bluetooth}
                  onClick={handleConnectBluetooth}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 transition-colors"
                >
                  <Bluetooth className="h-4 w-4" />
                  {connecting ? 'Mencari...' : 'Pilih Printer Bluetooth'}
                </button>
                {draftPrinter.lastDeviceName && (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Putuskan ({draftPrinter.lastDeviceName})
                  </button>
                )}
              </div>
            </div>
          )}

          {draftPrinter.mode === 'usb' && (
            <div className="space-y-3 border-t border-slate-200 pt-4">
              <p className="text-xs text-slate-600">
                Colokkan kabel USB printer thermal ke komputer atau adaptor OTG HP, lalu pilih perangkat pada jendela browser.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={connecting || !capabilities.usb}
                  onClick={handleConnectUsb}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 transition-colors"
                >
                  <Usb className="h-4 w-4" />
                  {connecting ? 'Menghubungkan...' : 'Pilih Printer USB'}
                </button>
                {draftPrinter.lastDeviceName && (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Putuskan ({draftPrinter.lastDeviceName})
                  </button>
                )}
              </div>
            </div>
          )}

          {draftPrinter.mode === 'network' && (
            <div className="space-y-2 border-t border-slate-200 pt-4">
              <label
                htmlFor="network-endpoint"
                className="block text-sm font-medium text-slate-700"
              >
                URL Server Cetak Lokal (Opsional)
              </label>
              <input
                id="network-endpoint"
                type="url"
                value={draftPrinter.networkEndpoint}
                onChange={(e) =>
                  setDraftPrinter({ ...draftPrinter, networkEndpoint: e.target.value })
                }
                placeholder="http://192.168.1.50:9100/print"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
              <p className="text-xs leading-relaxed text-slate-500">
                Browser tidak dapat membuka socket TCP port 9100 secara langsung karena alasan keamanan. Jika printer LAN/WiFi sudah terpasang di Windows/macOS/Android, cukup pilih mode <strong>Cetak Sistem &amp; Jaringan</strong>.
              </p>
            </div>
          )}
        </div>

        {/* Profil Toko Default */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              02. Profil Toko & Kertas Default
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Nilai ini akan otomatis mengisi form transaksi baru agar kerja kasir lebih cepat.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="def-store-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                Nama Toko / Usaha
              </label>
              <input
                id="def-store-name"
                type="text"
                value={draftSettings.storeName}
                onChange={(e) => setDraftSettings({ ...draftSettings, storeName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="def-store-addr" className="block text-sm font-medium text-slate-700 mb-1.5">
                Alamat Toko
              </label>
              <input
                id="def-store-addr"
                type="text"
                value={draftSettings.storeAddress}
                onChange={(e) => setDraftSettings({ ...draftSettings, storeAddress: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="def-store-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                  No. Telepon / WhatsApp
                </label>
                <input
                  id="def-store-phone"
                  type="text"
                  value={draftSettings.storePhone}
                  onChange={(e) => setDraftSettings({ ...draftSettings, storePhone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="def-admin-fee" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Biaya Admin Default (Rp)
                </label>
                <input
                  id="def-admin-fee"
                  type="text"
                  inputMode="numeric"
                  value={formatNumberInput(draftSettings.defaultAdminFee)}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      defaultAdminFee: parseNumberInput(e.target.value),
                    })
                  }
                  placeholder="0"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="def-footer" className="block text-sm font-medium text-slate-700 mb-1.5">
                Pesan Footer Struk
              </label>
              <input
                id="def-footer"
                type="text"
                value={draftSettings.footerMessage}
                onChange={(e) => setDraftSettings({ ...draftSettings, footerMessage: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-200 pt-4">
              <div>
                <span className="block text-sm font-medium text-slate-700 mb-1.5">
                  Ukuran Kertas Default
                </span>
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {(['58mm', '80mm'] as PaperSize[]).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setDraftSettings({ ...draftSettings, defaultPaperSize: size })}
                      className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                        draftSettings.defaultPaperSize === size
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="def-feed-lines" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Baris Umpan Kertas (ESC/POS)
                </label>
                <select
                  id="def-feed-lines"
                  value={draftSettings.feedLines}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      feedLines: Number.parseInt(e.target.value, 10),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value={2}>2 baris (hemat kertas)</option>
                  <option value={3}>3 baris</option>
                  <option value={4}>4 baris (rekomendasi)</option>
                  <option value={6}>6 baris (ruang sobek lebar)</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={draftSettings.showStoreAddress}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, showStoreAddress: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                Tampilkan alamat toko pada struk
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={draftSettings.showVerificationTime}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      showVerificationTime: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                Cetak jam konfirmasi sah pada transaksi Terverifikasi
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={draftSettings.autoCut}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, autoCut: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                Kirim perintah potong otomatis (jika printer mendukung auto-cutter)
              </label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
