import {
  CheckCircle2,
  Clock,
  Download,
  FileDown,
  FileUp,
  Pencil,
  Printer,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { PaymentMethod, Transaction, TransactionStatus } from '../types/receipt';
import { formatIndonesianDate, formatRupiah } from '../utils/format';

interface HistoryViewProps {
  transactions: Transaction[];
  onCreateNew: () => void;
  onEdit: (tx: Transaction) => void;
  onReprint: (tx: Transaction) => void;
  onDownloadPdf: (tx: Transaction) => void;
  onDeleteRequest: (tx: Transaction) => void;
  onClearAllRequest: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

const METHOD_FILTERS: Array<'Semua' | PaymentMethod> = [
  'Semua',
  'M-Banking',
  'Pulsa',
  'E-Wallet',
];

const STATUS_FILTERS: Array<'Semua' | TransactionStatus> = [
  'Semua',
  'Terverifikasi',
  'Menunggu',
  'Diproses',
  'Gagal',
];

function StatusInline({ status, confirmed }: { status: TransactionStatus; confirmed: boolean }) {
  if (status === 'Terverifikasi' && confirmed) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        Terverifikasi
      </span>
    );
  }
  if (status === 'Gagal') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 whitespace-nowrap">
        <XCircle className="h-3.5 w-3.5 shrink-0" />
        Gagal
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 whitespace-nowrap">
      <Clock className="h-3.5 w-3.5 shrink-0" />
      {status}
    </span>
  );
}

export function HistoryView({
  transactions,
  onCreateNew,
  onEdit,
  onReprint,
  onDownloadPdf,
  onDeleteRequest,
  onClearAllRequest,
  onExportBackup,
  onImportBackup,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState<'Semua' | PaymentMethod>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | TransactionStatus>('Semua');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (methodFilter !== 'Semua' && tx.paymentMethod !== methodFilter) return false;
      if (statusFilter !== 'Semua' && tx.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        tx.transactionNumber,
        tx.customerName,
        tx.storeName,
        tx.paymentMethod,
        tx.paymentDetail,
        tx.notes,
        String(tx.amount),
        String(tx.total),
        tx.date,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [transactions, query, methodFilter, statusFilter]);

  const summary = useMemo(() => {
    const totalCount = filtered.length;
    const totalValue = filtered.reduce((acc, tx) => acc + tx.amount + tx.adminFee, 0);
    const totalAdmin = filtered.reduce((acc, tx) => acc + tx.adminFee, 0);
    const verifiedCount = filtered.filter(
      (tx) => tx.status === 'Terverifikasi' && tx.verifiedConfirmed
    ).length;
    return { totalCount, totalValue, totalAdmin, verifiedCount };
  }, [filtered]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackup(file);
    }
    e.target.value = '';
  };

  return (
    <section className="space-y-6" aria-labelledby="history-heading">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 id="history-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            Riwayat Transaksi Lokal
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Semua data hanya tersimpan di browser perangkat ini dan tidak pernah dikirim ke server publik.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Pilih berkas cadangan JSON"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <FileUp className="h-4 w-4" />
            Impor
          </button>
          <button
            type="button"
            onClick={onExportBackup}
            disabled={transactions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <FileDown className="h-4 w-4" />
            Cadangkan
          </button>
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={onClearAllRequest}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-4 w-4" />
              Hapus Semua
            </button>
          )}
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 rounded-xl border border-slate-200 bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Jumlah Transaksi</p>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {summary.totalCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Terverifikasi Sah</p>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
            {summary.verifiedCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Biaya Admin</p>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {formatRupiah(summary.totalAdmin)}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Perputaran</p>
          <p className="mt-1 font-mono text-xl font-bold text-teal-800 tabular-nums">
            {formatRupiah(summary.totalValue)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari no. transaksi, pelanggan, metode..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 overflow-x-auto">
            {METHOD_FILTERS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethodFilter(m)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  methodFilter === m
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'Semua' | TransactionStatus)}
            aria-label="Filter status transaksi"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Daftar Transaksi */}
      {transactions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            Belum ada transaksi tersimpan
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Setiap struk yang Anda simpan akan muncul di sini, siap dicari, diedit, diunduh ulang sebagai PDF, atau dicetak kembali kapan saja.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            Buat Struk Pertama
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            Tidak ada hasil yang cocok
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Ubah kata kunci pencarian atau reset filter metode dan status.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setMethodFilter('Semua');
              setStatusFilter('Semua');
            }}
            className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Transaksi</th>
                  <th className="px-4 py-3">Pelanggan</th>
                  <th className="px-4 py-3">Metode</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {tx.transactionNumber}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatIndonesianDate(tx.date)} · {tx.time} · {tx.paperSize}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-slate-900">
                        {tx.customerName.trim() || 'Individu'}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 truncate max-w-[180px]">
                        {tx.storeName}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="text-slate-900">{tx.paymentMethod}</p>
                      {tx.paymentDetail && (
                        <p className="mt-0.5 text-xs text-slate-500 truncate max-w-[150px]">
                          {tx.paymentDetail}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <StatusInline status={tx.status} confirmed={tx.verifiedConfirmed} />
                    </td>
                    <td className="px-4 py-3.5 align-top text-right">
                      <p className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(tx.amount + tx.adminFee)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                        Admin {formatRupiah(tx.adminFee)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          className="rounded-md p-2 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition-colors"
                          title="Edit struk"
                          aria-label={`Edit ${tx.transactionNumber}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onReprint(tx)}
                          className="rounded-md p-2 text-teal-700 hover:bg-teal-50 hover:text-teal-900 transition-colors"
                          title="Cetak ulang"
                          aria-label={`Cetak ulang ${tx.transactionNumber}`}
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownloadPdf(tx)}
                          className="rounded-md p-2 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition-colors"
                          title="Unduh PDF"
                          aria-label={`Unduh PDF ${tx.transactionNumber}`}
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRequest(tx)}
                          className="rounded-md p-2 text-red-600 hover:bg-red-50 hover:text-red-800 transition-colors"
                          title="Hapus transaksi"
                          aria-label={`Hapus ${tx.transactionNumber}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile List */}
          <div className="divide-y divide-slate-200 md:hidden">
            {filtered.map((tx) => (
              <article key={tx.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {tx.transactionNumber}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900 truncate">
                      {tx.customerName.trim() || 'Individu'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatIndonesianDate(tx.date)} · {tx.time} · {tx.paymentMethod}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {formatRupiah(tx.amount + tx.adminFee)}
                    </p>
                    <div className="mt-1">
                      <StatusInline status={tx.status} confirmed={tx.verifiedConfirmed} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onReprint(tx)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Cetak Ulang
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(tx)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    aria-label={`Edit ${tx.transactionNumber}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadPdf(tx)}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-50 transition-colors"
                    aria-label={`Unduh PDF ${tx.transactionNumber}`}
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRequest(tx)}
                    className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-2 text-red-600 hover:bg-red-50 transition-colors"
                    aria-label={`Hapus ${tx.transactionNumber}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
