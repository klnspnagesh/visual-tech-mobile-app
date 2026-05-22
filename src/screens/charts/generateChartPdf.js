import {PDFDocument, StandardFonts, rgb, degrees} from 'pdf-lib';
import RNFS from 'react-native-fs';
import {Platform} from 'react-native';
import {SERIES_COLORS} from '../../utils/Colors';
import {getUserFromStorageAsync} from '../../services/LocalStorage';

// ─── Colours ──────────────────────────────────────────────────────────────────
// Convert app hex strings → pdf-lib rgb (0–1 scale) so PDF matches the charts.
function hexToPdfRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}
const SERIES = SERIES_COLORS.map(hexToPdfRgb);
const C_THEAD = rgb(0.18, 0.49, 0.80);
const C_ALT   = rgb(0.95, 0.96, 0.98);
const C_WHITE = rgb(1, 1, 1);
const C_BLACK = rgb(0, 0, 0);
const C_GRAY  = rgb(0.45, 0.45, 0.45);
const C_LGRAY = rgb(0.85, 0.85, 0.85);

const sc = i => SERIES[i % SERIES.length];

// ─── Page constants ───────────────────────────────────────────────────────────
const PW = 842;   // landscape A4 width
const PH = 595;   // landscape A4 height
const M  = 30;    // margin

// ─── Chart-area geometry ──────────────────────────────────────────────────────
//  3 charts sit side-by-side across the top half of page 1.
//  Table lives below them (and fills subsequent pages).

const CH_GAP = 10;                               // gap between chart boxes
const CH_W   = Math.floor((PW - M*2 - CH_GAP*2) / 3); // ≈254 pt each
const CH_H   = 240;                              // chart-box height
const CH_Y   = PH - M - 50 - CH_H;              // bottom edge of chart boxes ≈ 265

function chBoxX(idx) { return M + idx * (CH_W + CH_GAP); }

// Inner padding inside each chart box
const CP_L = 32;  // left  (y-axis area)
const CP_R = 6;   // right
const CP_T = 18;  // top   (title)
const CP_B = 28;  // bottom (x-axis labels)

function plot(boxX) {
  return {
    x : boxX + CP_L,
    y : CH_Y  + CP_B,
    w : CH_W  - CP_L - CP_R,
    h : CH_H  - CP_T - CP_B,
  };
}

// ─── Table geometry ───────────────────────────────────────────────────────────
const HDR_H  = 22;
const ROW_H  = 18;

// Table top on page 1: just below the chart area, with a small gap
const T1_TOP  = CH_Y - 10;                           // first-page table top y
const R1_MAX  = Math.floor((T1_TOP - HDR_H - M) / ROW_H); // rows that fit on page 1
const T2_TOP  = PH - M;                              // table top on subsequent pages
const R2_MAX  = Math.floor((T2_TOP - HDR_H - M) / ROW_H);

// ─── Helpers ──────────────────────────────────────────────────────────────────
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

function buildYLabels(yMax) {
  const count = Math.max(1, Math.round(yMax / 100));
  return Array.from({length: count + 1}, (_, i) => yMax - i * 100);
}

function tableWidths(activeLabels) {
  const FW = [82, 76, 100];
  const usable = PW - M * 2;
  const desired = activeLabels.map(l => Math.max(50, Math.min(88, l.length * 6 + 14)));
  const total = FW.reduce((a, b) => a + b, 0) + desired.reduce((a, b) => a + b, 0);
  const scale = total > usable ? usable / total : 1;
  return [...FW, ...desired].map(w => w * scale);
}

// ─── Y/X coordinate helpers ───────────────────────────────────────────────────
function xPos(i, count, p) {
  return p.x + (count <= 1 ? p.w / 2 : (i / (count - 1)) * p.w);
}
function yPos(v, yMax, p) {
  return p.y + (yMax > 0 ? v / yMax : 0) * p.h;
}

