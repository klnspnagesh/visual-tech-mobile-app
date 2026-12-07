import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import RNFS from 'react-native-fs';
import { Platform, Image } from 'react-native';
import moment from 'moment';
import { renameText } from '../../Hooks/usePageNames';

// ── Page constants (portrait A4) ─────────────────────────────────────────────
const PW = 595;
const PH = 842;
const M  = 30;

const C_THEAD = rgb(0.18, 0.49, 0.80);
const C_ALT   = rgb(0.95, 0.96, 0.98);
const C_WHITE = rgb(1, 1, 1);
const C_BLACK = rgb(0, 0, 0);
const C_GRAY  = rgb(0.45, 0.45, 0.45);
const C_LGRAY = rgb(0.85, 0.85, 0.85);

const HDR_H   = 22;
const ROW_H   = 18;
const TITLE_H = 40;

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

function fmtTime(iso) {
  if (!iso) return '—';
  return moment.utc(iso).format('h:mm A');
}

function diffSecondsExact(start, end) {
  if (!start || !end) return 0;
  const s = moment(start);
  const e = moment(end);
  if (!s.isValid() || !e.isValid()) return 0;
  let diff = e.diff(s, 'seconds');
  if (diff < 0) diff += 24 * 60 * 60;
  return diff < 0 ? 0 : diff;
}

