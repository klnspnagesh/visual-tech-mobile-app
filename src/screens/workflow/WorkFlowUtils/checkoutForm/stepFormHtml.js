// Workflow Step form layout — ismapping 2. A checklist: title block repeated
// on every page, customer/equipment info grid, numbered steps table, then the
// steps' attachments grouped per step ("1. Step name (3 images)"). A group that
// spills onto the next page restarts with a "(continued)" caption.

import {
  PAGE_H,
  BODY_PAD,
  THEAD_H,
  chunk,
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

// Fixed title block, as on the web form
const FORM_TITLE = 'HVAC SYSTEM';
const FORM_SUBTITLE = 'Preventative Maintenance Checklist';

const HEADER_H = 150;
const FOOTER_H = 90;
const INFO_H = 200;
const BANNER_H = 40;
const ATTACH_PER_ROW = 3;
const ATTACH_ROW_H = 186;
const CAPTION_H = 30;

const buildStream = ({ steps, attachmentGroups }) => {
  const s = [{ type: 'info', h: INFO_H }];

  if (steps.length > 0) {
    s.push({ type: 'thead', table: 'steps', h: THEAD_H });
    s.push(...buildStepRows(steps, 'steps'));
  }

  const groups = attachmentGroups.filter(g => g.items.length > 0);
  if (groups.length > 0) {
    s.push({ type: 'attachBanner', h: BANNER_H });
    groups.forEach((group, gi) => {
      const numbered = group.items.map((attachment, idx) => ({ num: idx + 1, attachment }));
      const rows = chunk(numbered, ATTACH_PER_ROW);
      rows.forEach((items, ri) => {
        const last = ri === rows.length - 1;
        s.push({
          type: 'attachRow',
          groupKey: gi,
          groupLabel: `${gi + 1}. ${group.name}`,
          count: group.items.length,
          items,
          first: ri === 0,
          last,
          h: ATTACH_ROW_H + (last ? CAPTION_H : 0),
        });
      });
    });
  }

  return s;
};

const continuationFor = (item, ctx) => {
  if (item.type === 'row' && ctx.thead) return [{ ...ctx.thead, continued: true }];
  if (item.type === 'attachRow' && !item.first) {
    return [{ type: 'attachCaption', groupKey: item.groupKey, label: `${item.groupLabel} (continued)`, h: CAPTION_H }];
  }
  return [];
};

const renderPageHeader = (fields, title, subtitle) => {
  const cityStateZip = [fields.division_city, fields.division_state, fields.division_zip_code]
    .filter(Boolean)
    .join(' ');
  return `
    <div class="ais-page-header">
      <div class="sf-head">
        ${fields.logo ? `<img class="ais-logo" src="${fields.logo}" />` : '<div></div>'}
        <div class="sf-head-right">
          <div>${esc(fields.division_address)}</div>
          <div>${esc(cityStateZip)}</div>
        </div>
      </div>
      <div class="sf-title">${esc(title)}</div>
      <div class="sf-subtitle">${esc(subtitle)}</div>
    </div>`;
};

const renderInfoTable = fields => {
  const custCity = [fields.cust_city, fields.cust_state, fields.cust_zip_code].filter(Boolean).join(' ');
  const address = [fields.cust_Address, custCity].filter(Boolean).map(esc).join('<br/>');
  // Built-in labels show the sponsor's page names ("Customer Name:").
  const pair = (l1, v1, l2, v2) =>
    `<tr><th>${esc(renameText(l1))}</th><td>${v1}</td><th>${esc(renameText(l2))}</th><td>${v2}</td></tr>`;
  return `
    <table class="sf-info">
      ${pair('Customer Name:', esc(fields.Name), 'Interface Number:', esc(fields.equip_interface_number))}
      ${pair('Customer Address:', address, 'Serial:', esc(fields.equip_serial))}
      ${pair('Service Technician:', esc(fields.technician_name), 'Manufacturer:', esc(fields.equip_manufacturer))}
      ${pair('Division:', esc(fields.division_name), 'Model:', esc(fields.equip_model))}
      ${pair('Install Date:', esc(fields.equip_install_date), 'Warranty Date:', esc(fields.equip_warranty_date))}
    </table>`;
};

// One bordered box per page; each group segment inside it gets its own
// thumbnails + caption ("(N images)" only where the group ends).
const renderAttachBox = attachItems => {
  const segments = [];
  attachItems.forEach(it => {
    let seg = segments[segments.length - 1];
    if (!seg || seg.groupKey !== it.groupKey) {
      seg = { groupKey: it.groupKey, continued: null, thumbs: [], endCaption: null };
      segments.push(seg);
    }
    if (it.type === 'attachCaption') seg.continued = it.label;
    else {
      seg.thumbs.push(...it.items);
      if (it.last) seg.endCaption = `${it.groupLabel} (${it.count} ${it.count === 1 ? 'image' : 'images'})`;
    }
  });

  return `
    <div class="sf-attach-box">${segments
      .map(
        seg => `
        <div class="sf-attach-group">
          ${seg.continued ? `<div class="sf-attach-caption">${esc(seg.continued)}</div>` : ''}
          <div class="ais-attach-thumbs">${seg.thumbs.map(renderThumb).join('')}</div>
          ${seg.endCaption ? `<div class="sf-attach-caption">${esc(seg.endCaption)}</div>` : ''}
        </div>`,
      )
      .join('')}
    </div>`;
};

const renderItems = (items, fields) => {
  const out = [];
  let i = 0;

  while (i < items.length) {
    const item = items[i];

    if (item.type === 'info') {
      out.push(renderInfoTable(fields));
      i++;
    } else if (item.type === 'attachBanner') {
      out.push('<div class="ais-attach-banner sf-banner">Attachments</div>');
      i++;
    } else if (item.type === 'attachRow' || item.type === 'attachCaption') {
      const attachItems = [];
      while (i < items.length && (items[i].type === 'attachRow' || items[i].type === 'attachCaption')) {
        attachItems.push(items[i++]);
      }
      out.push(renderAttachBox(attachItems));
    } else if (item.type === 'thead' || item.type === 'row') {
      const { rows, next } = takeTableBlock(items, i);
      i = next;
      if (rows.length > 0) out.push(renderStepsTable(rows, fields, 'sf-steps'));
    } else {
      i++;
    }
  }

  return out.join('');
};

const STYLES = `
  .sf-head { display: flex; justify-content: space-between; align-items: flex-start; min-height: 40px; }
  .sf-head-right { text-align: right; line-height: 1.7; font-size: 12px; }
  .sf-title { text-align: center; font-weight: 700; font-size: 17px; margin-top: 6px; }
  .sf-subtitle { text-align: center; font-weight: 700; font-size: 13px; margin-top: 6px; }

  .sf-info { width: 100%; border-collapse: collapse; border: 2px solid #000; margin: 14px 0 12px; }
  .sf-info th, .sf-info td { border: 1px solid #000; padding: 6px 8px; font-size: 12px; text-align: left; vertical-align: middle; }
  .sf-info th { font-weight: 700; width: 19%; background: #fff; white-space: nowrap; }
  .sf-info td { width: 31%; line-height: 1.5; }

  .sf-steps { border: 3px solid #000; }
  .sf-steps th, .sf-steps td { font-size: 12px; padding: 5px 8px; }

  .sf-banner { padding: 9px 10px; font-size: 13px; }
  .sf-attach-box { border: 1px solid #ccc; border-top: none; margin: 0 0 8px; }
  .sf-attach-group { padding: 10px; border-bottom: 1px solid #ccc; }
  .sf-attach-group:last-child { border-bottom: none; }
  .sf-attach-caption { font-weight: 700; font-size: 12px; margin: 8px 0 4px; }
`;

/** @param {object} data  output of loadMappedFormData() for level 2 */
export const buildStepFormHtml = data => {
  const { fields = {}, steps = [], attachmentGroups = [] } = data;

  const maxFor = () => PAGE_H - HEADER_H - BODY_PAD - FOOTER_H;
  const pages = paginate(buildStream({ steps, attachmentGroups }), maxFor, continuationFor);

  const sheets = pages
    .map(
      (pageItems, pi) => `
      <div class="ais-sheet">
        ${renderPageHeader(fields, FORM_TITLE, FORM_SUBTITLE)}
        <div class="ais-sheet-body">${renderItems(pageItems, fields)}</div>
        ${pi === pages.length - 1 ? `<div class="ais-page-footer">${renderFooterSignature(fields)}</div>` : ''}
      </div>`,
    )
    .join('');

  return wrapDocument(sheets, STYLES);
};