// ─── Chart: shared frame (axes + grid + labels) ───────────────────────────────
function drawFrame(page, boxX, title, {activeSeries, yLabels, font, bold}) {
  const p = plot(boxX);

  // Chart title
  page.drawText(title, {
    x: boxX + CP_L, y: CH_Y + CH_H - 12, size: 8, font: bold, color: C_BLACK,
  });

  // Y-axis line
  page.drawLine({start: {x: p.x, y: p.y}, end: {x: p.x, y: p.y + p.h}, color: C_LGRAY, thickness: 0.6});
  // X-axis line
  page.drawLine({start: {x: p.x, y: p.y}, end: {x: p.x + p.w, y: p.y}, color: C_LGRAY, thickness: 0.6});

  // Y grid + labels
  yLabels.forEach((val, i) => {
    const yf = p.y + (1 - i / Math.max(yLabels.length - 1, 1)) * p.h;
    page.drawLine({start: {x: p.x, y: yf}, end: {x: p.x + p.w, y: yf}, color: C_LGRAY, thickness: 0.3});
    page.drawText(String(Math.round(val)), {x: p.x - 30, y: yf - 3, size: 5.5, font, color: C_GRAY});
  });

  // X labels (dates): show up to 7, rotated −45°
  const n = activeSeries.length;
  const step = Math.max(1, Math.ceil(n / 7));
  activeSeries.forEach((s, i) => {
    if (i % step !== 0 && i !== n - 1) return;
    const xf = xPos(i, n, p);
    const lbl = s.label ? s.label.slice(0, 5) : `#${i + 1}`;
    page.drawText(lbl, {x: xf - 2, y: p.y - 20, size: 5.5, font, color: C_GRAY, rotate: degrees(-45)});
  });

  return p;
}

// ─── Legend (shared) ─────────────────────────────────────────────────────────
function drawLegend(page, boxX, activeLabels, font) {
  let lx = boxX + CP_L + 55;
  const ly = CH_Y + CH_H - 12;
  const show = Math.min(activeLabels.length, 4);
  for (let i = 0; i < show; i++) {
    const lbl = clip(activeLabels[i], 9);
    page.drawRectangle({x: lx, y: ly - 6, width: 7, height: 7, color: sc(i)});
    page.drawText(lbl, {x: lx + 9, y: ly - 5, size: 6, font, color: C_BLACK});
    lx += 10 + lbl.length * 3.8 + 6;
    if (lx > boxX + CH_W - 5) break;
  }
}

// ─── Line chart ──────────────────────────────────────────────────────────────
function drawLineChart(page, boxX, opts) {
  const p = drawFrame(page, boxX, 'Line Chart', opts);
  drawLegend(page, boxX, opts.activeLabels, opts.font);
  const {activeSeries, activeLabels, yMax} = opts;
  const n = activeSeries.length;
  if (n === 0) return;

  activeLabels.forEach((_, si) => {
    const color = sc(si);
    for (let i = 0; i < n - 1; i++) {
      const v1 = activeSeries[i].values[si] ?? 0;
      const v2 = activeSeries[i + 1].values[si] ?? 0;
      if (v1 === 0 && v2 === 0) continue;
      page.drawLine({
        start: {x: xPos(i, n, p),     y: yPos(v1, yMax, p)},
        end:   {x: xPos(i + 1, n, p), y: yPos(v2, yMax, p)},
        color, thickness: 1.2,
      });
    }
    activeSeries.forEach((s, i) => {
      const v = s.values[si] ?? 0;
      if (v === 0) return;
      page.drawCircle({x: xPos(i, n, p), y: yPos(v, yMax, p), size: 2.5, color});
    });
  });
}

