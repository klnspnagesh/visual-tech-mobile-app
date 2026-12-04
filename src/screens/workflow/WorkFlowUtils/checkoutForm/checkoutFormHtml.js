// Checkout form layout — ismapping 1 (Work Order form) and 3 (Work Order
// Workflow form). Port of the web CheckoutFormHtml component: same
// stream → paginate → render pipeline and CSS, emitting an HTML string.
// Level 1 has no steps; level 3 adds the Workflow Steps table under Description.

import {
  PAGE_H,
  BODY_PAD,
  ROW_H,
  THEAD_H,
  chunk,
  commentHeight,
  esc,
  buildStepRows,
  renderStepsTable,
  renderThumb,
  renderFooterSignature,
  paginate,
  takeTableBlock,
  wrapDocument,
} from './mappedFormShared';
import { renameText } from '../../../../Hooks/usePageNames';

const HEADER_H = 80; // compact header (continuation pages)
const HEADER_FULL_H = 170; // + division lines, web, rule (first page)
const FOOTER_H = 100;
const SECTION_H = 24;
const TOP3_H = 90;
const ATTACH_PER_ROW = 3;
const ATTACH_ROW_H = 180;
const TOTAL_H = 30;

// Same five columns (and headings) as the web form
export const EQUIP_LABELS = {
  model: 'Model',
  serial: 'Serial',
  equipmenttype: 'Equipmenttype',
  description1: 'Description1',
  description2: 'Description2',
};

export const EQUIP_ORDER = Object.keys(EQUIP_LABELS);

const fmtPrice = val => {
  if (val === null || val === undefined || val === '') return '';
  const n = parseFloat(val);
  return isNaN(n) ? String(val) : n.toFixed(2);
};

const fmtQty = val => {
  if (val === null || val === undefined || val === '') return '';
  const n = parseFloat(val);
  if (isNaN(n)) return String(val);
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
};

const buildStream = ({ equipment, fields, stepGroups, lineItems, activities, attachments }) => {
  const s = [{ type: 'top3', h: TOP3_H }];

  if (equipment.length > 0) {
    s.push({ type: 'sectionTitle', label: 'Equipment', h: SECTION_H });
    s.push({ type: 'thead', table: 'equip', h: THEAD_H });
    equipment.forEach(row => s.push({ type: 'row', table: 'equip', row, h: ROW_H + 10 }));
  }

  if (fields.bill_comment) {
    s.push({ type: 'sectionTitle', label: 'Bill Comments', h: SECTION_H });
    s.push({ type: 'comment', text: fields.bill_comment, h: commentHeight(fields.bill_comment) });
  }

  if (fields.description) {
    s.push({ type: 'sectionTitle', label: 'Description', h: SECTION_H });
    s.push({ type: 'comment', text: fields.description, h: commentHeight(fields.description) });
  }

  // One table; a shaded banner row starts each workflow's steps
  if (stepGroups.length > 0) {
    s.push({ type: 'sectionTitle', label: 'Workflow Steps', h: SECTION_H });
    s.push({ type: 'thead', table: 'wfSteps', h: THEAD_H });
    stepGroups.forEach(g => s.push(...buildStepRows(g.steps, 'wfSteps', g.name || 'Workflow Steps')));
  }

  if (lineItems.length > 0) {
    s.push({ type: 'sectionTitle', label: 'Line Items', h: SECTION_H });
    s.push({ type: 'thead', table: 'lineItems', h: THEAD_H });
    lineItems.forEach(row => s.push({ type: 'row', table: 'lineItems', row, h: ROW_H + 10 }));
    s.push({ type: 'total', h: TOTAL_H });
  }

  if (activities.length > 0) {
    s.push({ type: 'sectionTitle', label: 'Labor', h: SECTION_H });
    s.push({ type: 'thead', table: 'labor', h: THEAD_H });
    activities.forEach(activity => s.push({ type: 'row', table: 'labor', activity, h: ROW_H + 10 }));
  }

  if (attachments.length > 0) {
    s.push({ type: 'attachBanner', h: SECTION_H + 10 });
    const numbered = attachments.map((attachment, idx) => ({ num: idx + 1, attachment }));
    chunk(numbered, ATTACH_PER_ROW).forEach(items => s.push({ type: 'attachRow', items, h: ATTACH_ROW_H }));
  }

  return s;
};

