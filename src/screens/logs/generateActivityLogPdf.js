import {PDFDocument, StandardFonts, rgb} from 'pdf-lib';
import RNFS from 'react-native-fs';
import {Platform} from 'react-native';
import moment from 'moment';
import {getThemeColors} from '../../theme';
import Colors from '../../utils/Colors';
// OLD: written to the app's PDF folder (external files on Android), which
// react-native-share's file provider doesn't cover, so Download failed there.
// import {getPdfFolderPath} from '../workflow/WorkFlowUtils/viewFormUtils';
import {ACTIVITY_LOG} from './activityLogStrings';

// All Logs as a landscape A4 PDF, laid out like the record Logs export: an
// accent bar in the tenant's header colour on every page, the brand and title,
// a label / value summary of the filters, then the chosen columns as a striped
// table whose header row repeats on every page, and a footer with the brand
// and "Page X of Y". Rows come in already flattened by the screen:
// {log_no, date, action, author, record, details}.

// Landscape A4, in points.
const PW = 842;
const PH = 595;
const M = 40;
const FOOTER_Y = 40;
const TABLE_BOTTOM = 56;
const FONT_SIZE = 8;
const LINE_H = 10;
const PAD = 4;
const SUMMARY_LABEL_WIDTH = 100;
// A cell longer than this is cut, so one row never outgrows a page.
const MAX_CELL_LINES = 40;

export const PDF_DATE_FORMAT = 'DD MMM YYYY hh:mm:ss A';

// Share of the table width each column asks for; a column never gets less than
// its longest header word, or KIND_MIN for its kind.
const WEIGHTS = {log_no: 0.8, date: 1.5, action: 1.2, author: 1.2, record: 1.2, details: 2.5};
const KIND_MIN = {text: 90, date: 68};

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// Bytes to base64 by hand, as the A.O. Smith warranty PDF does: no reliance
// on a global btoa.
const uint8ToBase64 = bytes => {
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
};

const hexToRgb = (hex, fallback) => {
  const match = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!match) return fallback;
  return [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16));
};
const toPdfColor = channels => rgb(...channels.map(c => c / 255));
const tokenColor = hex => toPdfColor(hexToRgb(hex, [0, 0, 0]));

const C_TEXT = tokenColor(Colors.gray1);
const C_MUTED = tokenColor(Colors.gray3);
const C_FAINT = tokenColor(Colors.gray4);
const C_RULE = tokenColor(Colors.gray5);

// The first few characters of the name stay, so a reader can still tell
// people apart: jane.doe@mail.com -> ja***@mail.com, 9768424005 -> ******4005.
// Only 10-15 digit runs count as phone numbers, so dates and ids stay readable.
export const maskText = value =>
  String(value ?? '')
    .replace(/([A-Za-z0-9._%+-]{1,2})[A-Za-z0-9._%+-]*@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g, '$1***@$2')
    .replace(/\+?\d[\d\s().-]{5,}\d/g, match => {
      const digits = match.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) return match;
      return `${'*'.repeat(digits.length - 4)}${digits.slice(-4)}`;
    });

// checked: ticked when the modal opens.
export const EXPORT_COLUMNS = [
  {key: 'log_no', label: ACTIVITY_LOG.COL_LOG_NO, get: r => r.log_no, checked: true},
  {key: 'date', label: ACTIVITY_LOG.COL_DATE, get: r => r.date, checked: true, kind: 'date'},
  {key: 'action', label: ACTIVITY_LOG.COL_ACTION, get: r => r.action, checked: true, kind: 'text'},
  {key: 'author', label: ACTIVITY_LOG.COL_AUTHOR, get: r => r.author, checked: true},
  {key: 'record', label: ACTIVITY_LOG.COL_RECORD, get: r => r.record, checked: true},
  {key: 'details', label: ACTIVITY_LOG.COL_DETAILS, get: r => maskText(r.details), checked: true, kind: 'text'},
];

export const defaultExportColumnKeys = () => EXPORT_COLUMNS.filter(c => c.checked).map(c => c.key);

// The standard fonts only draw WinAnsi; anything else would throw mid-document.
export const pdfSafe = value =>
  String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');

