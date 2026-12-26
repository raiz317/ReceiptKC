export type PaymentMethod = 'M-Banking' | 'Pulsa' | 'E-Wallet';

export type TransactionStatus = 'Menunggu' | 'Diproses' | 'Terverifikasi' | 'Gagal';

export type PaperSize = '58mm' | '80mm';

export type PrinterConnectionMode = 'system' | 'bluetooth' | 'usb' | 'network';

export interface Transaction {
  id: string;
  transactionNumber: string;
  storeName: string;
  storeAddress: string;
  storePhone: string;
  customerName: string;
  amount: number;
  adminFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentDetail: string; // Misal: BCA, BRI, DANA, Telkomsel, atau No. Tujuan
  status: TransactionStatus;
  verifiedConfirmed: boolean;
  verifiedAt?: string;
  verifiedNote?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  notes: string;
  footerMessage: string;
  paperSize: PaperSize;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  footerMessage: string;
  defaultPaperSize: PaperSize;
  defaultAdminFee: number;
  showVerificationTime: boolean;
  showStoreAddress: boolean;
  autoCut: boolean;
  feedLines: number;
}

export interface PrinterConfig {
  mode: PrinterConnectionMode;
  networkEndpoint: string; // Opsional bridge lokal pengguna (misal http://192.168.1.50:9100/print)
  lastDeviceName: string;
}

export type AppTab = 'create' | 'history' | 'printer' | 'guide';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}
