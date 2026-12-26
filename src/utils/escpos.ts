import type { PaperSize, StoreSettings, Transaction } from '../types/receipt';
import {
  formatIndonesianDate,
  formatRupiah,
  formatVerificationTimestamp,
  getCharsPerLine,
  sanitizeThermalText,
} from './format';

// Standard ESC/POS command constants
const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

const CMD_INIT = [ESC, 0x40];
const CMD_ALIGN_LEFT = [ESC, 0x61, 0x00];
const CMD_ALIGN_CENTER = [ESC, 0x61, 0x01];
const CMD_BOLD_ON = [ESC, 0x45, 0x01];
const CMD_BOLD_OFF = [ESC, 0x45, 0x00];
const CMD_DOUBLE_SIZE = [GS, 0x21, 0x11];
const CMD_NORMAL_SIZE = [GS, 0x21, 0x00];
const CMD_CUT_PARTIAL = [GS, 0x56, 0x41, 0x03];

// Common BLE GATT thermal printer service/characteristic UUIDs
const BLE_SERVICE_UUIDS = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000fee7-0000-1000-8000-00805f9b34fb',
  '0000ae30-0000-1000-8000-00805f9b34fb',
];

function encodeLine(text: string): number[] {
  const clean = sanitizeThermalText(text);
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    bytes.push(clean.charCodeAt(i) & 0x7f);
  }
  bytes.push(LF);
  return bytes;
}

function twoCol(label: string, value: string, width: number): string {
  const l = sanitizeThermalText(label).trim();
  const r = sanitizeThermalText(value).trim();
  if (l.length + r.length + 1 <= width) {
    return l + ' '.repeat(width - l.length - r.length) + r;
  }
  const maxL = Math.max(4, width - r.length - 1);
  return l.slice(0, maxL) + ' ' + r;
}