const renderPageHeader = (fields, full) => {
  const cityStateZip = [fields.division_city, fields.division_state, fields.division_zip_code]
    .filter(Boolean)
    .join(' ');
  return `
    <div class="ais-page-header">
      <div class="ais-head">
        ${fields.logo ? `<img class="ais-logo" src="${fields.logo}" />` : '<div></div>'}
        <div class="ais-head-right">
          <div class="ais-meta">Date:&nbsp;${esc(fields.Date)}</div>
          <div class="ais-meta">SO #:&nbsp;${esc(fields.Wono)}</div>
        </div>
      </div>
      ${
        full
          ? `<div class="ais-division">${esc(fields.division_name)}</div>
             <div class="ais-division">${esc(fields.division_address)}</div>
             <div class="ais-division">${esc(cityStateZip)}</div>
             <div class="ais-web">www.ais-service.net</div>`
          : ''
      }
      <hr class="ais-rule" />
    </div>`;
};

const renderTop3 = fields => {
  const custCity = [fields.cust_city, fields.cust_state, fields.cust_zip_code].filter(Boolean).join(', ');
  const cols = [];
  if (fields.charge_customer) {
    cols.push(`<div class="col"><span class="ais-label">Bill To:</span><div>${esc(fields.charge_customer)}</div></div>`);
  }
  if (fields.Terms) {
    cols.push(`<div class="col"><span class="ais-label">Terms:</span><div>${esc(fields.Terms)}</div></div>`);
  }
  if (fields.Name || fields.cust_Address || custCity) {
    cols.push(
      `<div class="col"><span class="ais-label">Service Site:</span><div>${esc(fields.Name)}</div>${
        fields.cust_Address ? `<div>${esc(fields.cust_Address)}</div>` : ''
      }${custCity ? `<div>${esc(custCity)}</div>` : ''}</div>`,
    );
  }
  return cols.length > 0 ? `<div class="ais-top3">${cols.join('')}</div>` : '';
};

const renderLineItemsTable = rows => `
  <table class="ais-table">
    <thead>
      <tr>
        <th style="width:8%">Qty</th>
        <th style="width:18%">${esc(renameText('Part No.'))}</th>
        <th>Description</th>
        <th style="width:14%">Unit Price</th>
        <th style="width:14%">Extended</th>
      </tr>
    </thead>
    <tbody>${rows
      .map(
        ({ row }) => `<tr>
          <td>${esc(fmtQty(row?.quantity))}</td>
          <td>${esc(row?.part_number ?? '')}</td>
          <td>${esc(row?.description ?? row?.name ?? '')}</td>
          <td>${esc(fmtPrice(row?.net_price))}</td>
          <td>${esc(fmtPrice(row?.extended_price))}</td>
        </tr>`,
      )
      .join('')}</tbody>
  </table>`;

const renderLaborTable = rows => `
  <table class="ais-table">
    <thead>
      <tr>
        <th style="width:14%">Tech Code</th>
        <th style="width:24%">Technician Name</th>
        <th style="width:16%">Date</th>
        <th style="width:12%">Hours</th>
      </tr>
    </thead>
    <tbody>${rows
      .map(
        ({ activity }) => `<tr>
          <td>${esc(activity?.technician_code ?? '')}</td>
          <td>${esc(activity?.technician_name ?? '')}</td>
          <td>${esc(activity?.date ?? '')}</td>
          <td>${esc(activity?.hours ?? '')}</td>
        </tr>`,
      )
      .join('')}</tbody>
  </table>`;

const TABLE_RENDERERS = {
  equip: (rows, _fields, columns) => renderEquipTable(rows, columns),
  lineItems: rows => renderLineItemsTable(rows),
  labor: rows => renderLaborTable(rows),
  wfSteps: (rows, fields) => renderStepsTable(rows, fields),
};

const renderEquipTable = (rows, columns) => `
  <table class="ais-table">
    <thead><tr>${columns.map(col => `<th>${esc(EQUIP_LABELS[col] || col)}</th>`).join('')}</tr></thead>
    <tbody>${rows
      .map(it => `<tr>${columns.map(col => `<td>${esc(it.row?.[col] ?? '')}</td>`).join('')}</tr>`)
      .join('')}</tbody>
  </table>`;

