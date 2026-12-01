// "Work Order Summary" PDF from the header menu. When the division has a master
// form flagged work_order_form, the server fills that form and the result is
// cached for offline viewing; otherwise the built-in HTML layout (logo, service
// site, line items, labor log, signatures) is used.

import RNFS from 'react-native-fs';
import NetInfo from '@react-native-community/netinfo';
import { sniffImageMime } from '../../../../utils/MediaUri';
import moment from 'moment';
import { generatePDF } from 'react-native-html-to-pdf';
import { getAll, getOne, getPdfFolderPath } from '../../../workflow/WorkFlowUtils/viewFormUtils';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  attachmentCachePath,
  downloadAttachmentToCache,
  getCompanyLogoPath,
  toLocalFileName,
} from '../../../../services/LocalDeviceStorage';
import { getDivisionMasterForm, getMasterFormFieldValues } from '../../../../services/AuthService';
import { getRegistryDataAync } from '../../../../services/PartsService';
import { getAttachmentsByReferenceIdAndType } from '../../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import { notesTagsTypes } from '../../../../utils/constants';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import Strings from '../../../../utils/Strings';
import { renameText } from '../../../../Hooks/usePageNames';

const PAGE_W = 816;
const PDF_WIDTH_PT = 612;
const PDF_HEIGHT_PT = 792;

const esc = value =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// The division table's schema comes from the server, so match its address
// columns by name pattern instead of hard-coding one spelling.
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

const fetchRemoteAsDataUrl = async url => {
  try {
    const response = await fetch(url.replace(/ /g, '%20'));
    const blob = await response.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

// A signature attachment's usable path can live under any of these fields
// depending on whether it was captured offline or synced — try each in turn,
// resolving remote (blob) URLs and local file paths differently.
const resolveAttachmentDataUrl = async attachment => {
  const candidates = [
    attachment?.local_file_path,
    attachment?.original_file_path,
    attachment?.original_path_url,
    attachment?.file_path,
  ].filter(Boolean);

  for (const candidate of candidates) {
    const isRemote = /^https?:\/\//i.test(candidate);
    const result = isRemote ? await fetchRemoteAsDataUrl(candidate) : await readLocalAsDataUrl(candidate);
    if (result) return result;
  }
  return null;
};

const today = () => {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;
};

const fmtMoney = val => {
  const n = parseFloat(val);
  return isNaN(n) ? '' : n.toFixed(2);
};

const fmtQty = val => {
  if (val === null || val === undefined || val === '') return '';
  const n = parseFloat(val);
  if (isNaN(n)) return String(val);
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
};

// Parts on the work order — same source as the Registry tab (online only).
const loadLineItems = async interfaceNumber => {
  if (!interfaceNumber) return [];
  try {
    const res = await getRegistryDataAync(interfaceNumber);
    return (Array.isArray(res) ? res : [])
      .map(item => ({ ...item, quantity: item?.quantity ?? item?.line_item_count }))
      .filter(item => Number(item.quantity) > 0);
  } catch {
    return [];
  }
};

// Labor log rows from the local activity_line table — the same data synced by
// localdbTimeSheet for every work order, one row per status change (e.g.
// STARTED/SUSPENDED) across all technicians who worked the WO.
const loadLaborRows = async sono => {
  const workOrderId = MathTruncStringHandler(sono);
  if (!workOrderId) return [];
  try {
    const rows = await getAll(
      `SELECT al.technician_code, al.status, al.start_time, al.end_time,
              t.name AS technician_name,
              COALESCE(wow.label_workflow, wf.workflow_name) AS workflow_name
       FROM activity_line al
       LEFT JOIN technician t ON t.technician_code = al.technician_code
       LEFT JOIN work_order_workflow wow ON wow.work_order_workflow_id = al.work_order_workflow_id
       LEFT JOIN work_Flows wf ON wf.workflow_id = wow.workflow_id
       WHERE al.work_order_id = ?
       ORDER BY al.start_time ASC`,
      [workOrderId],
    );

    const wallClock = value => {
      const match = String(value ?? '').match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)/);
      return match ? moment(`${match[1]} ${match[2]}`, ['YYYY-MM-DD HH:mm:ss', 'YYYY-MM-DD HH:mm'], true) : null;
    };

    return (rows || []).map(r => {
      const startMoment = wallClock(r?.start_time);
      const endMoment = wallClock(r?.end_time);

      let hours = '';
      if (r?.start_time && r?.end_time) {
        let seconds = endMoment?.isValid() && startMoment?.isValid() ? endMoment.diff(startMoment, 'seconds') : 0;
        if (seconds < 0) seconds += 24 * 60 * 60;
        hours = (seconds / 3600).toFixed(2);
      }

      return {
        technician_code: r?.technician_code ?? '',
        technician_name: r?.technician_name ?? '',
        status: r?.status ?? '',
        workflow_name: r?.workflow_name ?? '',
        date: startMoment?.isValid() ? startMoment.format('MM/DD/YYYY') : '',
        start: startMoment?.isValid() ? startMoment.format('h:mm A') : '',
        end: endMoment?.isValid() ? endMoment.format('h:mm A') : '',
        hours,
      };
    });
  } catch {
    return [];
  }
};