function wrapText(text: string, width: number): string[] {
  const clean = sanitizeThermalText(text).trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if (!line) {
      line = w.length > width ? w.slice(0, width) : w;
    } else if (line.length + 1 + w.length <= width) {
      line += ' ' + w;
    } else {
      lines.push(line);
      line = w.length > width ? w.slice(0, width) : w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function buildEscPosBytes(
  tx: Transaction,
  paperSize: PaperSize,
  settings?: Pick<StoreSettings, 'showStoreAddress' | 'showVerificationTime' | 'autoCut' | 'feedLines'>
): Uint8Array {
  const width = getCharsPerLine(paperSize);
  const dashed = '-'.repeat(width);
  const doubleDash = '='.repeat(width);
  const out: number[] = [];

  out.push(...CMD_INIT);

  // Store Header
  out.push(...CMD_ALIGN_CENTER);
  out.push(...CMD_BOLD_ON);
  out.push(...CMD_DOUBLE_SIZE);
  const headerMaxWidth = Math.max(12, Math.floor(width / 2));
  const storeTitle = tx.storeName.trim() || 'STRUK TRANSAKSI';
  for (const l of wrapText(storeTitle.toUpperCase(), headerMaxWidth)) {
    out.push(...encodeLine(l));
  }
  out.push(...CMD_NORMAL_SIZE);
  out.push(...CMD_BOLD_OFF);

  if (settings?.showStoreAddress !== false && tx.storeAddress.trim()) {
    for (const l of wrapText(tx.storeAddress, width)) {
      out.push(...encodeLine(l));
    }
  }
  if (tx.storePhone.trim()) {
    out.push(...encodeLine(`Telp/WA: ${tx.storePhone.trim()}`));
  }

  out.push(...CMD_ALIGN_LEFT);
  out.push(...encodeLine(doubleDash));
  out.push(...CMD_ALIGN_CENTER);
  out.push(...CMD_BOLD_ON);
  out.push(...encodeLine('BUKTI TRANSAKSI'));
  out.push(...CMD_BOLD_OFF);
  out.push(...CMD_ALIGN_LEFT);
  out.push(...encodeLine(dashed));

  // Metadata
  out.push(...encodeLine(twoCol('No. Transaksi', tx.transactionNumber, width)));
  out.push(...encodeLine(twoCol('Tanggal', formatIndonesianDate(tx.date), width)));
  out.push(...encodeLine(twoCol('Jam', `${tx.time} WIB`, width)));
  out.push(...encodeLine(twoCol('Pelanggan', tx.customerName.trim() || 'Individu', width)));
  out.push(...encodeLine(twoCol('Metode', tx.paymentMethod, width)));
  if (tx.paymentDetail.trim()) {
    out.push(...encodeLine(twoCol('Tujuan/Ket.', tx.paymentDetail.trim(), width)));
  }
  out.push(...CMD_BOLD_ON);
  out.push(...encodeLine(twoCol('Status', tx.status.toUpperCase(), width)));
  out.push(...CMD_BOLD_OFF);

  if (
    tx.status === 'Terverifikasi' &&
    tx.verifiedConfirmed &&
    settings?.showVerificationTime !== false &&
    tx.verifiedAt
  ) {
    out.push(...encodeLine(twoCol('Konfirmasi', formatVerificationTimestamp(tx.verifiedAt), width)));
  }

  out.push(...encodeLine(dashed));

  // Totals
  out.push(...encodeLine(twoCol('Nominal', formatRupiah(tx.amount), width)));
  out.push(...encodeLine(twoCol('Biaya Admin', formatRupiah(tx.adminFee), width)));
  out.push(...encodeLine(dashed));
  out.push(...CMD_BOLD_ON);
  out.push(...encodeLine(twoCol('TOTAL BAYAR', formatRupiah(tx.amount + tx.adminFee), width)));
  out.push(...CMD_BOLD_OFF);
  out.push(...encodeLine(doubleDash));

  if (tx.notes.trim()) {
    out.push(...encodeLine('Keterangan:'));
    for (const l of wrapText(tx.notes, width)) {
      out.push(...encodeLine(l));
    }
    out.push(...encodeLine(dashed));
  }

  if (tx.status === 'Terverifikasi' && tx.verifiedNote?.trim()) {
    out.push(...encodeLine('Ref. Verifikasi:'));
    for (const l of wrapText(tx.verifiedNote, width)) {
      out.push(...encodeLine(l));
    }
    out.push(...encodeLine(dashed));
  }

  // Footer
  out.push(...CMD_ALIGN_CENTER);
  const footer = tx.footerMessage.trim() || 'Terima kasih atas transaksi Anda.';
  for (const l of wrapText(footer, width)) {
    out.push(...encodeLine(l));
  }
  out.push(...encodeLine('Simpan struk sebagai bukti sah'));

  // Feed & Cut
  const feedCount = Math.min(8, Math.max(2, settings?.feedLines ?? 4));
  for (let i = 0; i < feedCount; i++) {
    out.push(LF);
  }
  if (settings?.autoCut !== false) {
    out.push(...CMD_CUT_PARTIAL);
  }

  return new Uint8Array(out);
}

// Browser capability checks
export interface PrinterCapabilities {
  bluetooth: boolean;
  usb: boolean;
  systemPrint: boolean;
}

export function detectPrinterCapabilities(): PrinterCapabilities {
  if (typeof navigator === 'undefined') {
    return { bluetooth: false, usb: false, systemPrint: false };
  }
  const nav = navigator as unknown as {
    bluetooth?: unknown;
    usb?: unknown;
  };
  return {
    bluetooth: Boolean(nav.bluetooth),
    usb: Boolean(nav.usb),
    systemPrint: typeof window !== 'undefined' && typeof window.print === 'function',
  };
}

// Minimal runtime types for Web Bluetooth & WebUSB so TypeScript compiles cleanly everywhere
interface BleCharacteristicLike {
  properties: { write?: boolean; writeWithoutResponse?: boolean };
  writeValueWithoutResponse?: (value: BufferSource) => Promise<void>;
  writeValue: (value: BufferSource) => Promise<void>;
}

interface BleServiceLike {
  getCharacteristics: () => Promise<BleCharacteristicLike[]>;
}

interface BleServerLike {
  connected: boolean;
  connect: () => Promise<BleServerLike>;
  getPrimaryService: (uuid: string) => Promise<BleServiceLike>;
  getPrimaryServices?: () => Promise<BleServiceLike[]>;
}

interface BleDeviceLike {
  name?: string;
  gatt?: BleServerLike;
}

interface UsbEndpointLike {
  direction: string;
  type: string;
  endpointNumber: number;
}

interface UsbInterfaceLike {
  interfaceNumber: number;
  alternates: Array<{ endpoints: UsbEndpointLike[] }>;
}

interface UsbDeviceLike {
  productName?: string;
  configuration?: { interfaces: UsbInterfaceLike[] };
  open: () => Promise<void>;
  selectConfiguration: (num: number) => Promise<void>;
  claimInterface: (num: number) => Promise<void>;
  transferOut: (endpointNumber: number, data: BufferSource) => Promise<unknown>;
  close: () => Promise<void>;
}

let cachedBleDevice: BleDeviceLike | null = null;
let cachedUsbDevice: UsbDeviceLike | null = null;

export async function connectBluetoothPrinter(): Promise<string> {
  const nav = navigator as unknown as {
    bluetooth?: {
      requestDevice: (options: Record<string, unknown>) => Promise<BleDeviceLike>;
    };
  };
  if (!nav.bluetooth) {
    throw new Error(
      'Browser ini belum mendukung Web Bluetooth. Gunakan Google Chrome / Edge di Android atau komputer, atau pilih mode Cetak Sistem.'
    );
  }

  const device = await nav.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: BLE_SERVICE_UUIDS,
  });

  if (!device.gatt) {
    throw new Error('Perangkat Bluetooth yang dipilih tidak mendukung layanan cetak GATT.');
  }

  await device.gatt.connect();
  cachedBleDevice = device;
  return device.name || 'Printer Thermal Bluetooth';
}