const renderItems = (items, fields, equipmentColumns) => {
  const out = [];
  let i = 0;

  while (i < items.length) {
    const item = items[i];

    if (item.type === 'top3') {
      out.push(renderTop3(fields));
      i++;
    } else if (item.type === 'sectionTitle') {
      // Built-in section titles show the sponsor's page names ("Equipment", "Labor").
      out.push(`<div class="ais-section-title">${esc(renameText(item.label))}:</div>`);
      i++;
    } else if (item.type === 'comment') {
      out.push(`<div class="ais-comments">${esc(item.text)}</div>`);
      i++;
    } else if (item.type === 'total') {
      out.push(`<div class="ais-total">Total Material:&nbsp;${esc(fields.Materialtotal ?? '')}</div>`);
      i++;
    } else if (item.type === 'attachBanner') {
      out.push('<div class="ais-attach-banner">Attachments</div>');
      i++;
    } else if (item.type === 'attachRow') {
      // Chunks exist only for height budgeting — merge them back into one grid
      const flat = [];
      while (i < items.length && items[i].type === 'attachRow') flat.push(...items[i++].items);
      out.push(`<div class="ais-attach-flat">${`<div class="ais-attach-thumbs">${flat.map(renderThumb).join('')}</div>`}</div>`);
    } else if (item.type === 'thead' || item.type === 'row') {
      const { table, rows, next } = takeTableBlock(items, i);
      i = next;
      if (rows.length === 0) continue;
      out.push(TABLE_RENDERERS[table]?.(rows, fields, equipmentColumns) ?? '');
    } else {
      i++;
    }
  }

  return out.join('');
};

const STYLES = `
  .ais-head { display: flex; justify-content: space-between; align-items: flex-start; min-height: 40px; }
  .ais-head-right .ais-meta { margin-bottom: 4px; font-weight: 700; font-size: 13px; }
  .ais-division { text-align: center; font-size: 12px; margin: 4px 0 0; }
  .ais-web  { text-align: center; font-weight: 700; margin: 4px 0 2px; font-size: 13px; }
  .ais-rule { border: 0; border-top: 3px solid #bbb; margin: 6px 0 0; }

  .ais-top3 { display: flex; gap: 14px; margin: 8px 0 8px; padding: 0 16px; }
  .ais-top3 .col { flex: 1; line-height: 1.6; }

  .ais-section-title { font-weight: 700; text-decoration: underline; margin: 8px 0 4px; font-size: 13px; }
  .ais-comments { white-space: pre-wrap; line-height: 1.4; font-size: 12px; margin-bottom: 6px; }

  .ais-attach-flat { border: 1px solid #000; border-top: none; padding: 8px; margin: 0 0 8px; }
  .ais-total { text-align: right; font-weight: 700; margin: 4px 0 8px; font-size: 13px; }
  .ais-note { text-align: center; font-weight: 700; margin-top: 8px; font-size: 11px; }
`;

/** @param {object} data  output of loadMappedFormData() for level 1 or 3 */
export const buildCheckoutFormHtml = data => {
  const {
    fields = {},
    equipment = [],
    equipmentColumns = [],
    stepGroups = [],
    lineItems = [],
    activities = [],
    attachments = [],
  } = data;

  const maxFor = pageIndex => PAGE_H - (pageIndex === 0 ? HEADER_FULL_H : HEADER_H) - BODY_PAD - FOOTER_H;
  const pages = paginate(buildStream({ equipment, fields, stepGroups, lineItems, activities, attachments }), maxFor);

  const sheets = pages
    .map(
      (pageItems, pi) => `
      <div class="ais-sheet">
        ${renderPageHeader(fields, pi === 0)}
        <div class="ais-sheet-body">${renderItems(pageItems, fields, equipmentColumns)}</div>
        ${
          pi === pages.length - 1
            ? `<div class="ais-page-footer">
                 ${renderFooterSignature(fields)}
                 <div class="ais-note">
                   Please Note: This is not an invoice and is a service order summary only.
                   A final invoice will be issued once work is completed.
                 </div>
               </div>`
            : ''
        }
      </div>`,
    )
    .join('');

  return wrapDocument(sheets, STYLES);
};
