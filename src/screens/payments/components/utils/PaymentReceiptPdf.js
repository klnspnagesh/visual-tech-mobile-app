import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';
import moment from 'moment';
import { EventRegister } from 'react-native-event-listeners';
import { uint8ToBase64 } from './PaymentInvoicePdf';
import { uploadMediaToBlob } from '../../../../services/AttachmentServices';
import { generateUuidGlobal } from '../../../../services/Uuid';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import { notesTagsTypes } from '../../../../utils/constants';
import { renameText } from '../../../../Hooks/usePageNames';

// US Letter. Layout positions below are distances from the top of the page.
const PW = 612;
const PH = 792;
const M = 48;
const CW = PW - 2 * M;

const HEADER_H = 110;
const FOOTER_BAND_H = 7;
const ROW_STEP = 24;
const ROW_BASELINE = 23;
const LINE_H = 14;

const C_BRAND = rgb(0.24, 0.51, 0.77);
const C_WHITE = rgb(1, 1, 1);
const C_TEXT = rgb(0.23, 0.23, 0.25);
const C_MUTED = rgb(0.47, 0.49, 0.53);
const C_DIVIDER = rgb(0.86, 0.87, 0.89);
const C_GREEN = rgb(0.18, 0.65, 0.3);
const C_PANEL = rgb(0.96, 0.965, 0.98);
const C_PANEL_BORDER = rgb(0.88, 0.89, 0.91);

const fmt$ = val => `$${(Number(val) || 0).toFixed(2)}`;

const hasValue = value => value != null && String(value).trim() !== '';

const safeFilePart = value => String(value ?? '').replace(/[^A-Za-z0-9_-]/g, '');

export const paymentReceiptFileName = receipt => {
  const wo = safeFilePart(receipt?.workOrderNumber) || 'WO';
  const ref =
    safeFilePart(receipt?.referenceId) ||
    safeFilePart(receipt?.transactionId) ||
    moment(receipt?.paidAt).format('YYYYMMDDHHmmss');
  return `PaymentReceipt_${wo}_${ref}.pdf`;
};

const roundedRectPath = (w, h, r) =>
  `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} ` +
  `H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`;

// Splits on spaces, then hard-breaks any word still wider than maxW (emails, ids).
const wrapText = (text, font, size, maxW) => {
  const fits = s => font.widthOfTextAtSize(s, size) <= maxW;
  const lines = [];
  let line = '';
  String(text)
    .split(/\s+/)
    .forEach(word => {
      const candidate = line ? `${line} ${word}` : word;
      if (fits(candidate)) {
        line = candidate;
        return;
      }
      if (line) lines.push(line);
      line = '';
      let rest = word;
      while (!fits(rest)) {
        let i = rest.length - 1;
        while (i > 1 && !fits(rest.slice(0, i))) i--;
        lines.push(rest.slice(0, i));
        rest = rest.slice(i);
      }
      line = rest;
    });
  if (line) lines.push(line);
  return lines;
};