// ─── Bar chart ───────────────────────────────────────────────────────────────
function drawBarChart(page, boxX, opts) {
  const p = drawFrame(page, boxX, 'Bar Chart', opts);
  drawLegend(page, boxX, opts.activeLabels, opts.font);
  const {activeSeries, activeLabels, yMax} = opts;
  const n = activeSeries.length;
  const fc = activeLabels.length;
  if (n === 0 || fc === 0) return;

  const gw  = p.w / n;
  const bw  = Math.min(Math.max(2, (gw - 4) / fc), 20);

  activeSeries.forEach((s, i) => {
    const gx = p.x + (i + 0.5) * gw - (fc * bw) / 2;
    activeLabels.forEach((_, si) => {
      const v  = s.values[si] ?? 0;
      if (v === 0) return;
      const bh = (v / (yMax || 1)) * p.h;
      page.drawRectangle({x: gx + si * bw, y: p.y, width: bw - 0.5, height: bh, color: sc(si)});
    });
  });
}

// ─── Pie chart ───────────────────────────────────────────────────────────────
// Builds a pie-slice polygon path using line approximation (reliable across all
// pdf-lib versions without needing arc-command support).
function piePath(cx, cy, r, startDeg, endDeg) {
  const steps = Math.max(20, Math.ceil(Math.abs(endDeg - startDeg) / 3));
  let d = `M ${cx} ${cy}`;
  for (let i = 0; i <= steps; i++) {
    const deg = startDeg + (i / steps) * (endDeg - startDeg);
    const rad = ((deg - 90) * Math.PI) / 180;
    d += ` L ${(cx + r * Math.cos(rad)).toFixed(2)} ${(cy + r * Math.sin(rad)).toFixed(2)}`;
  }
  return d + ' Z';
}

function drawPieChart(page, boxX, opts) {
  const {activeSeries, activeLabels, font, bold} = opts;

  page.drawText('Pie Chart', {
    x: boxX + CP_L, y: CH_Y + CH_H - 12, size: 8, font: bold, color: C_BLACK,
  });

  const p = plot(boxX);

  const fieldData = activeLabels
    .map((lbl, fi) => ({
      lbl, fi,
      total: activeSeries.reduce((s, r) => s + (r.values[fi] ?? 0), 0),
    }))
    .filter(d => d.total > 0);

  if (fieldData.length === 0) {
    page.drawText('No data', {x: p.x + p.w / 2 - 12, y: p.y + p.h / 2, size: 8, font, color: C_GRAY});
    return;
  }

  const grand = fieldData.reduce((s, d) => s + d.total, 0) || 1;

  // Pie circle dimensions – fit within left 2/3 of the plot area
  const PIE_R  = Math.min(p.h / 2 - 8, (p.w * 0.6) / 2 - 5);
  const PIE_CX = 0;            // SVG-space centre (relative)
  const PIE_CY = 0;
  // Page-space centre
  const pcx = p.x + PIE_R + 6;
  const pcy = p.y + p.h / 2;

  let angle = 0;
  fieldData.forEach(d => {
    const sweep = (d.total / grand) * 360;
    const end   = angle + sweep;
    const color = sc(d.fi);

    // drawSvgPath: pdf-lib flips SVG y-axis, so provide offset:
    //   x = pageCenter.x − svgCenter.x
    //   y = pageCenter.y + svgCenter.y   (adds back the flip offset)
    page.drawSvgPath(piePath(PIE_CX, PIE_CY, PIE_R, angle, end), {
      x: pcx - PIE_CX,
      y: pcy + PIE_CY,
      color,
    });

    // Percentage label at arc midpoint (only if slice ≥ 8%)
    const pct = (d.total / grand) * 100;
    if (pct >= 8) {
      const midRad = (((angle + sweep / 2) - 90) * Math.PI) / 180;
      const lx = pcx + PIE_R * 0.58 * Math.cos(midRad);
      const ly = pcy - PIE_R * 0.58 * Math.sin(midRad); // PDF y up → negate sin
      page.drawText(`${pct.toFixed(0)}%`, {
        x: lx - 5, y: ly - 3, size: 6, font: bold, color: C_WHITE,
      });
    }

    angle = end;
  });

  // Legend to the right of the pie
  const legX = pcx + PIE_R + 10;
  let   legY = pcy + PIE_R * 0.7;
  fieldData.forEach(d => {
    if (legX > p.x + p.w - 10) return;
    page.drawRectangle({x: legX, y: legY - 5, width: 7, height: 7, color: sc(d.fi)});
    page.drawText(clip(d.lbl, 10), {x: legX + 10, y: legY - 4, size: 6, font, color: C_BLACK});
    legY -= 13;
  });
}