const loadSignatureByType = async (sono, referenceType) => {
  try {
    const list = await getAttachmentsByReferenceIdAndType(MathTruncStringHandler(sono), referenceType);
    const latest = [...(list || [])].sort((a, b) => new Date(b.created_date) - new Date(a.created_date))[0];
    if (!latest) return null;
    return resolveAttachmentDataUrl(latest);
  } catch {
    return null;
  }
};

const loadSignatures = async sono => {
  const [pre, post] = await Promise.all([
    loadSignatureByType(sono, notesTagsTypes.work_order_pre_signature),
    loadSignatureByType(sono, notesTagsTypes.work_order_post_signature),
  ]);
  return { pre, post };
};

const buildHtml = ({ logo, woNo, division, customer, lineItems, materialTotal, laborRows, signatures }) => {
  const cityStateZip = [customer?.city, customer?.state, customer?.zip_code].filter(Boolean).join(', ');
  const divisionCityStateZip = [division?.city, division?.state, division?.zip_code].filter(Boolean).join(', ');
  const hasDivisionInfo = !!(division?.name || division?.address || divisionCityStateZip);

  const lineItemsSection =
    lineItems.length > 0
      ? `
    <div class="wos-section-title">Line Items:</div>
    <table class="wos-table">
      <thead>
        <tr>
          <th style="width:8%">Qty</th>
          <th style="width:18%">${renameText('Part No.')}</th>
          <th>Description</th>
          <th style="width:14%">Unit Price</th>
          <th style="width:14%">Extended</th>
        </tr>
      </thead>
      <tbody>${lineItems
        .map(
          item => `<tr>
        <td>${esc(fmtQty(item?.quantity))}</td>
        <td>${esc(item?.part_number ?? '')}</td>
        <td>${esc(item?.description ?? item?.name ?? '')}</td>
        <td>${esc(fmtMoney(item?.net_price))}</td>
        <td>${esc(fmtMoney(item?.extended_price))}</td>
      </tr>`,
        )
        .join('')}</tbody>
    </table>
    <div class="wos-total">Total Material: ${esc(materialTotal)}</div>`
      : `
    <div class="wos-section-title">Line Items:</div>
    <div class="wos-empty">No line items have been added</div>`;

  const laborSection =
    laborRows.length > 0
      ? `
    <div class="wos-section-title">${renameText('Labor:')}</div>
    <table class="wos-table">
      <thead>
        <tr>
          <th style="width:12%">Tech Code</th>
          <th style="width:14%">Status</th>
          <th>Workflow</th>
          <th style="width:12%">Date</th>
          <th style="width:12%">Start</th>
          <th style="width:12%">End</th>
          <th style="width:10%">Hours</th>
        </tr>
      </thead>
      <tbody>${laborRows
        .map(
          row => `<tr>
        <td>${esc(row.technician_code)}</td>
        <td>${esc(row.status)}</td>
        <td>${esc(row.workflow_name)}</td>
        <td>${esc(row.date)}</td>
        <td>${esc(row.start)}</td>
        <td>${esc(row.end)}</td>
        <td>${esc(row.hours)}</td>
      </tr>`,
        )
        .join('')}</tbody>
    </table>
    <div class="wos-total">Total Hours: ${esc(laborRows.reduce((sum, row) => sum + (parseFloat(row.hours) || 0), 0).toFixed(2))}</div>`
      : `
    <div class="wos-section-title">${renameText('Labor:')}</div>
    <div class="wos-empty">${renameText('No labor has been added')}</div>`;

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=${PAGE_W}" />
    <style>
      * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      html, body { margin: 0; padding: 0; background: #fff; }
      body { font-family: Arial, Helvetica, sans-serif; font-size: 12px; color: #000; padding: 24px 34px; }
      .wos-head { display: flex; justify-content: space-between; align-items: flex-start; }
      .wos-logo { height: 58px; }
      .wos-meta { font-weight: 700; font-size: 13px; margin-bottom: 4px; text-align: right; }
      .wos-rule { border: 0; border-top: 3px solid #bbb; margin: 10px 0 0; }
      .wos-division { text-align: center; font-size: 12px; margin: 4px 0 0; }
      .wos-service-site { margin: 12px 0; line-height: 1.6; }
      .wos-label { font-weight: 700; }
      .wos-section-title { font-weight: 700; text-decoration: underline; margin: 14px 0 6px; font-size: 13px; }
      .wos-empty { font-style: italic; color: #555; margin: 0 0 10px; font-size: 12px; }
      .wos-table { width: 100%; border-collapse: collapse; margin: 2px 0 8px; }
      .wos-table th, .wos-table td { border: 1px solid #000; padding: 4px 6px; font-size: 11px; }
      .wos-table th { background: #dde3ea; text-align: center; font-weight: 700; }
      .wos-total { text-align: right; font-weight: 700; margin: 4px 0 10px; font-size: 13px; }
      .wos-foot { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 40px; padding-top: 10px; border-top: 1px solid #ccc; }
      .wos-sign-group { display: flex; gap: 16px; }
      .wos-sign-col { display: flex; flex-direction: column; align-items: flex-end; }
      .wos-sign-box { width: 200px; height: 50px; margin-top: 2px; border: 1px solid #000; display: flex; align-items: center; justify-content: center; }
      .wos-sign-img { max-width: 100%; max-height: 100%; object-fit: contain; }
      .wos-note { text-align: center; font-weight: 700; margin-top: 8px; font-size: 11px; }
    </style>
  </head>
  <body>
    <div class="wos-head">
      ${logo ? `<img class="wos-logo" src="${logo}" />` : '<div></div>'}
      <div>
        <div class="wos-meta">Date: ${esc(today())}</div>
        <div class="wos-meta">SO #: ${esc(woNo)}</div>
      </div>
    </div>
    ${
      hasDivisionInfo
        ? `<div class="wos-division">${esc(division?.name)}</div>
           ${division?.address ? `<div class="wos-division">${esc(division.address)}</div>` : ''}
           ${divisionCityStateZip ? `<div class="wos-division">${esc(divisionCityStateZip)}</div>` : ''}`
        : ''
    }
    <hr class="wos-rule" />
    <div class="wos-service-site">
      <span class="wos-label">Service Site:</span>
      <div>${esc(customer?.name ?? '')}</div>
      ${customer?.address ? `<div>${esc(customer.address)}</div>` : ''}
      ${cityStateZip ? `<div>${esc(cityStateZip)}</div>` : ''}
    </div>
    ${lineItemsSection}
    ${laborSection}
    <div class="wos-foot">
      <div><span class="wos-label">${renameText('Customer Name:')} ${esc(customer?.name ?? '')}</span></div>
      <div class="wos-sign-group">
        ${signatures?.pre ? `
        <div class="wos-sign-col">
          <span class="wos-label">Pre-work Signature:</span>
          <div class="wos-sign-box"><img class="wos-sign-img" src="${signatures.pre}" /></div>
        </div>` : ''}
        ${signatures?.post ? `
        <div class="wos-sign-col">
          <span class="wos-label">Post work Signature:</span>
          <div class="wos-sign-box"><img class="wos-sign-img" src="${signatures.post}" /></div>
        </div>` : ''}
      </div>
    </div>
    <div class="wos-note">${renameText('Please Note: This is not an invoice and is a work order summary only. A final invoice will be issued once work is completed.')}</div>
  </body>
</html>`;
};

const isFormFlagOn = value => value === true || Number(value) === 1 || String(value ?? '').toLowerCase() === 'true';

export const MASTER_FORM_FLAGS = {
  WORK_ORDER: 'work_order_form',
  ESTIMATE: 'estimate_form',
};

const hasFlagValue = value => value != null && String(value).trim() !== '';

const loadLocalMasterForm = async (flagKey, masterFormId) => {
  try {
    if (masterFormId) {
      return await getOne(`SELECT master_form_id, name, ${flagKey} AS flag FROM master_form WHERE master_form_id = ?`, [
        MathTruncStringHandler(masterFormId) || 0,
      ]);
    }
    const rows = await getAll(`SELECT master_form_id, name, ${flagKey} AS flag FROM master_form WHERE ${flagKey} IS NOT NULL`);
    return rows.find(row => isFormFlagOn(row.flag)) ?? null;
  } catch {
    return null;
  }
};

const divisionFormCacheKey = divisionId => `divisionMasterForm:${divisionId}`;
const NO_DIVISION_FORM = 'none';

const resolveFlaggedForm = async (flagKey, form) => {
  const localRow = await loadLocalMasterForm(flagKey, form.master_form_id);
  const enabled = hasFlagValue(localRow?.flag) ? isFormFlagOn(localRow.flag) : isFormFlagOn(form?.[flagKey]);
  return enabled ? form : null;
};

const fetchDivisionMasterForm = async divisionId => {
  const response = await getDivisionMasterForm(divisionId).catch(() => null);
  if (!response) return { answered: false, form: null };
  const form = response.success && response.data?.master_form_id ? response.data : null;
  const cacheValue = form ? JSON.stringify({ ...form, pdf_url: undefined }) : NO_DIVISION_FORM;
  await AsyncStorage.setItem(divisionFormCacheKey(divisionId), cacheValue).catch(() => {});
  return { answered: true, form };
};

const loadOfflineMasterForm = async (flagKey, divisionId) => {
  const cached = await AsyncStorage.getItem(divisionFormCacheKey(divisionId)).catch(() => null);
  if (cached === NO_DIVISION_FORM) return null;
  if (cached) {
    try {
      return await resolveFlaggedForm(flagKey, JSON.parse(cached));
    } catch {
      return null;
    }
  }
  const localForm = await loadLocalMasterForm(flagKey);
  return localForm
    ? { master_form_id: localForm.master_form_id, name: String(localForm.name ?? '').replace(/^original_/i, '') }
    : null;
};

const isOnline = async () => (await NetInfo.fetch()).isConnected !== false;

export const loadDivisionMasterForm = async (flagKey, connected) => {
  const divisionId = MathTruncStringHandler(useLoginDetailsStore.getState()?.[Strings.COMPANYID]);
  const online = connected ?? (await isOnline());
  const { answered, form } = online ? await fetchDivisionMasterForm(divisionId) : { answered: false, form: null };
  if (!answered) {
    return loadOfflineMasterForm(flagKey, divisionId);
  }
  return form ? resolveFlaggedForm(flagKey, form) : null;
};

const summaryCacheKey = recordIds =>
  `summaryPdf:${Object.entries(recordIds)
    .map(([key, value]) => `${key}:${value}`)
    .join(':')}`;

const loadCachedSummary = async recordIds => {
  const fileName = await AsyncStorage.getItem(summaryCacheKey(recordIds)).catch(() => null);
  if (!fileName) return null;
  const filePath = await attachmentCachePath(fileName);
  return (await RNFS.exists(filePath)) ? { name: fileName, path: filePath } : null;
};

const generateFromServer = async (form, recordIds) => {
  const response = await getMasterFormFieldValues({ master_form_id: form.master_form_id, ...recordIds });
  const file = response?.success ? response.data : null;
  if (!file?.url) {
    return { success: false, reason: response?.reason || Strings.SUMMARY_GENERATE_FAILED };
  }
  const recordSuffix = Object.values(recordIds).join('_');
  const fileName = toLocalFileName(file.file_name || `${form.name}_${form.master_form_id}_${recordSuffix}.pdf`);
  const filePath = await downloadAttachmentToCache(file.url, fileName, null, true);
  await AsyncStorage.setItem(summaryCacheKey(recordIds), fileName).catch(() => {});
  return { success: true, data: { name: fileName, path: filePath } };
};

const generateSummary = async (form, recordIds, connected) => {
  const result = connected
    ? await generateFromServer(form, recordIds).catch(error => ({ success: false, reason: error?.message }))
    : { success: false, reason: Strings.SUMMARY_NOT_SAVED_OFFLINE };
  if (result.success) return result;
  const cached = await loadCachedSummary(recordIds);
  return cached ? { success: true, data: cached, stale: connected } : result;
};

/** @returns {Promise<{ success: boolean, data?: { name: string, path: string }, reason?: string }>} */
export const generateWorkOrderSummaryPdf = async ({ sono }) => {
  try {
    const connected = await isOnline();
    const form = await loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER, connected);
    if (form) {
      return await generateSummary(form, { work_order_id: MathTruncStringHandler(sono) }, connected);
    }
    return await generateHtmlSummaryPdf({ sono });
  } catch (error) {
    console.error('Error generating work order summary PDF:', error);
    return { success: false, reason: error?.message };
  }
};

/** @returns {Promise<{ success: boolean, data?: { name: string, path: string }, reason?: string }>} */
export const generateEstimateSummaryPdf = async ({ estimateId }) => {
  try {
    const connected = await isOnline();
    const form = await loadDivisionMasterForm(MASTER_FORM_FLAGS.ESTIMATE, connected);
    if (!form) {
      return { success: false, reason: renameText(Strings.SUMMARY_NO_ESTIMATE_FORM) };
    }
    return await generateSummary(form, { estimate_id: MathTruncStringHandler(estimateId) }, connected);
  } catch (error) {
    console.error('Error generating estimate summary PDF:', error);
    return { success: false, reason: error?.message };
  }
};

const generateHtmlSummaryPdf = async ({ sono }) => {
  try {
    const workOrder = await getOne('SELECT * FROM work_order WHERE work_order_id = ?', [
      MathTruncStringHandler(sono) || 0,
    ]);
    const customer = await getOne('SELECT * FROM customer WHERE customer_id = ?', [workOrder?.customer_id || 0]);

    const woNo = workOrder?.interface_number ?? workOrder?.interfacenumber ?? sono;

    const [lineItems, laborRows, logoPath, signatures, division] = await Promise.all([
      loadLineItems(workOrder?.interface_number),
      loadLaborRows(sono),
      getCompanyLogoPath(),
      loadSignatures(sono),
      loadDivision(),
    ]);

    const logo = typeof logoPath === 'string' && logoPath.length > 0 ? await readLocalAsDataUrl(logoPath) : null;
    const materialTotal = lineItems.reduce((sum, li) => sum + (parseFloat(li?.extended_price) || 0), 0).toFixed(2);

    const html = buildHtml({ logo, woNo, division, customer, lineItems, materialTotal, laborRows, signatures });

    const fileName = `WorkOrderSummary_${woNo}_${Date.now()}.pdf`;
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

    return { success: true, data: { name: fileName, path: filePath } };
  } catch (error) {
    console.error('Error generating work order summary PDF:', error);
    return { success: false, reason: error?.message };
  }
};
