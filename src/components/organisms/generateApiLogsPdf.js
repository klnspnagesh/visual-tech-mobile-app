import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import RNFS from 'react-native-fs';
import { Platform, Image } from 'react-native';
import moment from 'moment';

const PW = 595;
const PH = 842;
const M = 30;

const C_THEAD = rgb(0.18, 0.49, 0.80);
const C_ALT = rgb(0.95, 0.96, 0.98);
const C_WHITE = rgb(1, 1, 1);
const C_BLACK = rgb(0, 0, 0);
const C_GRAY = rgb(0.45, 0.45, 0.45);
const C_LGRAY = rgb(0.85, 0.85, 0.85);
const C_GREEN = rgb(0.11, 0.55, 0.38);
const C_ORANGE = rgb(0.85, 0.55, 0.02);
const C_RED = rgb(0.80, 0.15, 0.15);

const HDR_H = 20;
const ROW_H = 16;
const TITLE_H = 44;

const COLS = [
  { label: 'ID', key: 'id', w: 28 },
  { label: 'Time', key: 'time', w: 62 },
  { label: 'Method', key: 'method', w: 48 },
  { label: 'Endpoint', key: 'endpoint', w: 280 },
  { label: 'Status', key: 'status', w: 45 },
  { label: 'Duration', key: 'duration', w: 72 },
];
const TABLE_W = COLS.reduce((s, c) => s + c.w, 0);

function uint8ToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1024) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 1024));
  }
  return btoa(bin);
}

function clip(v, maxLen) {
  const s = v == null ? '—' : String(v);
  return s.length > maxLen ? s.slice(0, maxLen - 1) + '…' : s;
}

function statusColor(status) {
  if (status === 'PENDING') return C_ORANGE;
  if (status === 'ERR' || (typeof status === 'number' && status >= 400)) return C_RED;
  return C_GREEN;
}

function toRow(log) {
  const elapsedMs = (log.finishedAt ?? Date.now()) - log.startedAt;
  return {
    id: String(log.id),
    time: moment(log.startedAt).format('HH:mm:ss.SSS'),
    method: log.method,
    endpoint: log.endpoint,
    status: String(log.status),
    duration: log.status === 'PENDING' ? `${elapsedMs}ms…` : `${elapsedMs}ms`,
    statusRaw: log.status,
  };
}

async function loadLogoImage(pdfDoc) {
  try {
    const src = Image.resolveAssetSource(require('../../assets/Images/vtLogo.png'));
    let logoPath = src.uri;

    // In iOS release builds, construct the correct bundle path
    if (Platform.OS === 'ios') {
      try {
        const bundlePath = RNFS.MainBundlePath;
        const relPath = 'src/assets/Images/vtLogo.png';
        const fullPath = `${bundlePath}/${relPath}`;
        const exists = await RNFS.exists(fullPath);
        if (exists) {
          logoPath = fullPath;
        }
      } catch (err) {
        // Fallback to resolveAssetSource path
      }
    }

    // In a Metro/debug build, resolveAssetSource already returns an http(s)
    // URL to the dev server — prefixing "file://" onto that makes a malformed
    // URL that fails silently. Only local paths need the file:// scheme added.
    const isRemote = /^https?:\/\//i.test(logoPath);
    const res = await fetch(isRemote ? logoPath : `file://${logoPath}`);
    if (res.ok) {
      const buf = await res.arrayBuffer();
      return await pdfDoc.embedPng(new Uint8Array(buf));
    }
  } catch (err) {
    // Logo loading failed but PDF will still generate
  }
  return null;
}

function drawHeader(page, font, bold, logoImage, tableX, tableW) {
  const y = PH - M;
  const logoW = 48, logoH = 24;
  const textX = logoImage ? tableX + logoW + 8 : tableX;

  if (logoImage) {
    page.drawImage(logoImage, { x: tableX, y: y - logoH, width: logoW, height: logoH });
  }

  page.drawText('Login API Logs', { x: textX, y: y - 14, size: 14, font: bold, color: C_BLACK });
  page.drawText(`Generated: ${moment().format('MMM D, YYYY HH:mm:ss')}`, {
    x: textX, y: y - 28, size: 8, font, color: C_GRAY,
  });
  page.drawLine({
    start: { x: tableX, y: y - 33 },
    end: { x: tableX + tableW, y: y - 33 },
    color: C_LGRAY, thickness: 0.5,
  });
}