// ─── Footer ───────────────────────────────────────────────────────────────────
function drawFooter(page, font) {
  const text = 'Powered by 9Pack Software';
  const size = 7;
  const textWidth = text.length * 4.1;
  page.drawText(text, {
    x: (PW - textWidth) / 2,
    y: 10,
    size,
    font,
    color: C_GRAY,
  });
}

function drawVendorLogo(page, logoImage) {
  if (!logoImage) return;
  const maxH = 28;
  const maxW = 80;
  const {width: iw, height: ih} = logoImage.scale(1);
  const scale = Math.min(maxH / ih, maxW / iw, 1);
  const w = iw * scale;
  const h = ih * scale;
  page.drawImage(logoImage, {x: M, y: 6, width: w, height: h});
}

async function loadVendorLogo(pdfDoc) {
  try {
    const logoPath = await getUserFromStorageAsync('companyLogo');
    if (!logoPath) return null;
    const exists = await RNFS.exists(logoPath);
    if (!exists) return null;
    const b64 = await RNFS.readFile(logoPath, 'base64');
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const lower = logoPath.toLowerCase();
    return lower.endsWith('.png')
      ? await pdfDoc.embedPng(bytes)
      : await pdfDoc.embedJpg(bytes);
  } catch {
    return null;
  }
}

// ─── Table helpers ────────────────────────────────────────────────────────────
const C_STATIC_HDR = rgb(0.93, 0.93, 0.93); // neutral bg for fixed columns

function drawTHeader(page, topY, widths, activeLabels, bold) {
  const FIXED = ['Work Order', 'Date', 'Workflow Name'];
  const allHeaders = [...FIXED, ...activeLabels];
  let x = M;
  allHeaders.forEach((h, ci) => {
    const w    = widths[ci];
    const isFixed = ci < FIXED.length;
    const bg   = isFixed ? C_STATIC_HDR : sc(ci - FIXED.length);
    const fg   = isFixed ? C_BLACK : C_WHITE;
    page.drawRectangle({x, y: topY - HDR_H, width: w, height: HDR_H, color: bg});
    page.drawText(clip(h, Math.max(4, Math.floor(w / 5.5))), {
      x: x + 4, y: topY - HDR_H + 7, size: 8, font: bold, color: fg,
    });
    x += w;
  });
}

function drawTRow(page, s, topY, widths, activeLabels, font, rowNum) {
  if (rowNum % 2 === 1) {
    page.drawRectangle({
      x: M, y: topY - ROW_H,
      width: widths.reduce((a, b) => a + b, 0), height: ROW_H,
      color: C_ALT,
    });
  }
  const cells = [
    s.workorder    || '—',
    s.label        || '—',
    s.workflowname || '—',
    ...activeLabels.map((_, i) => {
      const v = s.values[i];
      return v !== 0 && v != null ? String(v) : '—';
    }),
  ];
  let x = M;
  cells.forEach((cell, ci) => {
    page.drawText(clip(cell, Math.max(4, Math.floor(widths[ci] / 5))), {
      x: x + 4, y: topY - ROW_H + 5, size: 7.5, font, color: C_BLACK,
    });
    x += widths[ci];
  });
}

