import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';
import moment from 'moment';

const PW = 595;
const PH = 842;
const M = 36;

const FONT_SIZE = 8.5;
const LINE_H = 11;
const CHARS_PER_LINE = 118;

const C_BLACK = rgb(0, 0, 0);
const C_GRAY = rgb(0.4, 0.4, 0.4);
const C_LGRAY = rgb(0.85, 0.85, 0.85);
const C_BLUE = rgb(0.18, 0.49, 0.80);
const C_GREEN = rgb(0.11, 0.55, 0.38);
const C_ORANGE = rgb(0.85, 0.55, 0.02);
const C_RED = rgb(0.80, 0.15, 0.15);

function uint8ToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1024) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 1024));
  }
  return btoa(bin);
}

function statusColor(status) {
  if (status < 0) return C_GRAY;
  if (status < 400) return C_GREEN;
  if (status < 500) return C_ORANGE;
  return C_RED;
}

function wrapLine(line, maxChars) {
  if (line.length <= maxChars) return [line];
  const words = line.split(' ');
  const wrapped = [];
  let current = '';
  words.forEach(word => {
    while (word.length > maxChars) {
      wrapped.push((current + ' ' + word.slice(0, maxChars - current.length)).trim());
      word = word.slice(maxChars - current.length);
      current = '';
    }
    if ((current + ' ' + word).trim().length > maxChars) {
      wrapped.push(current.trim());
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  });
  if (current) wrapped.push(current);
  return wrapped;
}

function toLines(text, maxChars = CHARS_PER_LINE) {
  const raw = (text ?? '').toString();
  return raw.split('\n').flatMap(line => wrapLine(line, maxChars));
}

function formatHeaders(headers) {
  const entries = Object.entries(headers || {}).filter(
    ([key]) => key.toLowerCase() !== 'authorization',
  );
  if (!entries.length) return ['(none)'];
  return entries.flatMap(([key, value]) => toLines(`${key}: ${value}`));
}

async function toRows(requests) {
  return Promise.all((requests || []).map(async request => ({
    method: request.method,
    url: request.url,
    status: request.status,
    duration: request.duration,
    startTime: request.startTime,
    requestHeaders: request.requestHeaders,
    responseHeaders: request.responseHeaders,
    requestBody: request.getRequestBody(!!request.gqlOperation),
    responseBody: await request.getResponseBody(),
  })));
}

export async function generateNetworkLogsPdf(requests) {
  const rows = await toRows(requests);
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([PW, PH]);
  let y = PH - M;

  const newPage = () => {
    page = pdfDoc.addPage([PW, PH]);
    y = PH - M;
  };

  const ensureSpace = (height) => {
    if (y - height < M) newPage();
  };

  const drawText = (text, { size = FONT_SIZE, font: f = font, color = C_BLACK, gap = LINE_H } = {}) => {
    ensureSpace(gap);
    page.drawText(text, { x: M, y: y - size, size, font: f, color });
    y -= gap;
  };

  drawText('Failed Network Logs', { size: 16, font: bold, gap: 22 });
  drawText(`Generated: ${moment().format('MMM D, YYYY HH:mm:ss')}`, { size: 9, color: C_GRAY, gap: 18 });

  if (!rows.length) {
    drawText('No failed requests logged.', { color: C_GRAY });
  }

  rows.forEach((row, index) => {
    ensureSpace(LINE_H * 3);
    page.drawLine({ start: { x: M, y: y + 4 }, end: { x: PW - M, y: y + 4 }, color: C_LGRAY, thickness: 0.5 });
    y -= 4;

    drawText(`${index + 1}. ${row.method}  ${row.url}`, { size: 9.5, font: bold, gap: 13 });

    const time = row.startTime ? moment(row.startTime).format('HH:mm:ss') : '';
    const status = row.status > 0 ? row.status : '-';
    ensureSpace(LINE_H);
    page.drawText('Status: ', { x: M, y: y - FONT_SIZE, size: FONT_SIZE, font: bold, color: C_BLACK });
    page.drawText(String(status), { x: M + 34, y: y - FONT_SIZE, size: FONT_SIZE, font, color: statusColor(row.status) });
    page.drawText(`   Duration: ${row.duration > 0 ? `${row.duration}ms` : 'pending'}   Time: ${time}`, {
      x: M + 60, y: y - FONT_SIZE, size: FONT_SIZE, font, color: C_GRAY,
    });
    y -= LINE_H + 3;

    drawText('Request Headers', { size: 9, font: bold, color: C_BLUE, gap: 12 });
    formatHeaders(row.requestHeaders).forEach(line => drawText(line));

    drawText('Request Body', { size: 9, font: bold, color: C_BLUE, gap: 12 });
    toLines(row.requestBody).forEach(line => drawText(line));

    drawText('Response Headers', { size: 9, font: bold, color: C_BLUE, gap: 12 });
    formatHeaders(row.responseHeaders).forEach(line => drawText(line));

    drawText('Response Body', { size: 9, font: bold, color: C_BLUE, gap: 12 });
    toLines(row.responseBody).forEach(line => drawText(line));

    y -= 6;
  });

  const totalPages = pdfDoc.getPageCount();
  pdfDoc.getPages().forEach((p, i) => {
    p.drawText(`Page ${i + 1} of ${totalPages}`, {
      x: PW / 2 - 30, y: M - 16, size: 7, font, color: C_GRAY,
    });
  });

  const bytes = await pdfDoc.save();
  const b64 = uint8ToBase64(bytes);
  const dir = Platform.OS === 'android' ? RNFS.CachesDirectoryPath : RNFS.TemporaryDirectoryPath;
  const path = `${dir}/NetworkLogs_${Date.now()}.pdf`;
  await RNFS.writeFile(path, b64, 'base64');
  return path;
}
