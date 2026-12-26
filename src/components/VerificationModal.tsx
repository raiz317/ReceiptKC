import { ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { formatRupiah } from '../utils/format';

interface VerificationModalProps {
  open: boolean;
  transactionNumber: string;
  customerName: string;
  total: number;
  initialNote?: string;
  onCancel: () => void;
  onConfirm: (note: string) => void;
}

export function VerificationModal({
  open,
  transactionNumber,
  customerName,
  total,
  initialNote = '',
  onCancel,
  onConfirm,
}: VerificationModalProps) {
  const [checked, setChecked] = useState(false);
  const [note, setNote] = useState(initialNote);

  if (!open) return null;

  const handleConfirm = () => {
    if (!checked) return;
    onConfirm(note.trim());
    setChecked(false);
    setNote('');
  };

  const handleClose = () => {
    setChecked(false);
    setNote('');
    onCancel();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verification-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="verification-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                Konfirmasi Verifikasi Sah
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Status <span className="font-medium text-slate-900">Terverifikasi</span> hanya boleh dipakai untuk dana yang benar-benar sudah diterima.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label="Tutup dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3.5 text-sm border border-slate-200">
            <div>
              <span className="block text-xs text-slate-500">No. Transaksi</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {transactionNumber}
              </span>
            </div>
            <div className="text-right">
              <span className="block text-xs text-slate-500">Total Pembayaran</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatRupiah(total)}
              </span>
            </div>
            <div className="col-span-2 border-t border-slate-200 pt-2">
              <span className="text-xs text-slate-500">Pelanggan: </span>
              <span className="font-medium text-slate-900">
                {customerName.trim() || 'Individu'}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="verify-ref-note"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Bukti / Referensi Mutasi <span className="text-slate-400 font-normal">(opsional)</span>
            </label>
            <input
              id="verify-ref-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Mutasi BCA dicek / ID Ref 982341"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>
              Saya menyatakan pembayaran telah diperiksa dan dikonfirmasi secara sah melalui mutasi bank, riwayat e-wallet, atau sistem resmi penyedia layanan.
            </span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 px-5 py-3.5">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!checked}
            onClick={handleConfirm}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0"
          >
            Konfirmasi Terverifikasi
          </button>
        </div>
      </div>
    </div>
  );
}