// Lines of `text` that fit `width`; a word wider than the cell is broken.
const wrap = (font, size, text, width) => {
  const lines = [];
  let current = '';
  const fits = s => font.widthOfTextAtSize(s, size) <= width;
  pdfSafe(text)
    .split(' ')
    .filter(Boolean)
    .forEach(word => {
      let rest = word;
      // rest.length > 1: a single character always goes on a line of its own,
      // or a cell narrower than one letter would loop forever.
      while (rest.length > 1 && !fits(rest)) {
        let cut = rest.length - 1;
        while (cut > 1 && !fits(rest.slice(0, cut))) cut -= 1;
        if (current) {
          lines.push(current);
          current = '';
        }
        lines.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      const next = current ? `${current} ${rest}` : rest;
      if (fits(next)) {
        current = next;
      } else {
        lines.push(current);
        current = rest;
      }
    });
  if (current) lines.push(current);
  if (lines.length > MAX_CELL_LINES) return [...lines.slice(0, MAX_CELL_LINES - 1), '...'];
  return lines.length ? lines : [''];
};

const columnWidths = (font, columns, available) => {
  const mins = columns.map(c => {
    const longestWord = String(c.label)
      .split(/\s+/)
      .reduce((max, word) => Math.max(max, font.widthOfTextAtSize(pdfSafe(word), FONT_SIZE)), 0);
    return Math.max(longestWord + PAD * 2 + 1, KIND_MIN[c.kind] || 0);
  });
  const weights = columns.map(c => WEIGHTS[c.key] || 1);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  const widths = weights.map((w, i) => Math.max(mins[i], (available * w) / totalWeight));
  const total = widths.reduce((sum, w) => sum + w, 0);
  return total > available ? widths.map(w => (w * available) / total) : widths;
};

// summary: [[label, value], ...] for the filters; Columns and Generated are
// added here. Resolves to {name, path} of the PDF in the app's PDF folder.
export async function generateActivityLogPdf({rows, columns, title, summary}) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const italic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const themeColors = getThemeColors();
  const accentRgb = hexToRgb(themeColors?.header, hexToRgb(Colors.blue7, [65, 137, 205]));
  const accent = toPdfColor(accentRgb);
  const accentText = toPdfColor(hexToRgb(themeColors?.headerText, [255, 255, 255]));
  // The accent, 6% strong on white, for every other row.
  const stripe = toPdfColor(accentRgb.map(c => c * 0.06 + 255 * 0.94));
  const generatedAt = moment().format(PDF_DATE_FORMAT);

  const pages = [];
  const newPage = () => {
    const next = pdfDoc.addPage([PW, PH]);
    next.drawRectangle({x: 0, y: PH - 8, width: PW, height: 8, color: accent});
    pages.push(next);
    return next;
  };
  const drawRight = (target, text, {y, size, textFont, color}) =>
    target.drawText(text, {x: PW - M - textFont.widthOfTextAtSize(text, size), y, size, font: textFont, color});

  // Brand on the left, title and time on the right, then a rule.
  let page = newPage();
  let y = PH - 34;
  page.drawText(pdfSafe(ACTIVITY_LOG.EXPORT_POWERED_NAME), {x: M, y, size: 12, font: bold, color: C_TEXT});
  drawRight(page, pdfSafe(title), {y, size: 13, textFont: bold, color: C_TEXT});
  y -= 14;
  drawRight(page, pdfSafe(`${ACTIVITY_LOG.EXPORT_GENERATED} ${generatedAt}`), {
    y,
    size: FONT_SIZE,
    textFont: font,
    color: C_MUTED,
  });
  y -= 10;
  page.drawLine({start: {x: M, y}, end: {x: PW - M, y}, thickness: 0.7, color: C_RULE});
  y -= 14;

  // Summary: label / value pairs.
  [
    ...summary,
    [ACTIVITY_LOG.EXPORT_COLUMNS, columns.map(c => c.label).join(', ')],
    [ACTIVITY_LOG.EXPORT_GENERATED, generatedAt],
  ].forEach(([label, value]) => {
    const lines = wrap(font, FONT_SIZE, value, PW - M * 2 - SUMMARY_LABEL_WIDTH);
    page.drawText(pdfSafe(label), {x: M, y, size: FONT_SIZE, font: bold, color: C_TEXT});
    lines.forEach((line, i) => {
      page.drawText(line, {x: M + SUMMARY_LABEL_WIDTH, y: y - i * LINE_H, size: FONT_SIZE, font, color: C_TEXT});
    });
    y -= lines.length * LINE_H + 2;
  });
  y -= 8;

  const widths = columnWidths(bold, columns, PW - M * 2);
  const cellLinesFor = (cells, cellFont) => cells.map((cell, i) => wrap(cellFont, FONT_SIZE, cell, widths[i] - PAD * 2));
  const heightOf = cellLines => Math.max(...cellLines.map(l => l.length)) * LINE_H + PAD * 2;
  const drawRow = (cellLines, {fill, ink, cellFont}) => {
    const height = heightOf(cellLines);
    if (fill) page.drawRectangle({x: M, y: y - height, width: PW - M * 2, height, color: fill});
    let x = M;
    cellLines.forEach((lines, i) => {
      lines.forEach((line, n) => {
        page.drawText(line, {
          x: x + PAD,
          y: y - PAD - FONT_SIZE - n * LINE_H + 1,
          size: FONT_SIZE,
          font: cellFont,
          color: ink,
        });
      });
      x += widths[i];
    });
    y -= height;
  };
  const headerLines = cellLinesFor(
    columns.map(c => c.label),
    bold,
  );
  const drawHeader = () => drawRow(headerLines, {fill: accent, ink: accentText, cellFont: bold});

  drawHeader();
  if (rows.length === 0) {
    const empty = pdfSafe(ACTIVITY_LOG.EMPTY);
    y -= PAD + FONT_SIZE;
    page.drawText(empty, {x: PW / 2 - font.widthOfTextAtSize(empty, FONT_SIZE) / 2, y, size: FONT_SIZE, font, color: C_TEXT});
  }
  rows.forEach((row, index) => {
    const cellLines = cellLinesFor(
      columns.map(c => c.get(row)),
      font,
    );
    if (y - heightOf(cellLines) < TABLE_BOTTOM) {
      page = newPage();
      y = PH - 30;
      drawHeader();
    }
    drawRow(cellLines, {fill: index % 2 === 1 ? stripe : undefined, ink: C_TEXT, cellFont: font});
  });

  // Footer on every page, now that the page count is known.
  pages.forEach((p, i) => {
    p.drawLine({start: {x: M, y: FOOTER_Y}, end: {x: PW - M, y: FOOTER_Y}, thickness: 0.7, color: C_RULE});
    p.drawText(pdfSafe(ACTIVITY_LOG.EXPORT_POWERED_NAME), {x: M, y: FOOTER_Y - 14, size: 9, font: bold, color: accent});
    const powered = pdfSafe(ACTIVITY_LOG.EXPORT_POWERED_BY);
    p.drawText(powered, {
      x: PW / 2 - italic.widthOfTextAtSize(powered, 7) / 2,
      y: FOOTER_Y - 26,
      size: 7,
      font: italic,
      color: C_FAINT,
    });
    drawRight(p, pdfSafe(ACTIVITY_LOG.EXPORT_PAGE_OF(i + 1, pages.length)), {
      y: FOOTER_Y - 14,
      size: FONT_SIZE,
      textFont: font,
      color: C_MUTED,
    });
  });

  // The cache folder, as the chart and API-log PDFs use: the share sheet can
  // read it on Android, and the OS clears old exports.
  const fileName = `AllLogs_${moment().format('YYYYMMDD_HHmmss')}.pdf`;
  const folderPath = Platform.OS === 'android' ? RNFS.CachesDirectoryPath : RNFS.TemporaryDirectoryPath;
  const filePath = `${folderPath}/${fileName}`;
  // OLD: await RNFS.writeFile(filePath, await pdfDoc.saveAsBase64(), 'base64');
  await RNFS.writeFile(filePath, uint8ToBase64(await pdfDoc.save()), 'base64');
  return {name: fileName, path: filePath};
}
