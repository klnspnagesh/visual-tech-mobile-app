import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import RNFS from 'react-native-fs';
import { Platform, Image } from 'react-native';
import moment from 'moment';
import { BASE64_CHARS } from '../../../../utils/constants';
import { renameText } from '../../../../Hooks/usePageNames';

// ── Page constants (portrait A4) ─────────────────────────────────────────────
const PW = 595;
const PH = 842;
const M  = 30;
const CW = PW - 2 * M; // 535

// ── Colours ───────────────────────────────────────────────────────────────────
const C_WHITE        = rgb(1,    1,    1   );
const C_BLACK        = rgb(0,    0,    0   );
const C_GRAY         = rgb(0.45, 0.45, 0.45);
const C_LGRAY        = rgb(0.85, 0.85, 0.85);
const C_THEAD        = rgb(0.18, 0.49, 0.80);
const C_ALT          = rgb(0.95, 0.96, 0.98);
const C_RED          = rgb(0.85, 0.15, 0.15);
const C_ORANGE       = rgb(0.97, 0.65, 0.04);
const C_ORANGE_LIGHT = rgb(1.0,  0.97, 0.91);
const C_GREEN        = rgb(0.13, 0.55, 0.13);
const C_BEIGE        = rgb(0.99, 0.97, 0.93);
const C_SECTION_BG   = rgb(0.93, 0.93, 0.95);

// ── Default data ──────────────────────────────────────────────────────────────
const DEFAULT_SECTIONS = [
  {
    label: 'PARTS', count: 3, subtotal: 785.75,
    items: [
      { description: 'Delfield 1708801 Door Gasket, Full Door, Reach-In', price: 280.75, qty: 1, status: 'UNPAID' },
      { description: '60M61 Rollout Switch, Manual Reset, SPST, 290F',    price: 55.53,  qty: 1, status: 'UNPAID' },
      { description: 'Panasonic 454328 Electric Motor',                    price: 450.00, qty: 1, status: 'UNPAID' },
    ],
  },
  {
    label: 'LABOR', count: 2, subtotal: 600.00,
    items: [
      { description: 'Customer Deposit',  price: 250, qty: 1, status: 'UNPAID' },
      { description: 'Consultation Fee',  price: 150, qty: 1, status: 'UNPAID' },
    ],
  },
  {
    label: 'MISCELLANEOUS', count: 1, subtotal: 300.00,
    items: [
      { description: 'Installation Fee', price: 300, qty: 1, status: 'PAID' },
    ],
  },
];

const DEFAULT_SUMMARY = {
  parts: 785.75,
  labors: 600,
  miscellaneous: 300,
  total: 1685.75,
  totalDue: 1385.75,
};

// ── Helpers ───────────────────────────────────────────────────────────────────
// React Native/Hermes has no global btoa, so encode manually.
export function uint8ToBase64(bytes) {
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];
    result += BASE64_CHARS[b0 >> 2];
    result += BASE64_CHARS[((b0 & 0x03) << 4) | (b1 === undefined ? 0 : b1 >> 4)];
    result += b1 === undefined ? '=' : BASE64_CHARS[((b1 & 0x0f) << 2) | (b2 === undefined ? 0 : b2 >> 6)];
    result += b2 === undefined ? '=' : BASE64_CHARS[b2 & 0x3f];
  }
  return result;
}

function clip(v, maxLen) {
  const s = v == null ? '—' : String(v);
  return s.length > maxLen ? s.slice(0, maxLen - 1) + '…' : s;
}

function fmt$(val) {
  if (val == null) return '$0.00';
  return `$${Number(val).toFixed(2)}`;
}

