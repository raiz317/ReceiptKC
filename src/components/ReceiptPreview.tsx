import type { PaperSize, StoreSettings, Transaction } from '../types/receipt';
import {
  formatIndonesianDate,
  formatRupiah,
  formatVerificationTimestamp,
} from '../utils/format';

interface ReceiptPreviewProps {
  transaction: Transaction;
  paperSize: PaperSize;
  settings?: Pick<StoreSettings, 'showStoreAddress' | 'showVerificationTime'>;
  forPrint?: boolean;
}

export function ReceiptPreview({
  transaction,
  paperSize,
  settings,
  forPrint = false,
}: ReceiptPreviewProps) {
  const is80 = paperSize === '80mm';
  const showAddress = settings?.showStoreAddress !== false;
  const showVerifiedTime = settings?.showVerificationTime !== false;
  const total = Math.max(0, transaction.amount) + Math.max(0, transaction.adminFee);

  const wrapperClass = forPrint
    ? 'bg-white text-black font-mono tabular-nums w-full'
    : `receipt-paper mx-auto transition-all duration-200 ${
        is80
          ? 'w-full max-w-[336px] px-5 py-6 text-[12px] leading-[1.48]'
          : 'w-full max-w-[248px] px-3.5 py-5 text-[11px] leading-[1.42]'
      }`;

  const statusText =
    transaction.status === 'Terverifikasi'
      ? transaction.verifiedConfirmed
        ? 'TERVERIFIKASI'
        : 'BELUM DIKONFIRMASI'
      : transaction.status.toUpperCase();

  return (
    <article
      className={wrapperClass}
      aria-label={`Pratinjau struk ukuran ${paperSize}`}
    >
      {/* Header Toko */}
      <header className="text-center pb-3">
        <h3
          className={`font-bold uppercase tracking-wide break-words ${
            is80 ? 'text-[15px]' : 'text-[13px]'
          }`}
        >
          {transaction.storeName.trim() || 'Nama Toko'}
        </h3>
        {showAddress && transaction.storeAddress.trim() && (
          <p className="mt-1 text-[#334155] print:text-black break-words">
            {transaction.storeAddress.trim()}
          </p>
        )}
        {transaction.storePhone.trim() && (
          <p className="mt-0.5 text-[#334155] print:text-black">
            Telp/WA: {transaction.storePhone.trim()}
          </p>
        )}
      </header>

      <div className="border-t-2 border-double border-[#0F172A] print:border-black py-1.5 text-center font-bold tracking-wider">
        BUKTI TRANSAKSI
      </div>

      <div className="border-t border-dashed border-[#64748B] print:border-black my-1.5" />

      {/* Informasi Transaksi */}
      <dl className="space-y-1">
        <div className="flex items-start justify-between gap-2">
          <dt className="text-[#475569] print:text-black shrink-0">No. Transaksi</dt>
          <dd className="text-right font-medium break-all">
            {transaction.transactionNumber || '-'}
          </dd>
        </div>
        <div className="flex items-start justify-between gap-2">
          <dt className="text-[#475569] print:text-black shrink-0">Tanggal</dt>
          <dd className="text-right">{formatIndonesianDate(transaction.date)}</dd>
        </div>
        <div className="flex items-start justify-between gap-2">
          <dt className="text-[#475569] print:text-black shrink-0">Jam</dt>
          <dd className="text-right">{transaction.time || '-'} WIB</dd>
        </div>
        <div className="flex items-start justify-between gap-2">
          <dt className="text-[#475569] print:text-black shrink-0">Pelanggan</dt>
          <dd className="text-right font-medium break-words max-w-[62%]">
            {transaction.customerName.trim() || 'Individu'}
          </dd>
        </div>
        <div className="flex items-start justify-between gap-2">
          <dt className="text-[#475569] print:text-black shrink-0">Metode</dt>
          <dd className="text-right">{transaction.paymentMethod}</dd>
        </div>
        {transaction.paymentDetail.trim() && (
          <div className="flex items-start justify-between gap-2">
            <dt className="text-[#475569] print:text-black shrink-0">Tujuan/Ket.</dt>
            <dd className="text-right break-all max-w-[62%]">
              {transaction.paymentDetail.trim()}
            </dd>
          </div>
        )}
        <div className="flex items-start justify-between gap-2 pt-0.5">
          <dt className="text-[#475569] print:text-black shrink-0">Status</dt>
          <dd className="text-right font-bold">{statusText}</dd>
        </div>
        {transaction.status === 'Terverifikasi' &&
          transaction.verifiedConfirmed &&
          showVerifiedTime &&
          transaction.verifiedAt && (
            <div className="flex items-start justify-between gap-2">
              <dt className="text-[#475569] print:text-black shrink-0">Konfirmasi</dt>
              <dd className="text-right text-[0.92em]">
                {formatVerificationTimestamp(transaction.verifiedAt)}
              </dd>
            </div>
          )}
      </dl>

      <div className="border-t border-dashed border-[#64748B] print:border-black my-2.5" />

      {/* Rincian Nominal */}
      <dl className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#475569] print:text-black">Nominal</dt>
          <dd className="text-right font-medium">{formatRupiah(transaction.amount)}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#475569] print:text-black">Biaya Admin</dt>
          <dd className="text-right font-medium">{formatRupiah(transaction.adminFee)}</dd>
        </div>
      </dl>

      <div className="border-t border-dashed border-[#64748B] print:border-black my-2" />

      <div
        className={`flex items-center justify-between gap-2 font-bold ${
          is80 ? 'text-[14px]' : 'text-[12.5px]'
        }`}
      >
        <span>TOTAL BAYAR</span>
        <span>{formatRupiah(total)}</span>
      </div>

      <div className="border-t-2 border-double border-[#0F172A] print:border-black mt-2.5 mb-2.5" />

      {/* Keterangan tambahan */}
      {transaction.notes.trim() && (
        <>
          <div className="space-y-0.5 text-[0.95em]">
            <p className="font-semibold">Keterangan:</p>
            <p className="text-[#334155] print:text-black whitespace-pre-wrap break-words">
              {transaction.notes.trim()}
            </p>
          </div>
          <div className="border-t border-dashed border-[#64748B] print:border-black my-2.5" />
        </>
      )}

      {/* Catatan Referensi Verifikasi */}
      {transaction.status === 'Terverifikasi' &&
        transaction.verifiedConfirmed &&
        transaction.verifiedNote?.trim() && (
          <>
            <div className="space-y-0.5 text-[0.92em]">
              <p className="font-semibold">Ref. Verifikasi:</p>
              <p className="text-[#334155] print:text-black break-words">
                {transaction.verifiedNote.trim()}
              </p>
            </div>
            <div className="border-t border-dashed border-[#64748B] print:border-black my-2.5" />
          </>
        )}

      {/* Footer */}
      <footer className="text-center text-[#334155] print:text-black space-y-1 pt-0.5">
        <p className="break-words">
          {transaction.footerMessage.trim() || 'Terima kasih atas kepercayaan Anda.'}
        </p>
        <p className="text-[0.88em]">Simpan struk ini sebagai bukti sah</p>
      </footer>
    </article>
  );
}
