import {
  CheckCircle2,
  Copy,
  Download,
  Info,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfirmModal } from './components/ConfirmModal';
import { GuideView } from './components/GuideView';
import { HistoryView } from './components/HistoryView';
import { PrinterSettingsView } from './components/PrinterSettingsView';
import { ReceiptPreview } from './components/ReceiptPreview';
import { VerificationModal } from './components/VerificationModal';
import type {
  AppTab,
  PaperSize,
  PaymentMethod,
  PrinterConfig,
  StoreSettings,
  ToastMessage,
  Transaction,
  TransactionStatus,
} from './types/receipt';
import {
  buildEscPosBytes,
  printViaBluetooth,
  printViaLocalNetworkBridge,
  printViaUsb,
} from './utils/escpos';
import {
  buildWhatsAppShareText,
  formatNumberInput,
  formatRupiah,
  formatVerificationTimestamp,
  generateId,
  generateTransactionNumber,
  getCurrentTimeInput,
  getTodayDateInput,
  parseNumberInput,
} from './utils/format';
import { downloadReceiptPdf } from './utils/pdf';
import {
  clearAllLocalTransactions,
  createBackupFile,
  getNextDailySequence,
  loadPrinterConfig,
  loadStoreSettings,
  loadTransactions,
  parseBackupFile,
  recordDailySequence,
  savePrinterConfig,
  saveStoreSettings,
  saveTransactions,
} from './utils/storage';

const PAYMENT_METHODS: PaymentMethod[] = ['M-Banking', 'Pulsa', 'E-Wallet'];
const TRANSACTION_STATUSES: TransactionStatus[] = [
  'Menunggu',
  'Diproses',
  'Terverifikasi',
  'Gagal',
];
const ADMIN_FEE_PRESETS = [0, 2500, 3000, 5000, 10000];

const PAYMENT_PLACEHOLDERS: Record<PaymentMethod, string> = {
  'M-Banking': 'Contoh: BCA / BRI / Mandiri / No. Rek',
  Pulsa: 'Contoh: Telkomsel / XL / 0812xxxxxxxx',
  'E-Wallet': 'Contoh: DANA / OVO / GoPay / QRIS',
};