// ── Main export ───────────────────────────────────────────────────────────────
export async function generatePaymentInvoicePdf(data = {}) {
  const co        = data.company          ?? {};
  const inv       = data.invoice          ?? {};
  const cust      = data.customer         ?? {};
  const wo        = data.workOrderSummary ?? {};
  const secs      = data.sections         ?? DEFAULT_SECTIONS;
  const sum       = data.invoiceSummary   ?? DEFAULT_SUMMARY;
  const pr        = data.paymentRequest   ?? {};
  const notesText = data.notes
    ?? 'Payment is due within 30 days. Please include invoice number with your payment. Thank you for your business!';
  const billDate  = data.billDate ?? moment().format('DD.MM.YYYY');

  const pdfDoc = await PDFDocument.create();
  const font   = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold   = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let logoImage = null;
  try {
    const src = Image.resolveAssetSource(require('../../../../assets/Images/vtLogo.png'));
    const res = await fetch(src.uri);
    const buf = await res.arrayBuffer();
    logoImage = await pdfDoc.embedPng(new Uint8Array(buf));
  } catch (_) {}

  const page = pdfDoc.addPage([PW, PH]);
  let y = PH - M; // cursor: PDF y measured from bottom, starts near top

  // ── Title ─────────────────────────────────────────────────────────────────
  const titleText = `Bill ${billDate}`;
  const titleW = bold.widthOfTextAtSize(titleText, 14);
  page.drawText(titleText, { x: (PW - titleW) / 2, y: y - 14, size: 14, font: bold, color: C_BLACK });
  y -= 28;

  // ── Company + Invoice meta ─────────────────────────────────────────────────
  const compName = co.name    ?? '9PACK SOFTWARE';
  const compAddr = co.address ?? '514 Market Loop Road West, Dundee, Illinois 60118';
  const compPhn  = co.phone   ?? '847-370-8533';
  const compMail = co.email   ?? '9pack@9packsoftware.com';

  const LOGO_W = 36, LOGO_H = 36;
  if (logoImage) {
    page.drawImage(logoImage, { x: M, y: y - LOGO_H, width: LOGO_W, height: LOGO_H });
  } else {
    page.drawRectangle({ x: M, y: y - LOGO_H, width: LOGO_W, height: LOGO_H, borderColor: C_LGRAY, borderWidth: 1, color: C_WHITE });
    const nLabel = '9';
    page.drawText(nLabel, { x: M + 12, y: y - LOGO_H + 10, size: 18, font: bold, color: C_THEAD });
  }

  const cTX = M + LOGO_W + 8;
  page.drawText(compName, { x: cTX, y: y - 8,  size: 11, font: bold, color: C_BLACK });
  page.drawText(compAddr, { x: cTX, y: y - 21, size: 7.5, font, color: C_GRAY });
  page.drawText(compPhn,  { x: cTX, y: y - 32, size: 7.5, font, color: C_GRAY });
  page.drawText(compMail, { x: cTX, y: y - 43, size: 7.5, font, color: C_GRAY });

  const invNum  = inv.number          ?? 'INV-2024-0342';
  const invWO   = inv.workOrderNumber ?? '000929';
  const invDate = inv.date            ?? moment().format('MMMM D, YYYY');
  const invStat = inv.status          ?? 'Pending Payment';

  const rX = PW - M - 175;
  page.drawText(`Invoice #${invNum}`,    { x: rX, y: y - 8,  size: 8, font: bold, color: C_BLACK });
  page.drawText(`${renameText('Work Order #')}${invWO}`, { x: rX, y: y - 21, size: 8, font: bold, color: C_BLACK });
  page.drawText(invDate,                 { x: rX, y: y - 34, size: 8, font,       color: C_BLACK });

  const badgeW = font.widthOfTextAtSize(invStat, 8) + 16;
  page.drawRectangle({ x: rX, y: y - 50, width: badgeW, height: 14, borderColor: C_ORANGE, borderWidth: 1, color: C_WHITE });
  page.drawText(invStat, { x: rX + 8, y: y - 47, size: 8, font, color: C_ORANGE });

  y -= 58;

  // ── Horizontal divider ────────────────────────────────────────────────────
  page.drawLine({ start: { x: M, y }, end: { x: PW - M, y }, color: C_LGRAY, thickness: 0.5 });
  y -= 14;

  // ── Customer ──────────────────────────────────────────────────────────────
  const custCo   = cust.company ?? 'Authorized Commercial Equipment';
  const custName = cust.name    ?? 'Michael Chang';
  const custAddr = cust.address ?? 'New York, NY 10001';
  const custMail = cust.email   ?? 'michael.chang@email.com';

  page.drawText(renameText('CUSTOMER'), { x: M, y: y - 8, size: 8, font, color: C_GRAY });
  y -= 8;
  page.drawText(custCo,   { x: M, y: y - 12, size: 10, font: bold, color: C_BLACK });
  page.drawText(custName, { x: M, y: y - 25, size: 9,  font,       color: C_BLACK });
  page.drawText(custAddr, { x: M, y: y - 37, size: 9,  font,       color: C_BLACK });
  page.drawText(custMail, { x: M, y: y - 49, size: 9,  font,       color: C_GRAY  });
  y -= 62;

  // ── Work Order Summary box ────────────────────────────────────────────────
  const WO_H = 68;
  page.drawRectangle({ x: M, y: y - WO_H, width: CW, height: WO_H, borderColor: C_LGRAY, borderWidth: 0.5, color: C_WHITE });
  page.drawText(renameText('WORK ORDER SUMMARY'), { x: M + 8, y: y - 12, size: 8.5, font: bold, color: C_BLACK });
  page.drawText(clip(wo.description ?? 'Diagnose and repair a malfunctioning thermostat in a Vulcan convection oven.', 92), { x: M + 8, y: y - 27, size: 8, font, color: C_BLACK });
  page.drawText(clip(wo.notes  ?? 'Heating element replaced and temperature calibrated.', 92),          { x: M + 8, y: y - 40, size: 8, font, color: C_BLACK });
  page.drawText(clip(wo.result ?? 'Replaced heating element; calibrated to 350°F.', 92),                { x: M + 8, y: y - 53, size: 8, font, color: C_BLACK });
  y -= WO_H + 8;

  // ── Line items table ──────────────────────────────────────────────────────
  const DESC_W = 295, PRICE_W = 80, QTY_W = 60, STAT_W = 100; // sum = 535 = CW
  const tX     = M;
  const ROW_H  = 16;
  const HDR_H  = 20;

  // Header row
  page.drawRectangle({ x: tX, y: y - HDR_H, width: CW, height: HDR_H, color: C_THEAD });
  page.drawText('Description', { x: tX + 4,                              y: y - HDR_H + 7, size: 7.5, font: bold, color: C_WHITE });
  page.drawText('Price',       { x: tX + DESC_W + 4,                    y: y - HDR_H + 7, size: 7.5, font: bold, color: C_WHITE });
  page.drawText('Qty',         { x: tX + DESC_W + PRICE_W + 4,          y: y - HDR_H + 7, size: 7.5, font: bold, color: C_WHITE });
  page.drawText('Status',      { x: tX + DESC_W + PRICE_W + QTY_W + 4, y: y - HDR_H + 7, size: 7.5, font: bold, color: C_WHITE });
  y -= HDR_H;

  secs.forEach(sec => {
    // Section category row
    const secLabel  = `${renameText(sec.label ?? '')} (${sec.count ?? (sec.items ?? []).length})`;
    const subTotStr = `Subtotal ${fmt$(sec.subtotal)}`;
    page.drawRectangle({ x: tX, y: y - ROW_H, width: CW, height: ROW_H, color: C_SECTION_BG });
    page.drawText(secLabel, { x: tX + 4, y: y - ROW_H + 5, size: 8, font: bold, color: C_BLACK });
    const stW = bold.widthOfTextAtSize(subTotStr, 8);
    page.drawText(subTotStr, { x: tX + CW - stW - 4, y: y - ROW_H + 5, size: 8, font: bold, color: C_BLACK });
    y -= ROW_H;

    (sec.items ?? []).forEach((item, iIdx) => {
      if (iIdx % 2 === 1) {
        page.drawRectangle({ x: tX, y: y - ROW_H, width: CW, height: ROW_H, color: C_ALT });
      }
      page.drawText(clip(item.description ?? '', 65), { x: tX + 4, y: y - ROW_H + 5, size: 7, font, color: C_BLACK });
      page.drawText(fmt$(item.price),                  { x: tX + DESC_W + 4,           y: y - ROW_H + 5, size: 7, font, color: C_BLACK });
      page.drawText(String(item.qty ?? 1),              { x: tX + DESC_W + PRICE_W + 4, y: y - ROW_H + 5, size: 7, font, color: C_BLACK });
      const stColor = String(item.status ?? '').toUpperCase() === 'PAID' ? C_GREEN : C_RED;
      page.drawText(String(item.status ?? 'UNPAID'), { x: tX + DESC_W + PRICE_W + QTY_W + 4, y: y - ROW_H + 5, size: 7, font, color: stColor });
      y -= ROW_H;
    });
  });

  y -= 8;

  // ── Invoice Summary box ───────────────────────────────────────────────────
  const SUM_H = 90;
  page.drawRectangle({ x: M, y: y - SUM_H, width: CW, height: SUM_H, borderColor: C_LGRAY, borderWidth: 0.5, color: C_WHITE });

  const sLX = M + 8;
  const sRX = M + CW - 8;
  let sy = y - 13;

  page.drawText('INVOICE SUMMARY', { x: sLX, y: sy, size: 8.5, font: bold, color: C_BLACK });
  sy -= 15;

  [
    { label: 'PARTS',         val: fmt$(sum.parts) },
    { label: 'LABORS',        val: fmt$(sum.labors) },
    { label: 'MISCELLANEOUS', val: fmt$(sum.miscellaneous) },
  ].forEach(row => {
    page.drawText(renameText(row.label), { x: sLX, y: sy, size: 8, font, color: C_BLACK });
    const vw = font.widthOfTextAtSize(row.val, 8);
    page.drawText(row.val, { x: sRX - vw, y: sy, size: 8, font, color: C_BLACK });
    sy -= 12;
  });

  page.drawLine({ start: { x: M + 4, y: sy + 7 }, end: { x: M + CW - 4, y: sy + 7 }, color: C_LGRAY, thickness: 0.5 });
  sy -= 5;

  const totalStr = fmt$(sum.total);
  page.drawText('Total', { x: sLX, y: sy, size: 9, font: bold, color: C_BLACK });
  const twW = bold.widthOfTextAtSize(totalStr, 9);
  page.drawText(totalStr, { x: sRX - twW, y: sy, size: 9, font: bold, color: C_BLACK });
  sy -= 13;

  const dueStr = fmt$(sum.totalDue);
  page.drawText('TOTAL DUE', { x: sLX, y: sy, size: 9.5, font: bold, color: C_RED });
  const duW = bold.widthOfTextAtSize(dueStr, 9.5);
  page.drawText(dueStr, { x: sRX - duW, y: sy, size: 9.5, font: bold, color: C_RED });

  y -= SUM_H + 8;

  // ── Payment Request section ───────────────────────────────────────────────
  const PR_H   = 78;
  const QR_SZ  = PR_H - 8;
  const qrX    = M + CW - QR_SZ - 4;
  const qrY    = y - PR_H + 4;

  page.drawRectangle({ x: M, y: y - PR_H, width: CW, height: PR_H, borderColor: C_LGRAY, borderWidth: 0.5, color: C_BEIGE });

  const prWO  = pr.workOrderNumber ?? invWO;
  const prInv = pr.invoiceNumber   ?? invNum;
  const prAmt = pr.amountDue       ?? sum.totalDue;

  let pry = y - 12;
  page.drawText('Payment Request', { x: M + 8, y: pry, size: 9, font: bold, color: C_BLACK });
  pry -= 13;
  page.drawText(`${renameText('Work Order #')}${prWO}`, { x: M + 8, y: pry, size: 8, font, color: C_BLACK });
  pry -= 12;
  page.drawText(`Invoice #${prInv}`,   { x: M + 8, y: pry, size: 8, font, color: C_BLACK });
  pry -= 12;
  page.drawText(`Amount Due ${fmt$(prAmt)}`, { x: M + 8, y: pry, size: 8.5, font: bold, color: C_BLACK });

  // Category pills
  pry -= 14;
  let pillX = M + 8;
  secs.forEach(sec => {
    const pillLabel = `${renameText(sec.label)} (${sec.count ?? (sec.items ?? []).length})`;
    const pW = font.widthOfTextAtSize(pillLabel, 7) + 14;
    page.drawRectangle({ x: pillX, y: pry - 11, width: pW, height: 13, borderColor: C_LGRAY, borderWidth: 0.5, color: C_WHITE });
    page.drawText(pillLabel, { x: pillX + 7, y: pry - 8, size: 7, font, color: C_GRAY });
    pillX += pW + 5;
  });

  // QR placeholder
  page.drawRectangle({ x: qrX, y: qrY, width: QR_SZ, height: QR_SZ, borderColor: C_LGRAY, borderWidth: 0.5, color: C_WHITE });
  const qrLbl = 'QR Code';
  const qrLW  = font.widthOfTextAtSize(qrLbl, 7);
  page.drawText(qrLbl, { x: qrX + (QR_SZ - qrLW) / 2, y: qrY + QR_SZ / 2 - 3, size: 7, font, color: C_LGRAY });

  y -= PR_H + 8;

  // ── Notes box ─────────────────────────────────────────────────────────────
  const NOTES_H = 48;
  page.drawRectangle({ x: M, y: y - NOTES_H, width: CW, height: NOTES_H, borderColor: C_ORANGE, borderWidth: 1, color: C_ORANGE_LIGHT });
  page.drawText('Notes', { x: M + 8, y: y - 13, size: 8.5, font: bold, color: C_ORANGE });
  page.drawText(clip(notesText, 108), { x: M + 8, y: y - 28, size: 7.5, font, color: C_GRAY });
  y -= NOTES_H + 10;

  // ── Footer ────────────────────────────────────────────────────────────────
  page.drawLine({ start: { x: M, y }, end: { x: PW - M, y }, color: C_LGRAY, thickness: 0.5 });
  y -= 10;
  const footerStr = `${compName}  •  ${compAddr}  •  Phone: ${compPhn}  •  Email: ${compMail}`;
  page.drawText(clip(footerStr, 115), { x: M, y, size: 6.5, font, color: C_GRAY });

  // ── Save & return path ────────────────────────────────────────────────────
  const bytes = await pdfDoc.save();
  const b64   = uint8ToBase64(bytes);
  const dir   = Platform.OS === 'android' ? RNFS.CachesDirectoryPath : RNFS.TemporaryDirectoryPath;
  const path  = `${dir}/PaymentInvoice.pdf`;
  await RNFS.writeFile(path, b64, 'base64');
  return path;
}
