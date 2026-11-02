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

const PW = 595;
const PH = 842;
const M = 40;
const CW = PW - 2 * M;

const C_BLACK = rgb(0, 0, 0);
const C_GRAY = rgb(0.45, 0.45, 0.45);
const C_LGRAY = rgb(0.85, 0.85, 0.85);
const C_GREEN = rgb(0.13, 0.55, 0.13);
const C_PANEL = rgb(0.96, 0.97, 0.98);

const fmt$ = val => `$${(Number(val) || 0).toFixed(2)}`;

const safeFilePart = value => String(value ?? '').replace(/[^A-Za-z0-9_-]/g, '');

export const paymentReceiptFileName = receipt => {
  const wo = safeFilePart(receipt?.workOrderNumber) || 'WO';
  const ref =
    safeFilePart(receipt?.referenceId) ||
    safeFilePart(receipt?.transactionId) ||
    moment(receipt?.paidAt).format('YYYYMMDDHHmmss');
  return `PaymentReceipt_${wo}_${ref}.pdf`;
};

export async function generatePaymentReceiptPdf(receipt = {}) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.addPage([PW, PH]);
  let y = PH - M;

  const title = 'Payment Receipt';
  page.drawText(title, { x: (PW - bold.widthOfTextAtSize(title, 18)) / 2, y: y - 18, size: 18, font: bold, color: C_BLACK });
  y -= 34;

  const paidAt = moment(receipt.paidAt).format('MMMM D, YYYY h:mm A');
  page.drawText(paidAt, { x: (PW - font.widthOfTextAtSize(paidAt, 9)) / 2, y, size: 9, font, color: C_GRAY });
  y -= 24;

  const PANEL_H = 70;
  page.drawRectangle({ x: M, y: y - PANEL_H, width: CW, height: PANEL_H, color: C_PANEL, borderColor: C_LGRAY, borderWidth: 0.5 });
  page.drawText('AMOUNT PAID', { x: M + 14, y: y - 22, size: 9, font, color: C_GRAY });
  page.drawText(fmt$(receipt.amount), { x: M + 14, y: y - 50, size: 24, font: bold, color: C_BLACK });
  const status = 'PAID';
  const statusW = bold.widthOfTextAtSize(status, 11) + 20;
  page.drawRectangle({ x: M + CW - statusW - 14, y: y - 45, width: statusW, height: 22, borderColor: C_GREEN, borderWidth: 1 });
  page.drawText(status, { x: M + CW - statusW - 4, y: y - 38, size: 11, font: bold, color: C_GREEN });
  y -= PANEL_H + 24;

  const rows = [
    ['Work Order #', receipt.workOrderNumber],
    ['Customer', receipt.customerName],
    ['Payment Method', receipt.methodLabel],
    ['Transaction ID', receipt.transactionId],
    ['Reference', receipt.referenceId],
    ['Paid By', receipt.payerName],
    ['Payer Email', receipt.payerEmail],
    ['Remaining Balance', receipt.remainingAmount != null ? fmt$(receipt.remainingAmount) : null],
  ].filter(([, value]) => value != null && String(value).trim() !== '');

  const ROW_H = 24;
  rows.forEach(([label, value]) => {
    page.drawText(label, { x: M, y: y - 15, size: 10, font, color: C_GRAY });
    const text = String(value);
    page.drawText(text, { x: M + CW - bold.widthOfTextAtSize(text, 10), y: y - 15, size: 10, font: bold, color: C_BLACK });
    page.drawLine({ start: { x: M, y: y - ROW_H }, end: { x: M + CW, y: y - ROW_H }, color: C_LGRAY, thickness: 0.5 });
    y -= ROW_H;
  });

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