export async function generatePaymentReceiptPdf(receipt = {}) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.addPage([PW, PH]);
  const at = top => PH - top;

  const drawRight = (text, right, top, size, f, color) =>
    page.drawText(text, { x: right - f.widthOfTextAtSize(text, size), y: at(top), size, font: f, color });

  const receiptNo = receipt.referenceId || receipt.transactionId;
  const paidAt = moment(receipt.paidAt);

  // Header band
  page.drawRectangle({ x: 0, y: at(HEADER_H), width: PW, height: HEADER_H, color: C_BRAND });
  page.drawText('Payment Receipt', { x: M, y: at(59), size: 24, font: bold, color: C_WHITE });
  if (hasValue(receiptNo)) {
    page.drawText(`Receipt No.  ${receiptNo}`, { x: M, y: at(82), size: 11, font, color: C_WHITE });
  }
  drawRight(paidAt.format('MMMM D, YYYY'), M + CW, 82, 11, font, C_WHITE);

  // Amount panel
  const PANEL_TOP = 140;
  const PANEL_H = 92;
  page.drawSvgPath(roundedRectPath(CW, PANEL_H, 6), {
    x: M,
    y: at(PANEL_TOP),
    color: C_PANEL,
    borderColor: C_PANEL_BORDER,
    borderWidth: 0.75,
  });
  page.drawText('AMOUNT PAID', { x: M + 20, y: at(171), size: 10, font, color: C_MUTED });
  page.drawText(fmt$(receipt.amount), { x: M + 20, y: at(210), size: 30, font: bold, color: C_TEXT });

  const BADGE_W = 101;
  const BADGE_H = 37;
  const badgeX = M + CW - 19 - BADGE_W;
  const badgeTop = 168;
  page.drawSvgPath(roundedRectPath(BADGE_W, BADGE_H, 5), {
    x: badgeX,
    y: at(badgeTop),
    borderColor: C_GREEN,
    borderWidth: 1.5,
  });
  const status = 'PAID';
  page.drawText(status, {
    x: badgeX + (BADGE_W - bold.widthOfTextAtSize(status, 18)) / 2,
    y: at(badgeTop + 25),
    size: 18,
    font: bold,
    color: C_GREEN,
  });

  const drawSectionTitle = (title, baseline) => {
    page.drawText(title, { x: M, y: at(baseline), size: 13, font: bold, color: C_TEXT });
    page.drawLine({
      start: { x: M, y: at(baseline + 10) },
      end: { x: M + CW, y: at(baseline + 10) },
      thickness: 0.75,
      color: C_DIVIDER,
    });
    return baseline + 10;
  };

  // Returns the top of the space below the last row.
  const drawRows = (rows, top) => {
    let t = top;
    rows.forEach(([builtInLabel, value]) => {
      const label = renameText(builtInLabel);
      const baseline = t + ROW_BASELINE;
      page.drawText(label, { x: M, y: at(baseline), size: 11, font, color: C_MUTED });
      const maxW = CW - font.widthOfTextAtSize(label, 11) - 24;
      const lines = wrapText(value, bold, 11, maxW);
      lines.forEach((line, i) => drawRight(line, M + CW, baseline + i * LINE_H, 11, bold, C_TEXT));
      t += ROW_STEP + (lines.length - 1) * LINE_H;
    });
    return t;
  };

  const detailRows = [
    ['Receipt No.', receiptNo],
    ['Paid On', receipt.paidAt ? paidAt.format('MMM D, YYYY  h:mm A') : null],
    ['Work Order', receipt.workOrderNumber],
    ['Customer', receipt.customerName],
    ['Customer ID', receipt.customerId],
    ['Paid By', receipt.payerName],
    ['Payer Email', receipt.payerEmail],
    ['Payment Method', receipt.methodLabel],
    ['Transaction ID', receipt.transactionId],
  ].filter(([, value]) => hasValue(value));

  let t = drawSectionTitle('Payment Details', 270);
  t = drawRows(detailRows, t);

  const balanceRows = [
    ['Total Amount', receipt.totalAmount != null ? fmt$(receipt.totalAmount) : null],
    ['Previously Paid', receipt.previouslyPaid != null ? fmt$(receipt.previouslyPaid) : null],
    ['This Payment', fmt$(receipt.amount)],
  ].filter(([, value]) => hasValue(value));

  t = drawSectionTitle('Balance Summary', t + 44);
  t = drawRows(balanceRows, t);

  if (receipt.remainingAmount != null) {
    const bandTop = t + 13;
    const BAND_H = 26;
    page.drawRectangle({ x: M, y: at(bandTop + BAND_H), width: CW, height: BAND_H, color: C_PANEL });
    page.drawText('Remaining Balance', { x: M + 10, y: at(bandTop + 17), size: 11, font: bold, color: C_TEXT });
    drawRight(fmt$(receipt.remainingAmount), M + CW - 10, bandTop + 17, 11, bold, C_TEXT);
    t = bandTop + BAND_H;
  }

  // Footer
  const thanksTop = Math.max(722, t + 50);
  const thanks = 'Thank you for your payment!';
  page.drawText(thanks, { x: (PW - bold.widthOfTextAtSize(thanks, 12)) / 2, y: at(thanksTop), size: 12, font: bold, color: C_TEXT });
  const note = 'This receipt was generated electronically and is valid without a signature.';
  page.drawText(note, { x: (PW - font.widthOfTextAtSize(note, 9)) / 2, y: at(thanksTop + 19), size: 9, font, color: C_MUTED });
  page.drawRectangle({ x: 0, y: 0, width: PW, height: FOOTER_BAND_H, color: C_BRAND });

  const bytes = await pdfDoc.save();
  const dir = Platform.OS === 'android' ? RNFS.CachesDirectoryPath : RNFS.TemporaryDirectoryPath;
  const fileName = paymentReceiptFileName(receipt);
  const path = `${dir}/${fileName}`;
  await RNFS.writeFile(path, uint8ToBase64(bytes), 'base64');
  return { path, fileName };
}

export async function attachPaymentReceiptToWorkOrder({ filePath, fileName, sono }) {
  const localId = await generateUuidGlobal();
  const result = await uploadMediaToBlob(
    filePath.startsWith('file://') ? filePath : `file://${filePath}`,
    {
      reference_id: sono,
      reference_type: notesTagsTypes.work_order,
      work_order_id: sono,
      uuid_uuid: localId,
      file_name: fileName,
      file_type: 'application/pdf',
    },
    null,
  );
  if (result?.attachmentRecord) {
    const { attachmentRecord, sasUrl, localPath } = result;
    EventRegister.emit('EventListener for Library add', {
      ...attachmentRecord,
      file_path: attachmentRecord?.path_url,
      original_file_path: localPath || sasUrl,
      id: attachmentRecord?.attachment_id,
      local_id: localId,
    });
    useWorkOrderListStore.getState().getWoStatsBasedOnId(attachmentRecord?.work_order_id, { attachment: true });
  }
  return result;
}
