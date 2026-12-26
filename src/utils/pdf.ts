import { jsPDF } from 'jspdf';
import type { PaperSize, StoreSettings, Transaction } from '../types/receipt';
import {
  formatIndonesianDate,
  formatRupiah,
  formatVerificationTimestamp,
} from './format';

export function downloadReceiptPdf(
  tx: Transaction,
  paperSize: PaperSize = tx.paperSize,
  settings?: Pick<StoreSettings, 'showStoreAddress' | 'showVerificationTime'>
): void {
  const is80 = paperSize === '80mm';
  const widthMm = is80 ? 80 : 58;
  const marginMm = is80 ? 5 : 3.8;
  const contentWidth = widthMm - marginMm * 2;
  const lineHeight = is80 ? 4.3 : 3.7;
  const baseFontSize = is80 ? 8.5 : 7.2;

  // Estimate height accurately by pre-measuring wrapped lines with a temp doc
  const measureDoc = new jsPDF({ unit: 'mm', format: [widthMm, 200] });
  measureDoc.setFont('courier', 'normal');
  measureDoc.setFontSize(baseFontSize);

  const storeTitle = (tx.storeName.trim() || 'Nama Toko').toUpperCase();
  measureDoc.setFontSize(baseFontSize + (is80 ? 3 : 2.2));
  const titleLines: string[] = measureDoc.splitTextToSize(storeTitle, contentWidth);

  measureDoc.setFontSize(baseFontSize - 0.6);
  const addressLines: string[] =
    settings?.showStoreAddress !== false && tx.storeAddress.trim()
      ? measureDoc.splitTextToSize(tx.storeAddress.trim(), contentWidth)
      : [];

  measureDoc.setFontSize(baseFontSize);
  const notesLines: string[] = tx.notes.trim()
    ? measureDoc.splitTextToSize(tx.notes.trim(), contentWidth)
    : [];
  const verifiedNoteLines: string[] =
    tx.status === 'Terverifikasi' && tx.verifiedNote?.trim()
      ? measureDoc.splitTextToSize(tx.verifiedNote.trim(), contentWidth)
      : [];
  const footerText = tx.footerMessage.trim() || 'Terima kasih atas transaksi Anda.';
  const footerLines: string[] = measureDoc.splitTextToSize(footerText, contentWidth);

  let estimatedHeight = marginMm * 2 + 12;
  estimatedHeight += titleLines.length * (lineHeight + 1.2);
  estimatedHeight += addressLines.length * (lineHeight - 0.5);
  if (tx.storePhone.trim()) estimatedHeight += lineHeight;
  estimatedHeight += 12; // Header dividers + "BUKTI TRANSAKSI"
  estimatedHeight += 6 * lineHeight; // Transaction metadata rows
  if (tx.paymentDetail.trim()) estimatedHeight += lineHeight;
  if (
    tx.status === 'Terverifikasi' &&
    tx.verifiedConfirmed &&
    settings?.showVerificationTime !== false &&
    tx.verifiedAt
  ) {
    estimatedHeight += lineHeight;
  }
  estimatedHeight += 20; // Totals + dividers
  if (notesLines.length > 0) estimatedHeight += lineHeight + notesLines.length * lineHeight + 4;
  if (verifiedNoteLines.length > 0) {
    estimatedHeight += lineHeight + verifiedNoteLines.length * lineHeight + 4;
  }
  estimatedHeight += footerLines.length * lineHeight + 12;

  const finalHeight = Math.max(92, Math.ceil(estimatedHeight));

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [widthMm, finalHeight],
  });

  let y = marginMm + 4;
  const centerX = widthMm / 2;

  const drawDashed = () => {
    doc.setDrawColor(100, 116, 139);
    doc.setLineDashPattern([1, 1], 0);
    doc.setLineWidth(0.25);
    doc.line(marginMm, y, widthMm - marginMm, y);
    doc.setLineDashPattern([], 0);
    y += 3.6;
  };

  const drawSolidDouble = () => {
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.3);
    doc.line(marginMm, y, widthMm - marginMm, y);
    doc.line(marginMm, y + 0.8, widthMm - marginMm, y + 0.8);
    y += 4.2;
  };

  const drawRow = (label: string, value: string, bold = false) => {
    doc.setFont('courier', bold ? 'bold' : 'normal');
    doc.setFontSize(baseFontSize);
    doc.setTextColor(15, 23, 42);
    doc.text(label, marginMm, y);
    doc.text(value, widthMm - marginMm, y, { align: 'right' });
    y += lineHeight;
  };

  // Store Header
  doc.setFont('courier', 'bold');
  doc.setFontSize(baseFontSize + (is80 ? 3 : 2.2));
  doc.setTextColor(15, 23, 42);
  for (const line of titleLines) {
    doc.text(line, centerX, y, { align: 'center' });
    y += lineHeight + 0.8;
  }

  doc.setFont('courier', 'normal');
  doc.setFontSize(baseFontSize - 0.6);
  doc.setTextColor(51, 65, 85);
  for (const line of addressLines) {
    doc.text(line, centerX, y, { align: 'center' });
    y += lineHeight - 0.5;
  }
  if (tx.storePhone.trim()) {
    doc.text(`Telp/WA: ${tx.storePhone.trim()}`, centerX, y, { align: 'center' });
    y += lineHeight - 0.2;
  }

  y += 1.2;
  drawSolidDouble();

  doc.setFont('courier', 'bold');
  doc.setFontSize(baseFontSize);
  doc.setTextColor(15, 23, 42);
  doc.text('BUKTI TRANSAKSI', centerX, y, { align: 'center' });
  y += 3.2;
  drawDashed();

  // Transaction details
  drawRow('No. Transaksi', tx.transactionNumber || '-');
  drawRow('Tanggal', formatIndonesianDate(tx.date));
  drawRow('Jam', `${tx.time || '-'} WIB`);
  drawRow('Pelanggan', tx.customerName.trim() || 'Individu');
  drawRow('Metode', tx.paymentMethod);
  if (tx.paymentDetail.trim()) {
    drawRow('Tujuan/Ket.', tx.paymentDetail.trim().slice(0, is80 ? 28 : 19));
  }
  drawRow('Status', tx.status.toUpperCase(), true);

  if (
    tx.status === 'Terverifikasi' &&
    tx.verifiedConfirmed &&
    settings?.showVerificationTime !== false &&
    tx.verifiedAt
  ) {
    drawRow('Konfirmasi', formatVerificationTimestamp(tx.verifiedAt));
  }

  y += 0.5;
  drawDashed();

  // Amounts
  drawRow('Nominal', formatRupiah(tx.amount));
  drawRow('Biaya Admin', formatRupiah(tx.adminFee));
  drawDashed();
  doc.setFont('courier', 'bold');
  doc.setFontSize(baseFontSize + (is80 ? 1.5 : 1));
  doc.text('TOTAL BAYAR', marginMm, y + 0.5);
  doc.text(formatRupiah(tx.amount + tx.adminFee), widthMm - marginMm, y + 0.5, { align: 'right' });
  y += lineHeight + 1.8;
  drawSolidDouble();

  // Notes
  if (notesLines.length > 0) {
    doc.setFont('courier', 'bold');
    doc.setFontSize(baseFontSize - 0.3);
    doc.text('Keterangan:', marginMm, y);
    y += lineHeight - 0.3;
    doc.setFont('courier', 'normal');
    for (const l of notesLines) {
      doc.text(l, marginMm, y);
      y += lineHeight - 0.2;
    }
    y += 1.2;
    drawDashed();
  }

  if (verifiedNoteLines.length > 0) {
    doc.setFont('courier', 'bold');
    doc.setFontSize(baseFontSize - 0.3);
    doc.text('Ref. Verifikasi:', marginMm, y);
    y += lineHeight - 0.3;
    doc.setFont('courier', 'normal');
    for (const l of verifiedNoteLines) {
      doc.text(l, marginMm, y);
      y += lineHeight - 0.2;
    }
    y += 1.2;
    drawDashed();
  }

  // Footer
  doc.setFont('courier', 'normal');
  doc.setFontSize(baseFontSize - 0.5);
  doc.setTextColor(51, 65, 85);
  for (const l of footerLines) {
    doc.text(l, centerX, y, { align: 'center' });
    y += lineHeight - 0.4;
  }
  doc.text('Simpan struk ini sebagai bukti sah', centerX, y, { align: 'center' });

  const safeFileNum = (tx.transactionNumber || 'struk').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${safeFileNum}_${paperSize}.pdf`);
}