function calcDuration(start, end) {
  if (!start || !end) return '—';
  const diffSeconds = diffSecondsExact(start, end);
  const h = Math.floor(diffSeconds / 3600);
  const m = Math.floor((diffSeconds % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// ── Per-type column / flatten config ─────────────────────────────────────────

const TYPE_CONFIG = {
  time: {
    title: 'Time Log Report',
    cols: [
      { label: 'WO #',       key: 'wo_num',   w: 60  },
      { label: 'Work Order', key: 'wo_name',  w: 150 },
      { label: 'Status',     key: 'status',   w: 80  },
      { label: 'Start',      key: 'start',    w: 85  },
      { label: 'End',        key: 'end',      w: 85  },
      { label: 'Duration',   key: 'duration', w: 65  },
    ],
    flatten: (data) =>
      (data || []).map((item) => {
        const isClock = /clock/i.test(item?.status || '');
        return {
          wo_num:   isClock ? '—' : String(item?.work_order_interface_number || item?.work_order_id || '—'),
          wo_name:  isClock ? 'Clock In/Out' : (item?.work_order_name || item?.workflow_name || '—'),
          status:   item?.status || '—',
          start:    fmtTime(item?.start_time),
          end:      fmtTime(item?.end_time),
          duration: calcDuration(item?.start_time, item?.end_time),
          durationSeconds: diffSecondsExact(item?.start_time, item?.end_time),
        };
      }),
  },

  work_order: {
    title: renameText('Work Order Time Report'),
    cols: [
      { label: 'WO #',       key: 'wo_num',   w: 55  },
      { label: 'Work Order', key: 'wo_name',  w: 120 },
      { label: 'Workflow',   key: 'workflow', w: 120 },
      { label: 'Date',       key: 'date',     w: 60  },
      { label: 'Start',      key: 'start',    w: 55  },
      { label: 'End',        key: 'end',      w: 55  },
      { label: 'Duration',   key: 'duration', w: 60  },
    ],
    flatten: (sections) => {
      const rows = [];
      (sections || []).forEach((wo) => {
        (wo.workflows || []).forEach((wf) => {
          (wf.dates || []).forEach((dateGroup) => {
            (dateGroup.items || []).forEach((item) => {
              rows.push({
                wo_num:   String(wo.work_order_interface_number || wo.work_order_id || '—'),
                wo_name:  wo.work_order_name || '—',
                workflow: wf.workflow_name || '—',
                date:     dateGroup.date,
                start:    fmtTime(item.start_time),
                end:      fmtTime(item.end_time),
                duration: calcDuration(item.start_time, item.end_time),
                durationSeconds: diffSecondsExact(item.start_time, item.end_time),
              });
            });
          });
        });
      });
      return rows;
    },
  },

  activities: {
    title: 'Activity Time Report',
    cols: [
      { label: 'Activity',   key: 'activity', w: 130 },
      { label: 'WO #',       key: 'wo_num',   w: 50  },
      { label: 'Work Order', key: 'wo_name',  w: 110 },
      { label: 'Date',       key: 'date',     w: 60  },
      { label: 'Start',      key: 'start',    w: 55  },
      { label: 'End',        key: 'end',      w: 55  },
      { label: 'Duration',   key: 'duration', w: 65  },
    ],
    flatten: (sections) => {
      const rows = [];
      (sections || []).forEach((section) => {
        (section.workOrders || []).forEach((wo) => {
          (wo.dates || []).forEach((dateGroup) => {
            (dateGroup.items || []).forEach((item) => {
              rows.push({
                activity: section.activity,
                wo_num:   String(wo.work_order_interface_number || wo.work_order_id || '—'),
                wo_name:  wo.work_order_name || '—',
                date:     dateGroup.date,
                start:    fmtTime(item.start_time),
                end:      fmtTime(item.end_time),
                duration: calcDuration(item.start_time, item.end_time),
                durationSeconds: diffSecondsExact(item.start_time, item.end_time),
              });
            });
          });
        });
      });
      return rows;
    },
  },
};

// ── Drawing helpers ───────────────────────────────────────────────────────────

function drawHeader(page, font, bold, title, date, logoImage, tableX, tableW) {
  const y = PH - M;
  const logoW = 48, logoH = 24;
  const textX = logoImage ? tableX + logoW + 8 : tableX;

  if (logoImage) {
    page.drawImage(logoImage, { x: tableX, y: y - logoH, width: logoW, height: logoH });
  }

  page.drawText(title, { x: textX, y: y - 14, size: 14, font: bold, color: C_BLACK });

  const sub = date
    ? `Date: ${moment(date).format('MMM D, YYYY')}`
    : `Generated: ${moment().format('MMM D, YYYY HH:mm')}`;
  page.drawText(sub, { x: textX, y: y - 28, size: 8, font, color: C_GRAY });

  page.drawLine({
    start: { x: tableX, y: y - 33 },
    end:   { x: tableX + tableW, y: y - 33 },
    color: C_LGRAY, thickness: 0.5,
  });
}

function drawTableHeader(page, bold, topY, cols, tableX) {
  let x = tableX;
  cols.forEach((col) => {
    page.drawRectangle({ x, y: topY - HDR_H, width: col.w, height: HDR_H, color: C_THEAD });
    page.drawText(clip(col.label, Math.floor(col.w / 5.5)), {
      x: x + 4, y: topY - HDR_H + 7, size: 7.5, font: bold, color: C_WHITE,
    });
    x += col.w;
  });
}

function drawTableRow(page, row, font, topY, rowNum, cols, tableX, tableW) {
  if (rowNum % 2 === 1) {
    page.drawRectangle({ x: tableX, y: topY - ROW_H, width: tableW, height: ROW_H, color: C_ALT });
  }
  let x = tableX;
  cols.forEach((col) => {
    page.drawText(clip(row[col.key], Math.floor(col.w / 4.5)), {
      x: x + 4, y: topY - ROW_H + 5, size: 7, font, color: C_BLACK,
    });
    x += col.w;
  });
}

function sumDurations(rows) {
  let totalSeconds = 0;
  rows.forEach((row) => {
    totalSeconds += row.durationSeconds || 0;
  });
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawTotalRow(page, font, bold, totalDuration, topY, tableX, tableW) {
  page.drawLine({
    start: { x: tableX, y: topY },
    end:   { x: tableX + tableW, y: topY },
    color: C_BLACK, thickness: 0.6,
  });
  const y = topY - ROW_H + 5;
  page.drawText('Total:', { x: tableX + 4, y, size: 7.5, font: bold, color: C_BLACK });
  const tw = bold.widthOfTextAtSize(totalDuration, 7.5);
  page.drawText(totalDuration, { x: tableX + tableW - tw - 4, y, size: 7.5, font: bold, color: C_BLACK });
}

function drawFooter(page, font, pageNum) {
  page.drawText(`Page ${pageNum}`, {
    x: PW / 2 - 15, y: M - 12, size: 7, font, color: C_GRAY,
  });
}

// ── Main export ───────────────────────────────────────────────────────────────

export async function generateTimeLogPdf(data, filterDate, filterType = 'time') {
  const config  = TYPE_CONFIG[filterType] || TYPE_CONFIG.time;
  const cols    = config.cols;
  const tableW  = cols.reduce((s, c) => s + c.w, 0);
  const tableX  = (PW - tableW) / 2;
  const rows    = config.flatten(data);
  const title   = config.title;

  const pdfDoc = await PDFDocument.create();
  const font   = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold   = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let logoImage = null;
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

    const res = await fetch(`file://${logoPath}`);
    if (res.ok) {
      const buf = await res.arrayBuffer();
      logoImage = await pdfDoc.embedPng(new Uint8Array(buf));
    }
  } catch (err) {
    // Logo loading failed but PDF will still generate
  }

  const tableTopY1   = PH - M - TITLE_H;
  const rowsPerPage1 = Math.floor((tableTopY1 - HDR_H - M) / ROW_H);
  const tableTopY2   = PH - M;
  const rowsPerPage2 = Math.floor((tableTopY2 - HDR_H - M) / ROW_H);

  let page = pdfDoc.addPage([PW, PH]);
  drawHeader(page, font, bold, title, filterDate, logoImage, tableX, tableW);
  drawTableHeader(page, bold, tableTopY1, cols, tableX);
  drawFooter(page, font, 1);

  let rowTop = tableTopY1 - HDR_H;
  let rowIdx = 0;
  let pageNum = 1;

  const end1 = Math.min(rowsPerPage1, rows.length);
  for (let ri = 0; ri < end1; ri++) {
    drawTableRow(page, rows[ri], font, rowTop, ri, cols, tableX, tableW);
    rowTop -= ROW_H;
    rowIdx++;
  }

  while (rowIdx < rows.length) {
    pageNum++;
    page = pdfDoc.addPage([PW, PH]);
    drawTableHeader(page, bold, tableTopY2, cols, tableX);
    drawFooter(page, font, pageNum);
    rowTop = tableTopY2 - HDR_H;
    const endR = Math.min(rowIdx + rowsPerPage2, rows.length);
    for (let ri = rowIdx; ri < endR; ri++) {
      drawTableRow(page, rows[ri], font, rowTop, ri - rowIdx, cols, tableX, tableW);
      rowTop -= ROW_H;
    }
    rowIdx = endR;
  }

  if (rows.length > 0) {
    if (rowTop - ROW_H < M + 10) {
      pageNum++;
      page = pdfDoc.addPage([PW, PH]);
      drawFooter(page, font, pageNum);
      rowTop = tableTopY2;
    }
    drawTotalRow(page, font, bold, sumDurations(rows), rowTop, tableX, tableW);
  }

  const bytes = await pdfDoc.save();
  const b64   = uint8ToBase64(bytes);
  const dir   = Platform.OS === 'android' ? RNFS.CachesDirectoryPath : RNFS.TemporaryDirectoryPath;
  const fileNames = { time: 'TimeLog', work_order: 'WoTimeLog', activities: 'ActivityTimeLog' };
  const path  = `${dir}/${fileNames[filterType] || 'TimeLog'}.pdf`;
  await RNFS.writeFile(path, b64, 'base64');
  return path;
}