function drawTableHeader(page, bold, topY, tableX) {
  let x = tableX;
  COLS.forEach(col => {
    page.drawRectangle({ x, y: topY - HDR_H, width: col.w, height: HDR_H, color: C_THEAD });
    page.drawText(col.label, { x: x + 4, y: topY - HDR_H + 6, size: 8, font: bold, color: C_WHITE });
    x += col.w;
  });
}

function drawTableRow(page, row, font, bold, topY, rowNum, tableX) {
  if (rowNum % 2 === 1) {
    page.drawRectangle({ x: tableX, y: topY - ROW_H, width: TABLE_W, height: ROW_H, color: C_ALT });
  }
  let x = tableX;
  COLS.forEach(col => {
    const isStatus = col.key === 'status';
    page.drawText(clip(row[col.key], Math.floor(col.w / 4.3)), {
      x: x + 4,
      y: topY - ROW_H + 5,
      size: 7.5,
      font: isStatus ? bold : font,
      color: isStatus ? statusColor(row.statusRaw) : C_BLACK,
    });
    x += col.w;
  });
}

function drawFooter(page, font, pageNum, totalPages) {
  page.drawText(`Page ${pageNum} of ${totalPages}`, {
    x: PW / 2 - 30, y: M - 12, size: 7, font, color: C_GRAY,
  });
}

export async function generateApiLogsPdf(logs) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const logoImage = await loadLogoImage(pdfDoc);
  const tableX = (PW - TABLE_W) / 2;
  const rows = logs.map(toRow);

  const tableTopY1 = PH - M - TITLE_H;
  const rowsPerPage1 = Math.floor((tableTopY1 - HDR_H - M) / ROW_H);
  const tableTopY2 = PH - M;
  const rowsPerPage2 = Math.floor((tableTopY2 - HDR_H - M) / ROW_H);

  const pages = [];
  let page = pdfDoc.addPage([PW, PH]);
  pages.push(page);
  drawHeader(page, font, bold, logoImage, tableX, TABLE_W);
  drawTableHeader(page, bold, tableTopY1, tableX);

  let rowTop = tableTopY1 - HDR_H;
  let rowIdx = 0;

  if (rows.length === 0) {
    page.drawText('No API calls logged yet.', {
      x: tableX + 4, y: rowTop - ROW_H + 5, size: 9, font, color: C_GRAY,
    });
  }

  const end1 = Math.min(rowsPerPage1, rows.length);
  for (let ri = 0; ri < end1; ri++) {
    drawTableRow(page, rows[ri], font, bold, rowTop, ri, tableX);
    rowTop -= ROW_H;
    rowIdx++;
  }

  while (rowIdx < rows.length) {
    page = pdfDoc.addPage([PW, PH]);
    pages.push(page);
    drawTableHeader(page, bold, tableTopY2, tableX);
    rowTop = tableTopY2 - HDR_H;
    const endR = Math.min(rowIdx + rowsPerPage2, rows.length);
    for (let ri = rowIdx; ri < endR; ri++) {
      drawTableRow(page, rows[ri], font, bold, rowTop, ri - rowIdx, tableX);
      rowTop -= ROW_H;
    }
    rowIdx = endR;
  }

  pages.forEach((p, i) => drawFooter(p, font, i + 1, pages.length));

  const bytes = await pdfDoc.save();
  const b64 = uint8ToBase64(bytes);
  const dir = Platform.OS === 'android' ? RNFS.CachesDirectoryPath : RNFS.TemporaryDirectoryPath;
  const path = `${dir}/LoginApiLogs.pdf`;
  await RNFS.writeFile(path, b64, 'base64');
  return path;
}