export async function printViaBluetooth(data: Uint8Array): Promise<string> {
  let device = cachedBleDevice;
  if (!device || !device.gatt) {
    await connectBluetoothPrinter();
    device = cachedBleDevice;
  }
  if (!device || !device.gatt) {
    throw new Error('Tidak ada printer Bluetooth yang terhubung.');
  }

  const server = device.gatt.connected ? device.gatt : await device.gatt.connect();
  let writableChar: BleCharacteristicLike | null = null;

  for (const uuid of BLE_SERVICE_UUIDS) {
    try {
      const service = await server.getPrimaryService(uuid);
      const chars = await service.getCharacteristics();
      const found = chars.find(
        (c) => c.properties.writeWithoutResponse || c.properties.write
      );
      if (found) {
        writableChar = found;
        break;
      }
    } catch {
      // Lanjut cek service UUID berikutnya
    }
  }

  if (!writableChar && server.getPrimaryServices) {
    try {
      const allServices = await server.getPrimaryServices();
      for (const service of allServices) {
        const chars = await service.getCharacteristics();
        const found = chars.find(
          (c) => c.properties.writeWithoutResponse || c.properties.write
        );
        if (found) {
          writableChar = found;
          break;
        }
      }
    } catch {
      // Abaikan
    }
  }

  if (!writableChar) {
    throw new Error(
      'Printer terhubung, namun karakteristik cetak BLE tidak ditemukan. Beberapa printer Bluetooth Classic memerlukan mode Cetak Sistem atau aplikasi jembatan seperti RawBT.'
    );
  }

  // Send in small MTU-safe chunks (100 bytes)
  const chunkSize = 100;
  for (let offset = 0; offset < data.length; offset += chunkSize) {
    const slice = data.slice(offset, offset + chunkSize);
    if (writableChar.properties.writeWithoutResponse && writableChar.writeValueWithoutResponse) {
      await writableChar.writeValueWithoutResponse(slice);
    } else {
      await writableChar.writeValue(slice);
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }

  return device.name || 'Printer Thermal Bluetooth';
}

export async function connectUsbPrinter(): Promise<string> {
  const nav = navigator as unknown as {
    usb?: {
      requestDevice: (options: Record<string, unknown>) => Promise<UsbDeviceLike>;
    };
  };
  if (!nav.usb) {
    throw new Error(
      'Browser ini belum mendukung WebUSB. Gunakan Google Chrome atau Microsoft Edge di komputer/Android, atau pilih mode Cetak Sistem.'
    );
  }

  const device = await nav.usb.requestDevice({ filters: [] });
  await device.open();
  if (!device.configuration) {
    await device.selectConfiguration(1);
  }
  cachedUsbDevice = device;
  return device.productName || 'Printer Thermal USB';
}

export async function printViaUsb(data: Uint8Array): Promise<string> {
  let device = cachedUsbDevice;
  if (!device) {
    await connectUsbPrinter();
    device = cachedUsbDevice;
  }
  if (!device) {
    throw new Error('Tidak ada printer USB yang terhubung.');
  }

  await device.open();
  if (!device.configuration) {
    await device.selectConfiguration(1);
  }

  let selectedInterface = -1;
  let outEndpoint = -1;

  for (const iface of device.configuration?.interfaces ?? []) {
    for (const alt of iface.alternates) {
      const ep = alt.endpoints.find((e) => e.direction === 'out' && e.type === 'bulk');
      if (ep) {
        selectedInterface = iface.interfaceNumber;
        outEndpoint = ep.endpointNumber;
        break;
      }
    }
    if (selectedInterface !== -1) break;
  }

  if (selectedInterface === -1 || outEndpoint === -1) {
    throw new Error(
      'Endpoint cetak USB tidak ditemukan pada perangkat ini. Pastikan kabel USB terpasang baik atau gunakan mode Cetak Sistem.'
    );
  }

  await device.claimInterface(selectedInterface);
  await device.transferOut(outEndpoint, new Uint8Array(data));
  return device.productName || 'Printer Thermal USB';
}

export async function printViaLocalNetworkBridge(
  endpointUrl: string,
  data: Uint8Array,
  meta: { transactionNumber: string; paperSize: PaperSize }
): Promise<void> {
  const trimmed = endpointUrl.trim();
  if (!trimmed) {
    throw new Error(
      'Alamat server cetak lokal belum diisi. Masukkan URL lokal Anda di tab Printer, atau gunakan mode Cetak Sistem untuk printer LAN/WiFi bawaan perangkat.'
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Format URL server cetak lokal tidak valid. Contoh: http://192.168.1.50:9100/print');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('URL server cetak harus menggunakan protokol http:// atau https://.');
  }

  const base64 = btoa(
    Array.from(data)
      .map((b) => String.fromCharCode(b))
      .join('')
  );

  const response = await fetch(trimmed, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      transactionNumber: meta.transactionNumber,
      paperSize: meta.paperSize,
      escposBase64: base64,
    }),
  });

  if (!response.ok) {
    throw new Error(`Server cetak lokal mengembalikan status ${response.status}.`);
  }
}

export function disconnectCachedPrinters(): void {
  cachedBleDevice = null;
  if (cachedUsbDevice) {
    cachedUsbDevice.close().catch(() => {});
    cachedUsbDevice = null;
  }
}