// ─── Main export ──────────────────────────────────────────────────────────────
export async function generateChartPdf({chartTitle, activeLabels, activeSeries, recordLabel,equipmentObject}) {
  const pdfDoc = await PDFDocument.create();
  const font   = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold   = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = await loadVendorLogo(pdfDoc);

  // Derive yMax / yLabels from data
  const allVals = activeSeries.flatMap(s => s.values);
  const maxVal  = allVals.reduce((m, v) => (v > m ? v : m), 1);
  const yMax    = Math.ceil(maxVal / 100) * 100 || 100;
  const yLabels = buildYLabels(yMax);

  const chartOpts = {activeSeries, activeLabels, yMax, yLabels, font, bold};
  const widths    = tableWidths(activeLabels);

  // ── Page 1: title + 3 charts + first batch of table rows ──────────────────
  const page1 = pdfDoc.addPage([PW, PH]);
  // Title block
  const titleY = PH - M;
  const titleText = [recordLabel, equipmentObject?.note].filter(Boolean).join(' - ');
  page1.drawText(`${titleText} - Report`, {
    x: M, y: titleY - 16, size: 15, font: bold, color: C_BLACK,
  });
  
  const now = new Date();
  const sub = [
    recordLabel ? `Equipment: ${recordLabel}` : null,
    `Type: ${equipmentObject?.equipment_type || '—'}`,
    `Serial No: ${equipmentObject?.serial_number || '—'}`,
    `Modal No: ${equipmentObject?.model_number || '—'}`,
    `Manufacturer Code: ${equipmentObject?.manufacturer_code || '—'}`,
    `Generated: ${now.getMonth()+1}/${now.getDate()}/${now.getFullYear()}`,
    `Records: ${activeSeries.length}`,
  ].filter(Boolean).join('   |   ');
  page1.drawText(sub, {x: M, y: titleY - 32, size: 8, font, color: C_GRAY});

  // 3 charts
  drawLineChart(page1, chBoxX(0), chartOpts);
  drawBarChart (page1, chBoxX(1), chartOpts);
  drawPieChart (page1, chBoxX(2), chartOpts);

  drawFooter(page1, font);
  drawVendorLogo(page1, logoImage);

  // Table on page 1
  drawTHeader(page1, T1_TOP, widths, activeLabels, bold);
  let rowIdx = 0;
  let rowTop = T1_TOP - HDR_H;
  const end1 = Math.min(R1_MAX, activeSeries.length);
  for (let ri = 0; ri < end1; ri++) {
    drawTRow(page1, activeSeries[ri], rowTop, widths, activeLabels, font, ri);
    rowTop -= ROW_H;
    rowIdx++;
  }

  // ── Overflow pages ────────────────────────────────────────────────────────
  while (rowIdx < activeSeries.length) {
    const page = pdfDoc.addPage([PW, PH]);
    drawFooter(page, font);
    drawVendorLogo(page, logoImage);
    drawTHeader(page, T2_TOP, widths, activeLabels, bold);
    let top = T2_TOP - HDR_H;
    const endR = Math.min(rowIdx + R2_MAX, activeSeries.length);
    for (let ri = rowIdx; ri < endR; ri++) {
      drawTRow(page, activeSeries[ri], top, widths, activeLabels, font, ri - rowIdx);
      top -= ROW_H;
    }
    rowIdx = endR;
  }

  // ── Save to file ──────────────────────────────────────────────────────────
  const bytes = await pdfDoc.save();
  const b64   = uint8ToBase64(bytes);
  const dir   = Platform.OS === 'android' ? RNFS.CachesDirectoryPath : RNFS.TemporaryDirectoryPath;
  const fileLabel = [recordLabel, equipmentObject?.note].filter(Boolean).join('-').replace(/[^a-zA-Z0-9_\-]/g, '_');
  const path  = `${dir}/${fileLabel || 'chart_report'}.pdf`;
  await RNFS.writeFile(path, b64, 'base64');
  return path;
}
