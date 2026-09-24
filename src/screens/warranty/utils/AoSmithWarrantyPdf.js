import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

// ── Page constants (portrait A4) ─────────────────────────────────────────────
const PW = 595;
const PH = 842;
const M  = 40;
const CW = PW - 2 * M;

// ── Colours ───────────────────────────────────────────────────────────────────
const C_BLACK = rgb(0.02, 0.04, 0.06);
const C_GRAY  = rgb(0.45, 0.47, 0.50);
const C_RED   = rgb(0.82, 0.16, 0.16);
const C_BLUE  = rgb(0.23, 0.40, 0.75);
const C_LINE  = rgb(0.85, 0.85, 0.87);

function wrapText(text, font, size, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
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

function formatGeneratedAt(date) {
  const d = date ?? new Date();
  const datePart = `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  const ampm = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12 || 12;
  return `${datePart}, ${hours}:${minutes}:${seconds} ${ampm}`;
}

// ── Main export ───────────────────────────────────────────────────────────────
// data: { unit: {serial, model}, owner: {name, phone, email, address},
//         service: {failureDate, reason, correctiveAction}, servicer: {name, email} }
export async function generateAoSmithWarrantyPdf(data = {}) {
  const unit     = data.unit ?? {};
  const owner    = data.owner ?? {};
  const service  = data.service ?? {};
  const servicer = data.servicer ?? {};

  const pdfDoc  = await PDFDocument.create();
  const font    = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold    = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const italic  = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  const page = pdfDoc.addPage([PW, PH]);
  let y = PH - M;

  // ── Title ─────────────────────────────────────────────────────────────────
  page.drawText('A. O. Smith — Warranty Claim Summary', { x: M, y, size: 17, font: bold, color: C_BLACK });
  y -= 18;

  page.drawText(
    `Generated ${formatGeneratedAt()} · Not the manufacturer's official form — a consolidated summary.`,
    { x: M, y, size: 8.5, font: italic, color: C_GRAY }
  );
  y -= 22;

  const drawSectionHeader = title => {
    page.drawText(title, { x: M, y, size: 12.5, font: bold, color: C_RED });
    y -= 6;
    page.drawLine({ start: { x: M, y }, end: { x: PW - M, y }, color: C_LINE, thickness: 0.75 });
    y -= 16;
  };

  const drawRow = (label, value) => {
    if (!value) return;
    const labelText = `${label}:  `;
    page.drawText(labelText, { x: M, y, size: 9.5, font: bold, color: C_BLACK });
    const labelW = bold.widthOfTextAtSize(labelText, 9.5);
    const lines = wrapText(value, font, 9.5, CW - labelW);
    lines.forEach(line => {
      page.drawText(line, { x: M + labelW, y, size: 9.5, font, color: C_BLACK });
      y -= 13;
    });
    y -= 2;
  };

  // ── How to submit ─────────────────────────────────────────────────────────
  drawSectionHeader('How to submit');
  page.drawText('Email to wsvcesupport@hotwater.com (heater) or wswarranty@hotwater.com (parts).', { x: M, y, size: 9, font, color: C_BLUE });
  y -= 13;
  [
    'Attach a photo of the RATING PLATE (model + serial) and PROOF OF PURCHASE.',
    'Submit within 30 days of the failure date.',
    'Out-of-warranty or missing docs will be denied.',
  ].forEach(line => {
    page.drawText(`• ${line}`, { x: M, y, size: 9, font, color: C_BLUE });
    y -= 13;
  });
  y -= 8;

  // ── Unit ──────────────────────────────────────────────────────────────────
  drawSectionHeader('Unit');
  drawRow('Serial', unit.serial);
  drawRow('Model', unit.model);
  y -= 8;

  // ── Owner / install location ─────────────────────────────────────────────
  drawSectionHeader('Owner / install location');
  drawRow('Name', owner.name);
  drawRow('Phone', owner.phone);
  drawRow('Email', owner.email);
  drawRow('Address', owner.address);
  y -= 8;

  // ── Service / failure ────────────────────────────────────────────────────
  drawSectionHeader('Service / failure');
  drawRow('Failure date', service.failureDate);
  drawRow('Problem / Complaint', service.reason);
  drawRow('Corrective Action', service.correctiveAction);
  y -= 8;

  // ── Servicer / submitter ─────────────────────────────────────────────────
  drawSectionHeader('Servicer / submitter');
  drawRow('Primary Contact', servicer.name);
  drawRow('Email', servicer.email);
  y -= 6;

  // ── Footer ────────────────────────────────────────────────────────────────
  page.drawLine({ start: { x: M, y }, end: { x: PW - M, y }, color: C_LINE, thickness: 0.75 });
  y -= 14;
  page.drawText(
    'Attach the required photos (rating plate + proof of purchase) before sending. Phone: 1-800-527-1953',
    { x: M, y, size: 8.5, font: italic, color: C_GRAY }
  );

  // ── Save & return path ────────────────────────────────────────────────────
  const bytes = await pdfDoc.save();
  const b64   = uint8ToBase64(bytes);
  const dir   = Platform.OS === 'android' ? RNFS.CachesDirectoryPath : RNFS.TemporaryDirectoryPath;
  const path  = `${dir}/AOSmithWarrantyClaimSummary.pdf`;
  await RNFS.writeFile(path, b64, 'base64');
  return path;
}
