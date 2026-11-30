// Standalone "Estimate Proposals" PDF - division header, service site, every
// proposal section's line items and its total, then the estimate subtotal /
// tax / total. Triggered from the PDF icon on ProposalSectionHeader.
// Deliberately independent of the mapped-form PDF pipeline used by
// workflow-step completion (checkoutForm/*), same as WorkOrderSummaryPdf.

import {Image} from 'react-native';
import {Buffer} from 'buffer';
import RNFS from 'react-native-fs';
import {generatePDF} from 'react-native-html-to-pdf';
import {getOne, getPdfFolderPath} from '../../workflow/WorkFlowUtils/viewFormUtils';
import {getCompanyLogoPath} from '../../../services/LocalDeviceStorage';
import {sniffImageMime} from '../../../utils/MediaUri';
import {NINE_PACK_LOGO_SVG_STRING} from '../../../components/atoms/NinePackLogoSvgString';
import {useLoginDetailsStore} from '../../../store/globalStore';
import Strings from '../../../utils/Strings';
import {sectionTotal, estimateTotal, groupLineItemsByType} from './proposalTotals';
import {PROPOSAL_ITEM_TYPE} from './proposalItemTypes';
import {renameText} from '../../../Hooks/usePageNames';

const PDF_WIDTH_PT = 612;
const PDF_HEIGHT_PT = 792;

const esc = value =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const TYPE_LABEL = {
  [PROPOSAL_ITEM_TYPE.PART]: 'Part',
  [PROPOSAL_ITEM_TYPE.FLAT_RATE]: 'Flat Rate',
  [PROPOSAL_ITEM_TYPE.LABOR]: 'Labor',
  [PROPOSAL_ITEM_TYPE.MISC]: 'Misc',
};

const fmtMoney = val => {
  const n = parseFloat(val);
  return isNaN(n) ? '0.00' : n.toFixed(2);
};

const fmtQty = val => {
  if (val === null || val === undefined || val === '') return '';
  const n = parseFloat(val);
  if (isNaN(n)) return String(val);
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
};

const pickField = (row, patterns) => {
  if (!row) return undefined;
  const keys = Object.keys(row);
  for (const re of patterns) {
    const key = keys.find(k => re.test(k) && row[k] != null && String(row[k]).trim() !== '');
    if (key) return row[key];
  }
  return undefined;
};

const loadDivision = async () => {
  try {
    const divisionId = useLoginDetailsStore.getState()?.[Strings.COMPANYID];
    const division = await getOne('SELECT * FROM division WHERE division_id = ?', [divisionId || 0]);
    return {
      name: division?.division_name ?? division?.name,
      address: pickField(division, [/^(division_)?address$/i]),
      city: pickField(division, [/^(division_)?city$/i]),
      state: pickField(division, [/^(division_)?state$/i]),
      zip_code: pickField(division, [/^(division_)?zip_code$/i]),
    };
  } catch {
    return {};
  }
};

const mimeFor = path => {
  const ext = (path.split('?')[0].split('.').pop() || '').toLowerCase();
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'gif' || ext === 'webp' || ext === 'bmp') return `image/${ext}`;
  return 'image/png';
};

// The stored company logo is often an SVG saved under a .jpg name (see
// LocalDeviceStorage.getCompanyLogoPath), so sniff the real content instead
// of trusting the file extension.
const readLocalAsDataUrl = async rawPath => {
  if (!rawPath || typeof rawPath !== 'string') return null;
  try {
    const cleanPath = rawPath.split('?')[0].replace('file://', '');
    if (!(await RNFS.exists(cleanPath))) return null;
    const base64 = await RNFS.readFile(cleanPath, 'base64');
    return `data:${sniffImageMime(base64) ?? mimeFor(cleanPath)};base64,${base64}`;
  } catch {
    return null;
  }
};

// The company logo (from login sync) is only on-device after it's been
// synced once; fall back to the bundled app logo rather than leaving the
// header blank (same fallback PartImage uses for the parts placeholder).
// const loadFallbackLogoDataUrl = async () => {
//   try {
//     const src = Image.resolveAssetSource(require('../../../assets/Images/nlogo.png'));
//     const res = await fetch(src.uri);
//     if (!res.ok) return null;
//     const buf = await res.arrayBuffer();
//     return `data:image/png;base64,${Buffer.from(buf).toString('base64')}`;
//   } catch (error) {
//     console.warn('Estimate proposals PDF: fallback logo load failed:', error);
//     return null;
//   }
// };
const loadFallbackLogoDataUrl = async () => {
  try {
    return `data:image/svg+xml;base64,${Buffer.from(NINE_PACK_LOGO_SVG_STRING).toString('base64')}`;
  } catch (error) {
    console.warn('Estimate proposals PDF: fallback logo load failed:', error);
    return null;
  }
};

