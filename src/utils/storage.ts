import type { PrinterConfig, StoreSettings, Transaction } from '../types/receipt';
import { getTodayDateInput } from './format';

const KEYS = {
  TRANSACTIONS: 'strukpro_transactions_v1',
  SETTINGS: 'strukpro_store_settings_v1',
  PRINTER: 'strukpro_printer_config_v1',
  SEQUENCE: 'strukpro_daily_sequence_v1',
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Berkah Digital Mandiri',
  storeAddress: 'Jl. Merdeka No. 18, Bandung',
  storePhone: '0812-3456-7890',
  footerMessage: 'Terima kasih atas kepercayaan Anda.',
  defaultPaperSize: '58mm',
  defaultAdminFee: 3000,
  showVerificationTime: true,
  showStoreAddress: true,
  autoCut: true,
  feedLines: 4,
};

export const DEFAULT_PRINTER_CONFIG: PrinterConfig = {
  mode: 'system',
  networkEndpoint: '',
  lastDeviceName: '',
};

interface DailySequence {
  date: string;
  lastNumber: number;
}

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadTransactions(): Transaction[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.TRANSACTIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Transaction =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.transactionNumber === 'string'
    );
  } catch {
    return [];
  }
}

export function saveTransactions(list: Transaction[]): boolean {
  if (!canUseStorage()) return false;
  try {
    window.localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function loadStoreSettings(): StoreSettings {
  if (!canUseStorage()) return { ...DEFAULT_STORE_SETTINGS };
  try {
    const raw = window.localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_STORE_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_STORE_SETTINGS };
  }
}

export function saveStoreSettings(settings: StoreSettings): boolean {
  if (!canUseStorage()) return false;
  try {
    window.localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function loadPrinterConfig(): PrinterConfig {
  if (!canUseStorage()) return { ...DEFAULT_PRINTER_CONFIG };
  try {
    const raw = window.localStorage.getItem(KEYS.PRINTER);
    if (!raw) return { ...DEFAULT_PRINTER_CONFIG };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PRINTER_CONFIG,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_PRINTER_CONFIG };
  }
}

export function savePrinterConfig(config: PrinterConfig): boolean {
  if (!canUseStorage()) return false;
  try {
    window.localStorage.setItem(KEYS.PRINTER, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

export function getNextDailySequence(targetDate?: string): number {
  const date = targetDate || getTodayDateInput();
  const transactions = loadTransactions();
  const existingForDate = transactions.filter((t) => t.date === date).length;

  if (!canUseStorage()) return existingForDate + 1;

  try {
    const raw = window.localStorage.getItem(KEYS.SEQUENCE);
    const parsed = raw ? (JSON.parse(raw) as DailySequence) : null;
    const savedNext = parsed && parsed.date === date ? parsed.lastNumber + 1 : 1;
    return Math.max(savedNext, existingForDate + 1);
  } catch {
    return existingForDate + 1;
  }
}

export function recordDailySequence(date: string, sequenceUsed: number): void {
  if (!canUseStorage()) return;
  try {
    const payload: DailySequence = { date, lastNumber: sequenceUsed };
    window.localStorage.setItem(KEYS.SEQUENCE, JSON.stringify(payload));
  } catch {
    // Abaikan jika penyimpanan penuh
  }
}

export function clearAllLocalTransactions(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(KEYS.TRANSACTIONS);
    window.localStorage.removeItem(KEYS.SEQUENCE);
  } catch {
    // Abaikan
  }
}

export interface BackupPayload {
  app: 'StrukPro';
  version: 1;
  exportedAt: string;
  settings: StoreSettings;
  transactions: Transaction[];
}

export function createBackupFile(transactions: Transaction[], settings: StoreSettings): string {
  const payload: BackupPayload = {
    app: 'StrukPro',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    transactions,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupFile(raw: string): {
  transactions: Transaction[];
  settings?: StoreSettings;
} {
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Format berkas cadangan tidak valid.');
  }
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed.transactions)
      ? parsed.transactions
      : null;

  if (!list) {
    throw new Error('Daftar transaksi tidak ditemukan di berkas cadangan.');
  }

  const validTransactions = list.filter(
    (item: unknown): item is Transaction =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as Transaction).id === 'string' &&
      typeof (item as Transaction).transactionNumber === 'string'
  );

  const settings =
    !Array.isArray(parsed) && parsed.settings && typeof parsed.settings === 'object'
      ? { ...DEFAULT_STORE_SETTINGS, ...parsed.settings }
      : undefined;

  return { transactions: validTransactions, settings };
}