function createDraftTransaction(
  settings: StoreSettings,
  sequenceOverride?: number
): Transaction {
  const date = getTodayDateInput();
  const time = getCurrentTimeInput();
  const seq = sequenceOverride ?? getNextDailySequence(date);
  const nowIso = new Date().toISOString();

  return {
    id: generateId(),
    transactionNumber: generateTransactionNumber(date, seq),
    storeName: settings.storeName,
    storeAddress: settings.storeAddress,
    storePhone: settings.storePhone,
    customerName: 'Individu',
    amount: 0,
    adminFee: settings.defaultAdminFee,
    total: settings.defaultAdminFee,
    paymentMethod: 'M-Banking',
    paymentDetail: '',
    status: 'Menunggu',
    verifiedConfirmed: false,
    verifiedAt: undefined,
    verifiedNote: '',
    date,
    time,
    notes: '',
    footerMessage: settings.footerMessage,
    paperSize: settings.defaultPaperSize,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function getPrinterModeLabel(mode: PrinterConfig['mode']): string {
  switch (mode) {
    case 'bluetooth':
      return 'Bluetooth BLE';
    case 'usb':
      return 'USB Langsung';
    case 'network':
      return 'Bridge Jaringan';
    default:
      return 'Cetak Sistem & LAN';
  }
}

export default function App() {
  const [settings, setSettings] = useState<StoreSettings>(() => loadStoreSettings());
  const [printerConfig, setPrinterConfig] = useState<PrinterConfig>(() => loadPrinterConfig());
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [activeTab, setActiveTab] = useState<AppTab>('create');

  const [draft, setDraft] = useState<Transaction>(() =>
    createDraftTransaction(loadStoreSettings())
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [printTarget, setPrintTarget] = useState<Transaction | null>(null);
  const [printing, setPrinting] = useState(false);

  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [pendingVerifyAction, setPendingVerifyAction] = useState<'status' | 'save' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = generateId();
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
    },
    []
  );

  // Sync dynamic @page size for 58mm / 80mm printing
  const effectivePrintTx = printTarget ?? draft;
  useEffect(() => {
    const styleId = 'strukpro-dynamic-page-size';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    const widthMm = effectivePrintTx.paperSize === '80mm' ? '80mm' : '58mm';
    styleEl.textContent = `@media print { @page { size: ${widthMm} auto; margin: 0mm; } }`;
  }, [effectivePrintTx.paperSize]);

  // Derived auto-calculated total
  const computedTotal = useMemo(
    () => Math.max(0, draft.amount) + Math.max(0, draft.adminFee),
    [draft.amount, draft.adminFee]
  );

  const currentReceipt: Transaction = useMemo(
    () => ({
      ...draft,
      total: computedTotal,
    }),
    [draft, computedTotal]
  );

  const updateDraftField = <K extends keyof Transaction>(
    field: K,
    value: Transaction[K]
  ) => {
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      next.total = Math.max(0, next.amount) + Math.max(0, next.adminFee);
      return next;
    });
  };

  const handleStatusChange = (nextStatus: TransactionStatus) => {
    if (nextStatus === 'Terverifikasi') {
      if (draft.status === 'Terverifikasi' && draft.verifiedConfirmed) return;
      setPendingVerifyAction('status');
      setVerifyModalOpen(true);
      return;
    }

    setDraft((prev) => ({
      ...prev,
      status: nextStatus,
      verifiedConfirmed: false,
      verifiedAt: undefined,
      verifiedNote: '',
    }));
  };

  const persistTransaction = (txToSave: Transaction): Transaction => {
    const nowIso = new Date().toISOString();
    const cleanTx: Transaction = {
      ...txToSave,
      storeName: txToSave.storeName.trim() || settings.storeName || 'Nama Toko',
      customerName: txToSave.customerName.trim() || 'Individu',
      total: Math.max(0, txToSave.amount) + Math.max(0, txToSave.adminFee),
      updatedAt: nowIso,
    };

    const existingIdx = transactions.findIndex((t) => t.id === cleanTx.id);
    let nextList: Transaction[];

    if (existingIdx >= 0) {
      nextList = [...transactions];
      nextList[existingIdx] = cleanTx;
    } else {
      nextList = [cleanTx, ...transactions];
      // Record sequence used if matches TRX-YYYYMMDD-XXX format
      const match = cleanTx.transactionNumber.match(/^TRX-\d{8}-(\d+)$/);
      if (match) {
        recordDailySequence(cleanTx.date, Number.parseInt(match[1], 10));
      }
    }

    setTransactions(nextList);
    const saved = saveTransactions(nextList);
    if (!saved) {
      notify(
        'warning',
        'Penyimpanan browser penuh atau dibatasi. Disarankan mencadangkan data.'
      );
    }
    return cleanTx;
  };

  const handleVerificationConfirm = (note: string) => {
    const confirmedIso = new Date().toISOString();
    const updated: Transaction = {
      ...currentReceipt,
      status: 'Terverifikasi',
      verifiedConfirmed: true,
      verifiedAt: confirmedIso,
      verifiedNote: note,
    };
    setDraft(updated);
    setVerifyModalOpen(false);

    if (pendingVerifyAction === 'save') {
      persistTransaction(updated);
      setEditingId(updated.id);
      notify('success', `Struk ${updated.transactionNumber} terverifikasi sah & disimpan.`);
    } else {
      notify('success', 'Status ditetapkan Terverifikasi setelah konfirmasi sah.');
    }
    setPendingVerifyAction(null);
  };

  const handleSaveTransaction = () => {
    if (draft.amount <= 0) {
      notify('warning', 'Masukkan nominal transaksi lebih dari Rp0 sebelum menyimpan.');
      return;
    }
    if (draft.status === 'Terverifikasi' && !draft.verifiedConfirmed) {
      setPendingVerifyAction('save');
      setVerifyModalOpen(true);
      return;
    }

    const saved = persistTransaction(currentReceipt);
    setDraft(saved);
    const wasEditing = editingId === saved.id;
    setEditingId(saved.id);
    notify(
      'success',
      wasEditing
        ? `Perubahan struk ${saved.transactionNumber} berhasil disimpan.`
        : `Struk ${saved.transactionNumber} berhasil disimpan ke riwayat lokal.`
    );
  };

  const handleNewTransaction = () => {
    setEditingId(null);
    setDraft(createDraftTransaction(settings));
    setActiveTab('create');
    notify('info', 'Form transaksi baru siap digunakan.');
  };

  const handleRegenerateNumber = () => {
    const seq = getNextDailySequence(draft.date);
    updateDraftField('transactionNumber', generateTransactionNumber(draft.date, seq));
  };

  const executePrint = useCallback(
    async (tx: Transaction) => {
      if (tx.status === 'Terverifikasi' && !tx.verifiedConfirmed) {
        notify(
          'warning',
          'Konfirmasi verifikasi sah terlebih dahulu sebelum mencetak struk berstatus Terverifikasi.'
        );
        return;
      }

      setPrintTarget(tx);
      setPrinting(true);

      try {
        if (printerConfig.mode === 'bluetooth') {
          const bytes = buildEscPosBytes(tx, tx.paperSize, settings);
          const name = await printViaBluetooth(bytes);
          notify('success', `Struk berhasil dikirim ke printer Bluetooth: ${name}`);
        } else if (printerConfig.mode === 'usb') {
          const bytes = buildEscPosBytes(tx, tx.paperSize, settings);
          const name = await printViaUsb(bytes);
          notify('success', `Struk berhasil dikirim ke printer USB: ${name}`);
        } else if (printerConfig.mode === 'network') {
          const bytes = buildEscPosBytes(tx, tx.paperSize, settings);
          await printViaLocalNetworkBridge(printerConfig.networkEndpoint, bytes, {
            transactionNumber: tx.transactionNumber,
            paperSize: tx.paperSize,
          });
          notify('success', 'Struk berhasil dikirim ke server cetak jaringan lokal.');
        } else {
          // Beri 1 frame agar #thermal-print-area ter-render dengan transaksi terbaru
          await new Promise<void>((resolve) =>
            window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))
          );
          window.print();
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Terjadi kendala saat mencetak struk.';
        notify('error', message);
      } finally {
        setPrinting(false);
      }
    },
    [notify, printerConfig.mode, printerConfig.networkEndpoint, settings]
  );

  const handleDownloadPdf = (tx: Transaction) => {
    try {
      downloadReceiptPdf(tx, tx.paperSize, settings);
      notify('success', `PDF struk (${tx.paperSize}) berhasil diunduh.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat file PDF.';
      notify('error', msg);
    }
  };

  const handleCopyText = async (tx: Transaction) => {
    const text = buildWhatsAppShareText(tx);
    try {
      await navigator.clipboard.writeText(text);
      notify('success', 'Teks struk disalin. Siap ditempel ke WhatsApp atau pesan lain.');
    } catch {
      notify('error', 'Browser tidak mengizinkan salin otomatis.');
    }
  };

  const handleEditFromHistory = (tx: Transaction) => {
    setDraft({ ...tx });
    setEditingId(tx.id);
    setActiveTab('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReprintFromHistory = async (tx: Transaction) => {
    setDraft({ ...tx });
    setEditingId(tx.id);
    await executePrint(tx);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const next = transactions.filter((t) => t.id !== deleteTarget.id);
    setTransactions(next);
    saveTransactions(next);
    if (editingId === deleteTarget.id) {
      setEditingId(null);
      setDraft(createDraftTransaction(settings));
    }
    notify('info', `Transaksi ${deleteTarget.transactionNumber} dihapus dari perangkat ini.`);
    setDeleteTarget(null);
  };

  const handleConfirmClearAll = () => {
    clearAllLocalTransactions();
    setTransactions([]);
    setEditingId(null);
    setDraft(createDraftTransaction(settings, 1));
    setClearAllOpen(false);
    notify('info', 'Seluruh riwayat transaksi lokal telah dihapus.');
  };

  const handleSaveSettings = (next: StoreSettings) => {
    setSettings(next);
    saveStoreSettings(next);
    // Sinkronkan default kertas/footer jika user belum mengedit transaksi lama
    if (!editingId) {
      setDraft((prev) => ({
        ...prev,
        storeName: prev.storeName === settings.storeName ? next.storeName : prev.storeName,
        storeAddress:
          prev.storeAddress === settings.storeAddress ? next.storeAddress : prev.storeAddress,
        storePhone: prev.storePhone === settings.storePhone ? next.storePhone : prev.storePhone,
        footerMessage:
          prev.footerMessage === settings.footerMessage ? next.footerMessage : prev.footerMessage,
        paperSize: next.defaultPaperSize,
      }));
    }
  };

  const handleSavePrinterConfig = (next: PrinterConfig) => {
    setPrinterConfig(next);
    savePrinterConfig(next);
  };

  const handleTestPrint = () => {
    const sampleTx: Transaction = {
      ...currentReceipt,
      transactionNumber: 'TES-CETAK-001',
      customerName: 'Pelanggan Uji Coba',
      amount: 50000,
      adminFee: 3000,
      total: 53000,
      paymentMethod: 'M-Banking',
      paymentDetail: 'Pengujian Printer',
      status: 'Menunggu',
      verifiedConfirmed: false,
      notes: `Uji cetak ukuran kertas ${draft.paperSize} (${getPrinterModeLabel(printerConfig.mode)}).`,
    };
    void executePrint(sampleTx);
  };

  const handleExportBackup = () => {
    const content = createBackupFile(transactions, settings);
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `cadangan-strukpro-${getTodayDateInput()}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    notify('success', 'Berkas cadangan JSON berhasil diunduh.');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseBackupFile(text);
      if (parsed.transactions.length === 0) {
        notify('warning', 'Tidak ada data transaksi valid di berkas tersebut.');
        return;
      }

      const existingIds = new Set(transactions.map((t) => t.id));
      const merged = [
        ...parsed.transactions.filter((t) => !existingIds.has(t.id)),
        ...transactions,
      ];
      setTransactions(merged);
      saveTransactions(merged);

      if (parsed.settings) {
        setSettings(parsed.settings);
        saveStoreSettings(parsed.settings);
      }

      notify(
        'success',
        `Berhasil mengimpor cadangan (${parsed.transactions.length} transaksi diperiksa).`
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal membaca berkas cadangan JSON.';
      notify('error', message);
    }
  };

  const navItems: Array<{ id: AppTab; label: string }> = [
    { id: 'create', label: 'Buat Struk' },
    { id: 'history', label: `Riwayat (${transactions.length})` },
    { id: 'printer', label: 'Printer' },
    { id: 'guide', label: 'Panduan' },
  ];

  return (
    <>
      <div className="no-print min-h-screen flex flex-col bg-[#F4F6F8] text-[#0F172A]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-15 max-w-[1280px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            StrukPro
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Navigasi utama"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-teal-800 font-semibold' : 'hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-teal-700"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={printing}
              onClick={() => void executePrint(currentReceipt)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              {printing ? 'Mencetak...' : 'Cetak Struk'}
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav
          className="flex md:hidden items-center gap-1 border-t border-slate-100 px-2 py-1 overflow-x-auto bg-white"
          aria-label="Navigasi seluler"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-teal-50 text-teal-800 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'create' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_396px] xl:grid-cols-[minmax(0,1fr)_430px] items-start">
            {/* Left Column: Form Transaksi */}
            <section
              className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200"
              aria-labelledby="form-heading"
            >
              {/* Form Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
                <div>
                  <h1 id="form-heading" className="text-xl font-bold tracking-tight text-slate-900">
                    {editingId ? 'Edit Struk Transaksi' : 'Form Transaksi Baru'}
                  </h1>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Mode cetak: {getPrinterModeLabel(printerConfig.mode)} · Kertas {draft.paperSize} · Tersimpan lokal di perangkat Anda
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleNewTransaction}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Transaksi Baru
                </button>
              </div>

              {/* Section 01: Toko & Pelanggan */}
              <div className="p-5 sm:p-6 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  01. Informasi Toko &amp; Pelanggan
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="store-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Nama Toko
                    </label>
                    <input
                      id="store-name"
                      type="text"
                      value={draft.storeName}
                      onChange={(e) => updateDraftField('storeName', e.target.value)}
                      placeholder="Contoh: Toko Berkah Mandiri"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="customer-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Nama Pelanggan
                    </label>
                    <input
                      id="customer-name"
                      type="text"
                      value={draft.customerName}
                      onChange={(e) => updateDraftField('customerName', e.target.value)}
                      placeholder="Individu"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="store-address"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Alamat Toko <span className="font-normal text-slate-400">(opsional)</span>
                    </label>
                    <input
                      id="store-address"
                      type="text"
                      value={draft.storeAddress}
                      onChange={(e) => updateDraftField('storeAddress', e.target.value)}
                      placeholder="Alamat singkat toko"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="tx-number"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Nomor Transaksi
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="tx-number"
                        type="text"
                        value={draft.transactionNumber}
                        onChange={(e) => updateDraftField('transactionNumber', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleRegenerateNumber}
                        title="Buat nomor transaksi otomatis baru"
                        aria-label="Buat nomor transaksi otomatis baru"
                        className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 02: Rincian Pembayaran */}
              <div className="p-5 sm:p-6 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  02. Rincian Pembayaran
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="tx-amount"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Nominal (Rp)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-500">
                        Rp
                      </span>
                      <input
                        id="tx-amount"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(draft.amount)}
                        onChange={(e) =>
                          updateDraftField('amount', parseNumberInput(e.target.value))
                        }
                        placeholder="0"
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 font-mono text-base font-semibold tabular-nums text-slate-900 placeholder:text-slate-300 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="tx-admin-fee"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Biaya Admin (Rp)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-500">
                        Rp
                      </span>
                      <input
                        id="tx-admin-fee"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(draft.adminFee)}
                        onChange={(e) =>
                          updateDraftField('adminFee', parseNumberInput(e.target.value))
                        }
                        placeholder="0"
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 font-mono text-base font-semibold tabular-nums text-slate-900 placeholder:text-slate-300 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ADMIN_FEE_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => updateDraftField('adminFee', preset)}
                          className={`rounded-md border px-2 py-1 font-mono text-xs tabular-nums transition-colors ${
                            draft.adminFee === preset
                              ? 'border-teal-700 bg-teal-50 text-teal-800 font-semibold'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {preset === 0 ? 'Gratis' : formatNumberInput(preset)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Auto-calculated Total Strip */}
                <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-teal-200 bg-teal-50/70 px-4 py-3">
                  <div>
                    <p className="text-xs font-medium text-teal-900">
                      Total Pembayaran Otomatis
                    </p>
                    <p className="text-xs text-teal-700 font-mono tabular-nums">
                      {formatRupiah(draft.amount)} + {formatRupiah(draft.adminFee)}
                    </p>
                  </div>
                  <p className="font-mono text-2xl font-bold tracking-tight text-teal-950 tabular-nums">
                    {formatRupiah(computedTotal)}
                  </p>
                </div>

                {/* Metode Pembayaran */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="block text-sm font-medium text-slate-700 mb-1.5">
                      Metode Pembayaran
                    </span>
                    <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                      {PAYMENT_METHODS.map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => updateDraftField('paymentMethod', method)}
                          className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                            draft.paymentMethod === method
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="payment-detail"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Penyedia / Tujuan <span className="font-normal text-slate-400">(opsional)</span>
                    </label>
                    <input
                      id="payment-detail"
                      type="text"
                      value={draft.paymentDetail}
                      onChange={(e) => updateDraftField('paymentDetail', e.target.value)}
                      placeholder={PAYMENT_PLACEHOLDERS[draft.paymentMethod]}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Section 03: Status, Waktu & Keterangan */}
              <div className="p-5 sm:p-6 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  03. Status, Waktu &amp; Keterangan
                </h2>

                <div>
                  <span className="block text-sm font-medium text-slate-700 mb-1.5">
                    Status Transaksi
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {TRANSACTION_STATUSES.map((st) => {
                      const active = draft.status === st;
                      const isVerifyBtn = st === 'Terverifikasi';
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusChange(st)}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            active
                              ? isVerifyBtn
                                ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                                : st === 'Gagal'
                                  ? 'border-red-600 bg-red-50 text-red-800'
                                  : 'border-amber-600 bg-amber-50 text-amber-900'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {isVerifyBtn && <ShieldCheck className="h-3.5 w-3.5 shrink-0" />}
                          {st}
                        </button>
                      );
                    })}
                  </div>

                  {draft.status === 'Terverifikasi' && draft.verifiedConfirmed ? (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Dikonfirmasi sah pada {formatVerificationTimestamp(draft.verifiedAt)}
                        {draft.verifiedNote ? ` · ${draft.verifiedNote}` : ''}
                      </span>
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      Transfer hanya dapat berstatus Terverifikasi setelah Anda mengonfirmasi bahwa dana telah benar-benar diterima secara sah.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="tx-date"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Tanggal
                    </label>
                    <input
                      id="tx-date"
                      type="date"
                      value={draft.date}
                      onChange={(e) => updateDraftField('date', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="tx-time" className="text-sm font-medium text-slate-700">
                        Jam (WIB)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          updateDraftField('date', getTodayDateInput());
                          updateDraftField('time', getCurrentTimeInput());
                        }}
                        className="text-xs font-medium text-teal-700 hover:underline"
                      >
                        Waktu sekarang
                      </button>
                    </div>
                    <input
                      id="tx-time"
                      type="time"
                      value={draft.time}
                      onChange={(e) => updateDraftField('time', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="tx-notes"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Keterangan <span className="font-normal text-slate-400">(opsional)</span>
                  </label>
                  <textarea
                    id="tx-notes"
                    rows={2}
                    value={draft.notes}
                    onChange={(e) => updateDraftField('notes', e.target.value)}
                    placeholder="Contoh: Transfer saldo ke BCA a.n. Budi / Pembelian paket data 15GB"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none resize-y"
                  />
                </div>
              </div>
            </section>

            {/* Right Column: Real-Time Thermal Receipt Preview */}
            <aside
              className="lg:sticky lg:top-[76px] space-y-4"
              aria-labelledby="preview-heading"
            >
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                {/* Preview Toolbar */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                  <h2 id="preview-heading" className="text-sm font-semibold text-slate-900">
                    Pratinjau Struk
                  </h2>
                  <div
                    className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5"
                    role="group"
                    aria-label="Pilih ukuran kertas thermal"
                  >
                    {(['58mm', '80mm'] as PaperSize[]).map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => updateDraftField('paperSize', size)}
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                          draft.paperSize === size
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Desk Stage */}
                <div className="bg-[#E8EDF2] px-4 py-8 sm:px-6 overflow-x-auto">
                  <ReceiptPreview
                    transaction={currentReceipt}
                    paperSize={draft.paperSize}
                    settings={settings}
                  />
                </div>

                {/* Action Bar */}
                <div className="border-t border-slate-200 bg-white p-4 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={printing}
                      onClick={() => void executePrint(currentReceipt)}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      <Printer className="h-4 w-4" />
                      {printing ? 'Mencetak...' : 'Cetak'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(currentReceipt)}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      <Download className="h-4 w-4" />
                      Unduh PDF
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleSaveTransaction}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <Save className="h-4 w-4" />
                      {editingId ? 'Simpan Edit' : 'Simpan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyText(currentReceipt)}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      <Copy className="h-4 w-4" />
                      Salin Teks
                    </button>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'history' && (
          <HistoryView
            transactions={transactions}
            onCreateNew={handleNewTransaction}
            onEdit={handleEditFromHistory}
            onReprint={(tx) => void handleReprintFromHistory(tx)}
            onDownloadPdf={handleDownloadPdf}
            onDeleteRequest={(tx) => setDeleteTarget(tx)}
            onClearAllRequest={() => setClearAllOpen(true)}
            onExportBackup={handleExportBackup}
            onImportBackup={(file) => void handleImportBackup(file)}
          />
        )}

        {activeTab === 'printer' && (
          <PrinterSettingsView
            settings={settings}
            printerConfig={printerConfig}
            onSaveSettings={handleSaveSettings}
            onSavePrinterConfig={handleSavePrinterConfig}
            onTestPrint={handleTestPrint}
            onNotify={notify}
          />
        )}

        {activeTab === 'guide' && <GuideView />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>StrukPro · Seluruh data transaksi disimpan secara lokal di perangkat Anda.</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('printer')}
              className="hover:text-slate-800 transition-colors"
            >
              Pengaturan Printer
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className="hover:text-slate-800 transition-colors"
            >
              Panduan Publikasi
            </button>
          </div>
        </div>
      </footer>

      {/* Verification Confirmation Modal */}
      <VerificationModal
        open={verifyModalOpen}
        transactionNumber={currentReceipt.transactionNumber}
        customerName={currentReceipt.customerName}
        total={computedTotal}
        initialNote={draft.verifiedNote}
        onCancel={() => {
          setVerifyModalOpen(false);
          setPendingVerifyAction(null);
        }}
        onConfirm={handleVerificationConfirm}
      />

      {/* Delete Single Transaction Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Transaksi?"
        description={
          deleteTarget
            ? `Transaksi ${deleteTarget.transactionNumber} (${deleteTarget.customerName}) akan dihapus dari penyimpanan lokal perangkat ini. Tindakan ini tidak dapat dibatalkan.`
            : ''
        }
        confirmLabel="Hapus Transaksi"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Clear All Data Modal */}
      <ConfirmModal
        open={clearAllOpen}
        title="Hapus Semua Riwayat?"
        description="Seluruh transaksi yang tersimpan di browser perangkat ini akan dihapus permanen. Pastikan Anda sudah mencadangkan data jika masih dibutuhkan."
        confirmLabel="Hapus Semua"
        destructive
        onCancel={() => setClearAllOpen(false)}
        onConfirm={handleConfirmClearAll}
      />

      {/* Toast Notifications */}
      <div
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm"
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const styles =
            toast.type === 'success'
              ? 'border-emerald-200 bg-white text-slate-900'
              : toast.type === 'error'
                ? 'border-red-200 bg-white text-slate-900'
                : toast.type === 'warning'
                  ? 'border-amber-200 bg-white text-slate-900'
                  : 'border-slate-200 bg-white text-slate-900';

          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'error'
                ? XCircle
                : Info;

          const iconColor =
            toast.type === 'success'
              ? 'text-emerald-600'
              : toast.type === 'error'
                ? 'text-red-600'
                : toast.type === 'warning'
                  ? 'text-amber-600'
                  : 'text-teal-700';

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border px-4 py-3 shadow-lg text-sm ${styles}`}
              role="status"
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
              <p className="flex-1 leading-snug text-slate-800">{toast.message}</p>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Tutup notifikasi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
      </div>

      {/* Hidden Thermal Print Container (Visible only during window.print()) */}
      <div
        id="thermal-print-area"
        className={effectivePrintTx.paperSize === '80mm' ? 'paper-80' : 'paper-58'}
      >
        <ReceiptPreview
          transaction={effectivePrintTx}
          paperSize={effectivePrintTx.paperSize}
          settings={settings}
          forPrint
        />
      </div>
    </>
  );
}