const today = () => {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;
};

const lineItemsTableHtml = lineItems => `
    <table class="eps-table">
      <thead>
        <tr>
          <th style="width:7%">Qty</th>
          <th style="width:14%">${renameText('Part No.')}</th>
          <th style="width:10%">Type</th>
          <th>Description</th>
          <th style="width:9%">Hours</th>
          <th style="width:12%">Unit Price</th>
          <th style="width:12%">Extended</th>
        </tr>
      </thead>
      <tbody>${lineItems
        .map(item => {
          const isLabor = item.type === PROPOSAL_ITEM_TYPE.LABOR;
          return `<tr>
        <td>${esc(fmtQty(item.quantity))}</td>
        <td>${esc(item.partNumber ?? '')}</td>
        <td>${esc(renameText(TYPE_LABEL[item.type] ?? ''))}</td>
        <td>${esc(item.description ?? item.name ?? '')}</td>
        <td>${isLabor ? esc(fmtQty(item.quantity)) : ''}</td>
        <td>${esc(fmtMoney(item.unitPrice))}</td>
        <td>${esc(fmtMoney((Number(item.unitPrice) || 0) * (Number(item.quantity) || 0)))}</td>
      </tr>`;
        })
        .join('')}</tbody>
    </table>`;

// Mixed List: one table in entry order. Categories: one table per item type
// (Parts, Flat Rate, Labors, Miscellaneous), each with its own subtotal -
// same grouping as the "Show as" toggle on screen (groupLineItemsByType).
const sectionLineItemsHtml = (section, groupByCategory) => {
  const lineItems = section.lineItems ?? [];
  if (lineItems.length === 0) {
    return `
    <div class="eps-section-title">Line Items:</div>
    <div class="eps-empty">No line items have been added</div>`;
  }
  if (!groupByCategory) {
    return `
    <div class="eps-section-title">Line Items:</div>
    ${lineItemsTableHtml(lineItems)}`;
  }
  return groupLineItemsByType(lineItems)
    .map(
      group => `
    <div class="eps-section-title">${esc(renameText(group.groupLabel))}:</div>
    ${lineItemsTableHtml(group.lineItems)}
    <div class="eps-group-total">Subtotal: ${fmtMoney(group.subtotal)}</div>`,
    )
    .join('');
};

