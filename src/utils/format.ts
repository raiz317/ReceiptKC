import type { PaperSize, Transaction } from '../types/receipt';

export function formatRupiah(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  return 'Rp' + safe.toLocaleString('id-ID');
}

export function formatNumberInput(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  return Math.round(value).toLocaleString('id-ID');
}

export function parseNumberInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getTodayDateInput(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentTimeInput(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatIndonesianDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const monthIdx = Number.parseInt(month, 10) - 1;
  const monthLabel = months[monthIdx] ?? month;
  return `${day} ${monthLabel} ${year}`;
}

export function formatVerificationTimestamp(iso?: string): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

export function generateTransactionNumber(dateStr: string, sequence: number): string {
  const compactDate = (dateStr || getTodayDateInput()).replace(/-/g, '');
  const seq = String(Math.max(1, sequence)).padStart(3, '0');
  return `TRX-${compactDate}-${seq}`;
}

export function getCharsPerLine(paperSize: PaperSize): number {
  return paperSize === '80mm' ? 48 : 32;
}

export function sanitizeThermalText(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E\n]/g, ' ');
}

function wrapText(text: string, width: number): string[] {
  const cleaned = sanitizeThermalText(text).trim();
  if (!cleaned) return [];
  const paragraphs = cleaned.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of words) {
      if (word.length > width) {
        if (current) {
          lines.push(current);
          current = '';
        }
        for (let i = 0; i < word.length; i += width) {
          lines.push(word.slice(i, i + width));
        }
      } else if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= width) {
        current += ' ' + word;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function centerLine(text: string, width: number): string {
  const clean = sanitizeThermalText(text).trim();
  if (clean.length >= width) return clean.slice(0, width);
  const leftPad = Math.floor((width - clean.length) / 2);
  return ' '.repeat(leftPad) + clean;
}

function rowLine(label: string, value: string, width: number): string {
  const left = sanitizeThermalText(label).trim();
  const right = sanitizeThermalText(value).trim();
  if (left.length + right.length + 1 <= width) {
    return left + ' '.repeat(width - left.length - right.length) + right;
  }
  const availableLeft = Math.max(4, width - right.length - 1);
  if (availableLeft >= 4 && right.length < width - 4) {
    return left.slice(0, availableLeft) + ' ' + right;
  }
  return `${left}\n${' '.repeat(Math.max(0, width - right.length))}${right}`;
}

export function buildReceiptPlainText(
  tx: Transaction,
  paperSize: PaperSize = tx.paperSize,
  options?: { showStoreAddress?: boolean; showVerificationTime?: boolean }
): string {
  const width = getCharsPerLine(paperSize);
  const dashed = '-'.repeat(width);
  const doubleLine = '='.repeat(width);
  const lines: string[] = [];

  // Header toko
  const storeTitle = tx.storeName.trim() || 'Nama Toko';
  for (const l of wrapText(storeTitle.toUpperCase(), width)) {
    lines.push(centerLine(l, width));
  }
  if (options?.showStoreAddress !== false && tx.storeAddress.trim()) {
    for (const l of wrapText(tx.storeAddress, width)) {
      lines.push(centerLine(l, width));
    }
  }
  if (tx.storePhone.trim()) {
    lines.push(centerLine(`Telp/WA: ${tx.storePhone.trim()}`, width));
  }

  lines.push(doubleLine);
  lines.push(centerLine('BUKTI TRANSAKSI', width));
  lines.push(dashed);

  // Meta transaksi
  lines.push(rowLine('No. Transaksi', tx.transactionNumber || '-', width));
  lines.push(rowLine('Tanggal', formatIndonesianDate(tx.date), width));
  lines.push(rowLine('Jam', `${tx.time || '-'} WIB`, width));
  lines.push(rowLine('Pelanggan', tx.customerName.trim() || 'Individu', width));
  lines.push(rowLine('Metode', tx.paymentMethod, width));
  if (tx.paymentDetail.trim()) {
    lines.push(rowLine('Tujuan/Ket.', tx.paymentDetail.trim(), width));
  }
  lines.push(rowLine('Status', tx.status.toUpperCase(), width));

  if (
    tx.status === 'Terverifikasi' &&
    tx.verifiedConfirmed &&
    options?.showVerificationTime !== false &&
    tx.verifiedAt
  ) {
    lines.push(rowLine('Konfirmasi', formatVerificationTimestamp(tx.verifiedAt), width));
  }

  lines.push(dashed);

  // Rincian biaya
  lines.push(rowLine('Nominal', formatRupiah(tx.amount), width));
  lines.push(rowLine('Biaya Admin', formatRupiah(tx.adminFee), width));
  lines.push(dashed);
  lines.push(rowLine('TOTAL BAYAR', formatRupiah(tx.amount + tx.adminFee), width));
  lines.push(doubleLine);

  if (tx.notes.trim()) {
    lines.push('Keterangan:');
    for (const l of wrapText(tx.notes, width)) {
      lines.push(l);
    }
    lines.push(dashed);
  }

  if (tx.status === 'Terverifikasi' && tx.verifiedNote?.trim()) {
    lines.push('Ref. Verifikasi:');
    for (const l of wrapText(tx.verifiedNote, width)) {
      lines.push(l);
    }
    lines.push(dashed);
  }

  const footer = tx.footerMessage.trim() || 'Terima kasih atas transaksi Anda.';
  for (const l of wrapText(footer, width)) {
    lines.push(centerLine(l, width));
  }
  lines.push(centerLine('Simpan struk ini sebagai bukti sah', width));

  return lines.join('\n');
}

export function buildWhatsAppShareText(tx: Transaction): string {
  const lines = [
    `*${tx.storeName.trim() || 'Struk Transaksi'}*`,
    `No. Transaksi: ${tx.transactionNumber}`,
    `Tanggal: ${formatIndonesianDate(tx.date)} ${tx.time} WIB`,
    `Pelanggan: ${tx.customerName.trim() || 'Individu'}`,
    `Metode: ${tx.paymentMethod}${tx.paymentDetail ? ` (${tx.paymentDetail})` : ''}`,
    `Status: ${tx.status}${tx.status === 'Terverifikasi' && tx.verifiedAt ? ` (${formatVerificationTimestamp(tx.verifiedAt)})` : ''}`,
    '--------------------',
    `Nominal: ${formatRupiah(tx.amount)}`,
    `Biaya Admin: ${formatRupiah(tx.adminFee)}`,
    `*Total Bayar: ${formatRupiah(tx.amount + tx.adminFee)}*`,
  ];
  if (tx.notes.trim()) {
    lines.push('--------------------');
    lines.push(`Keterangan: ${tx.notes.trim()}`);
  }
  lines.push('');
  lines.push(tx.footerMessage.trim() || 'Terima kasih atas transaksi Anda.');
  return lines.join('\n');
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
