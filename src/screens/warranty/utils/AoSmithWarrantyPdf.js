import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

// ── Page constants (portrait A4) ─────────────────────────────────────────────
const PW = 595;
const PH = 842;
const M  = 48;
const CW = PW - 2 * M;

// ── Colours (same as VTWeb's A.O. Smith claim summary) ───────────────────────
const C_BLACK = rgb(0.07, 0.09, 0.12);
const C_TEXT  = rgb(0.20, 0.22, 0.25);
const C_GRAY  = rgb(0.55, 0.57, 0.60);
const C_RED   = rgb(0.86, 0.15, 0.15);
const C_LINE  = rgb(0.86, 0.87, 0.89);

const BODY_SIZE = 9.5;
const BODY_LINE = 12.5;

// The standard fonts only encode WinAnsi; pdf-lib throws on anything else
// (emoji, ✓, non-Latin scripts), which would fail the whole PDF.
function toEncodable(text, font) {
  return Array.from(String(text), ch => {
    try {
      font.encodeText(ch);
      return ch;
    } catch (_) {
      return '?';
    }
  }).join('');
}

function wrapText(text, font, size, maxWidth) {
  const words = toEncodable(text, font).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  words.forEach(word => {
    const candidate = current ? `${current} ${word}` : word;
    if (current && font.widthOfTextAtSize(candidate, size) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  });
  if (current) lines.push(current);
  return lines;
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// React Native/Hermes has no global btoa, so encode manually.
function uint8ToBase64(bytes) {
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

// "04/11/2026, 13:09:10" - the format VTWeb's summary prints.
function formatGeneratedAt(date) {
  const d = date ?? new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, `
    + `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const hasText = value => value != null && String(value).trim() !== '';

// ── Main export ───────────────────────────────────────────────────────────────
// data: { customer: {name, phone, email, address},
//         unit: {serial, model, mfgDate, warrantyStatus},
//         owner: {name, phone, email, address},
//         service: {failureDate, repairDate, reason, correctiveAction, invoiceNumber, claimedAmount},
//         parts: [{partNumber, description}],
//         servicer: {company, name, phone, email} }
export async function generateAoSmithWarrantyPdf(data = {}) {
  const customer = data.customer ?? {};
  const unit     = data.unit ?? {};
  const owner    = data.owner ?? {};
  const service  = data.service ?? {};
  const parts    = Array.isArray(data.parts) ? data.parts : [];
  const servicer = data.servicer ?? {};

  const pdfDoc = await PDFDocument.create();
  const font   = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold   = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([PW, PH]);
  let y = PH - M;

  // Starts a new page when the next block won't fit above the bottom margin.
  const ensureSpace = height => {
    if (y - height >= M) return;
    page = pdfDoc.addPage([PW, PH]);
    y = PH - M;
  };

  const drawLines = (text, { size = BODY_SIZE, f = font, color = C_TEXT, lineHeight = BODY_LINE } = {}) => {
    wrapText(text, f, size, CW).forEach(line => {
      ensureSpace(lineHeight);
      page.drawText(line, { x: M, y, size, font: f, color });
      y -= lineHeight;
    });
  };

  // ── Title ─────────────────────────────────────────────────────────────────
  page.drawText('A. O. Smith — Warranty Claim Summary', { x: M, y, size: 16, font: bold, color: C_BLACK });
  y -= 14;
  drawLines(
    `Generated ${formatGeneratedAt()} · Not the manufacturer's official form — a consolidated summary.`,
    { size: 7.5, color: C_GRAY, lineHeight: 10 },
  );
  y -= 8;

  const drawSectionHeader = title => {
    ensureSpace(40);
    y -= 4;
    page.drawText(title, { x: M, y, size: 11.5, font: bold, color: C_RED });
    y -= 5;
    page.drawLine({ start: { x: M, y }, end: { x: PW - M, y }, color: C_LINE, thickness: 0.75 });
    y -= 12;
  };

  const drawRow = (label, value) => {
    if (!hasText(value)) return;
    const labelText = `${label}: `;
    const labelW = bold.widthOfTextAtSize(labelText, BODY_SIZE);
    ensureSpace(BODY_LINE);
    page.drawText(labelText, { x: M, y, size: BODY_SIZE, font: bold, color: C_TEXT });
    wrapText(String(value).trim(), font, BODY_SIZE, CW - labelW).forEach((line, index) => {
      if (index > 0) ensureSpace(BODY_LINE);
      page.drawText(line, { x: M + labelW, y, size: BODY_SIZE, font, color: C_TEXT });
      y -= BODY_LINE;
    });
  };

  // ── How to submit ─────────────────────────────────────────────────────────
  drawSectionHeader('How to submit');
  drawLines('Email to wsvcesupport@hotwater.com (heater) or wswarranty@hotwater.com (parts).', { color: C_BLACK });
  [
    'Attach a photo of the RATING PLATE (model + serial) and PROOF OF PURCHASE.',
    'Submit within 30 days of the failure date.',
    'Out-of-warranty or missing docs will be denied.',
  ].forEach(line => drawLines(`• ${line}`, { size: 8, lineHeight: 11 }));

  // ── Customer ──────────────────────────────────────────────────────────────
  drawSectionHeader('Customer');
  drawRow('Name', customer.name);
  drawRow('Phone', customer.phone);
  drawRow('Email', customer.email);
  drawRow('Address', customer.address);

  // ── Unit ──────────────────────────────────────────────────────────────────
  drawSectionHeader('Unit');
  drawRow('Serial', unit.serial);
  drawRow('Model', unit.model);
  drawRow('Mfg date', unit.mfgDate);
  drawRow('Warranty status', unit.warrantyStatus);

  // ── Owner / install location ─────────────────────────────────────────────
  drawSectionHeader('Owner / install location');
  drawRow('Name', owner.name);
  drawRow('Phone', owner.phone);
  drawRow('Email', owner.email);
  drawRow('Address', owner.address);

  // ── Service / failure ────────────────────────────────────────────────────
  drawSectionHeader('Service / failure');
  drawRow('Failure date', service.failureDate);
  drawRow('Repair date', service.repairDate);
  drawRow('Problem / complaint', service.reason);
  drawRow('Corrective action', service.correctiveAction);
  drawRow('Invoice #', service.invoiceNumber);
  drawRow('Claimed amount', service.claimedAmount);

  // ── Parts replaced ───────────────────────────────────────────────────────
  const partRows = parts.filter(part => hasText(part?.partNumber) || hasText(part?.description));
  if (partRows.length > 0) {
    drawSectionHeader('Parts replaced');
    partRows.forEach((part, index) => {
      drawRow(`Part ${index + 1}`, [part.partNumber, part.description].filter(hasText).join(' · '));
    });
  }

  // ── Servicer / submitter ─────────────────────────────────────────────────
  drawSectionHeader('Servicer / submitter');
  drawRow('Company', servicer.company);
  drawRow('Contact', servicer.name);
  drawRow('Phone', servicer.phone);
  drawRow('Email', servicer.email);

  // ── Footer ────────────────────────────────────────────────────────────────
  y -= 6;
  drawLines(
    'Attach the required photos (rating plate + proof of purchase) before sending. Phone: 1-800-527-1953',
    { size: 7.5, color: C_GRAY, lineHeight: 10 },
  );

  // ── Save & return path ────────────────────────────────────────────────────
  const bytes = await pdfDoc.save();
  const b64   = uint8ToBase64(bytes);
  const dir   = Platform.OS === 'android' ? RNFS.CachesDirectoryPath : RNFS.TemporaryDirectoryPath;
  const path  = `${dir}/AOSmithWarrantyClaimSummary.pdf`;
  await RNFS.writeFile(path, b64, 'base64');
  return path;
}