const buildHtml = ({logo, estimate, division, sections, groupByCategory}) => {
  const cityStateZip = [estimate?.city, estimate?.state, estimate?.zip_code].filter(Boolean).join(', ');
  const divisionCityStateZip = [division?.city, division?.state, division?.zip_code].filter(Boolean).join(', ');
  const hasDivisionInfo = !!(division?.name || division?.address || divisionCityStateZip);

  const subtotal = estimateTotal(sections);
  const estimateNo = estimate?.interface_number ?? estimate?.estimate_id ?? '';

  const sectionsHtml = sections
    .map(
      (section, index) => `
    <div class="eps-bar">
      <span>Proposal ${index + 1}: ${esc(section.name || `Proposal ${index + 1}`)}</span>
      <span>Proposal Total: ${fmtMoney(sectionTotal(section))}</span>
    </div>
    ${sectionLineItemsHtml(section, groupByCategory)}`,
    )
    .join('');

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      html, body { margin: 0; padding: 0; background: #fff; }
      body { font-family: Arial, Helvetica, sans-serif; font-size: 12px; color: #000; padding: 24px 34px; }
      .eps-head { display: flex; justify-content: space-between; align-items: flex-start; }
      .eps-logo { height: 58px; }
      .eps-meta { font-weight: 700; font-size: 13px; margin-bottom: 4px; text-align: right; }
      .eps-division { text-align: center; font-size: 12px; margin: 4px 0 0; }
      .eps-rule { border: 0; border-top: 3px solid #bbb; margin: 10px 0 0; }
      .eps-service-site { margin: 12px 0; line-height: 1.6; }
      .eps-label { font-weight: 700; }
      .eps-bar { display: flex; justify-content: space-between; background: #dde3ea; border: 1px solid #000;
        padding: 4px 8px; font-weight: 700; margin: 14px 0 6px; font-size: 12px; }
      .eps-section-title { font-weight: 700; margin: 4px 0 6px; font-size: 12px; }
      .eps-empty { font-style: italic; color: #555; margin: 0 0 10px; font-size: 12px; }
      .eps-group-total { text-align: right; font-weight: 700; margin: 0 0 10px; font-size: 12px; }
      .eps-table { width: 100%; border-collapse: collapse; margin: 2px 0 8px; }
      .eps-table th, .eps-table td { border: 1px solid #000; padding: 4px 6px; font-size: 11px; }
      .eps-table th { background: #eef1f4; text-align: center; font-weight: 700; }
      .eps-table td:first-child, .eps-table th:first-child { text-align: center; }
      .eps-table td:nth-child(5), .eps-table td:nth-child(6), .eps-table td:nth-child(7) { text-align: right; }
      .eps-totals { margin-top: 18px; text-align: right; }
      .eps-totals-row { font-size: 13px; margin: 2px 0; }
      .eps-totals-row.eps-grand { font-weight: 700; font-size: 14px; border-top: 1px solid #000; padding-top: 4px; }
      .eps-foot { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 40px; padding-top: 10px; border-top: 1px solid #ccc; }
      .eps-sign-col { display: flex; flex-direction: column; align-items: flex-end; }
      .eps-sign-box { width: 200px; height: 50px; margin-top: 2px; border: 1px solid #000; }
      .eps-note { text-align: center; font-weight: 700; margin-top: 8px; font-size: 11px; }
    </style>
  </head>
  <body>
    <div class="eps-head">
      ${logo ? `<img class="eps-logo" src="${logo}" />` : '<div></div>'}
      <div>
        <div class="eps-meta">Date: ${esc(today())}</div>
        <div class="eps-meta">${renameText('Estimate:')} ${esc(estimateNo)}</div>
      </div>
    </div>
    ${
      hasDivisionInfo
        ? `<div class="eps-division">${esc(division?.name)}</div>
           ${division?.address ? `<div class="eps-division">${esc(division.address)}</div>` : ''}
           ${divisionCityStateZip ? `<div class="eps-division">${esc(divisionCityStateZip)}</div>` : ''}`
        : ''
    }
    <hr class="eps-rule" />
    <div class="eps-service-site">
      <span class="eps-label">Service Site:</span>
      <div>${esc(estimate?.customer_name ?? '')}</div>
      ${estimate?.address ? `<div>${esc(estimate.address)}</div>` : ''}
      ${cityStateZip ? `<div>${esc(cityStateZip)}</div>` : ''}
    </div>
    ${sectionsHtml}
    <div class="eps-totals">
      <div class="eps-totals-row">Subtotal: ${fmtMoney(subtotal)}</div>
      <div class="eps-totals-row">Tax: ${fmtMoney(0)}</div>
      <div class="eps-totals-row eps-grand">${renameText('Estimate Total:')} ${fmtMoney(subtotal)}</div>
    </div>
    <div class="eps-foot">
      <div><span class="eps-label">${renameText('Customer Name:')} ${esc(estimate?.customer_name ?? '')}</span></div>
      <div class="eps-sign-col">
        <span class="eps-label">Signature:</span>
        <div class="eps-sign-box"></div>
      </div>
    </div>
    <div class="eps-note">${renameText('Please Note: This is an estimate only and not an invoice. A final invoice will be issued once work is completed.')}</div>
  </body>
</html>`;
};

/** @returns {Promise<{ success: boolean, data?: { name: string, path: string }, reason?: string }>} */
export const generateEstimateProposalsPdf = async ({estimateId, sections, groupByCategory = false}) => {
  try {
    const estimate = await getOne('SELECT * FROM estimate WHERE estimate_id = ?', [estimateId || 0]);

    const [logoPath, division] = await Promise.all([getCompanyLogoPath(), loadDivision()]);
    const storedLogo = typeof logoPath === 'string' && logoPath.length > 0 ? await readLocalAsDataUrl(logoPath) : null;
    const logo = storedLogo ?? (await loadFallbackLogoDataUrl());

    const html = buildHtml({logo, estimate, division, sections: sections ?? [], groupByCategory});

    const estimateNo = estimate?.interface_number ?? estimate?.estimate_id ?? estimateId;
    const fileName = `EstimateProposals_${estimateNo}_${Date.now()}.pdf`;
    const result = await generatePDF({
      html,
      fileName: fileName.replace(/\.pdf$/i, ''),
      width: PDF_WIDTH_PT,
      height: PDF_HEIGHT_PT,
      padding: 0,
      bgColor: '#FFFFFF',
      shouldPrintBackgrounds: true,
    });

    const folderPath = getPdfFolderPath();
    const filePath = `${folderPath}/${fileName}`;
    if (!(await RNFS.exists(folderPath))) await RNFS.mkdir(folderPath);
    if (await RNFS.exists(filePath)) await RNFS.unlink(filePath);
    await RNFS.moveFile(result.filePath.replace('file://', ''), filePath);

    return {success: true, data: {name: fileName, path: filePath}};
  } catch (error) {
    console.error('Error generating estimate proposals PDF:', error);
    return {success: false, reason: error?.message};
  }
};
