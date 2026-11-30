// Shared pieces for the mapped form PDFs (GetMapping → ismapping 1/2/3):
// escaping, step cell rendering, the steps table, pagination and base CSS.
// Pages are fixed-size letter sheets so pagination is ours, not the print
// engine's (Android WebView and iOS WKWebView paginate differently).

import { ContentTypes } from '../../../../utils/constants';
import { renameText } from '../../../../Hooks/usePageNames';

// Letter page at the CSS reference 96px/in — 8.5in × 11in.
export const PAGE_W = 816;
export const PAGE_H = 1056;
export const BODY_PAD = 24;

export const ROW_H = 24;
export const THEAD_H = 26;
export const SIG_ROW_H = 74;

export const chunk = (arr, size) => {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
};

export const commentHeight = text => Math.ceil((text || '').length / 110) * 16 + 10;

// Rough wrap estimate for a row whose longest cell holds `text`
const wrappedRowHeight = (text, charsPerLine) =>
  Math.max(ROW_H, Math.ceil((text || '').length / charsPerLine) * 16 + 10);

export const esc = value =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// ── Step cells ───────────────────────────────────────────────────────────────

const checkbox = checked => `<span class="ais-chk">${checked ? 'X' : ''}</span>`;

const renderStepCompleted = step => {
  const selected = step?.choice_result != null ? String(step.choice_result) : null;
  const choices = step?.step_choice || [];

  switch (step?.type) {
    case ContentTypes.COMPLETEFORM:
      return '';
    case ContentTypes.YESNO:
      return `<span class="ais-choice-group">${choices
        .map(
          c =>
            `<span class="ais-yesno">${checkbox(String(c?.choice_id) === selected)}<span class="ais-yesno-label">${esc(c?.response)}</span></span>`,
        )
        .join('')}</span>`;
    case ContentTypes.MULTIPLECHOICE:
      return esc(choices.find(c => String(c?.choice_id) === selected)?.response ?? '');
    case ContentTypes.NUMERIC:
      return esc([step?.content_note, step?.content_note ? step?.numeric_unit : ''].filter(Boolean).join(' '));
    case ContentTypes.DATE:
      return esc(step?.content_note ?? '');
    case ContentTypes.CONTENT_TYPE:
      return (step?.attachment_list || []).length > 0
        ? `<span class="ais-attach-hint">${checkbox(true)}<span class="ais-attach-hint-text">See attachments below</span></span>`
        : checkbox(false);
    default:
      return checkbox(String(step?.step_complete) === '1');
  }
};

const renderStepComments = step =>
  (step?.notes?.workorder_workflow_step_notes || [])
    .map(n => n?.note)
    .filter(Boolean)
    .join('\n');

/** Stream rows for a steps table; `steps` entries are { step, depth, num }. */
export const buildStepRows = (steps, table, groupLabel) => {
  const rows = [];
  if (groupLabel) rows.push({ type: 'row', table, isGroupHeader: true, groupLabel, h: ROW_H });
  steps.forEach(entry => {
    const comment = renderStepComments(entry.step);
    const label = `${entry.num}. ${entry.step?.name ?? ''}`;
    const h =
      entry.step?.type === ContentTypes.SIGNATURE
        ? SIG_ROW_H + (comment ? commentHeight(comment) : 0)
        : Math.max(wrappedRowHeight(label, 48), wrappedRowHeight(comment, 34));
    rows.push({ type: 'row', table, ...entry, h });
  });
  return rows;
};

const renderStepRow = (it, fields) => {
  if (it.isGroupHeader) {
    return `<tr><td colspan="3" class="ais-steps-group-row">${esc(it.groupLabel)}</td></tr>`;
  }
  const { step, depth, num } = it;
  const taskStyle = depth > 0 ? ` style="padding-left:${12 * depth + 6}px"` : '';
  const taskCell = `<td class="ais-steps-task"${taskStyle}>${esc(`${num}. ${step?.name ?? ''}`)}</td>`;
  const comment = renderStepComments(step);

  if (step?.type === ContentTypes.SIGNATURE) {
    const sigSrc = fields?.stepSignatures?.[step?.workorder_step_id];
    return `
      <tr>
        ${taskCell}
        <td class="ais-steps-sig-cell" colspan="2">${sigSrc ? `<img class="ais-steps-sig-lg" src="${sigSrc}" />` : ''}</td>
      </tr>
      ${comment ? `<tr><td class="ais-steps-comment-cell" colspan="3">${esc(comment)}</td></tr>` : ''}`;
  }

  return `
    <tr>
      ${taskCell}
      <td class="ais-steps-completed">${renderStepCompleted(step)}</td>
      <td class="ais-steps-comments">${esc(comment)}</td>
    </tr>`;
};

export const renderStepsTable = (rows, fields, extraClass = '') => `
  <div class="ais-table-wrap">
    <table class="ais-table ais-steps-table ${extraClass}">
      <thead>
        <tr>
          <th class="ais-steps-th-task">Task (Workflow Step)</th>
          <th style="width:20%">Completed</th>
          <th style="width:30%">Comments</th>
        </tr>
      </thead>
      <tbody>${rows.map(it => renderStepRow(it, fields)).join('')}</tbody>
    </table>
  </div>`;

export const renderThumb = ({ num, attachment }) => `
  <div class="ais-attach-thumb">
    <span class="ais-attach-num">${num}</span>
    ${
      attachment?.dataUrl
        ? `<img src="${attachment.dataUrl}" />`
        : `<div class="ais-attach-file">${esc(attachment?.label || 'FILE')}</div>`
    }
  </div>`;

export const renderFooterSignature = fields => {
  const signature = fields?.customer_signature_url;
  return `
    <div class="ais-foot">
      <div><span class="ais-label">${esc(renameText('Customer Name:'))} ${esc(fields?.Name ?? '')}</span></div>
      <div>
        <span class="ais-label">Signature:</span>
        <div class="ais-sign-box">${signature ? `<img class="ais-sign-img" src="${signature}" />` : ''}</div>
      </div>
    </div>`;
};

// ── Pagination ───────────────────────────────────────────────────────────────

const defaultContinuation = (item, ctx) =>
  item.type === 'row' && ctx.thead ? [{ ...ctx.thead, continued: true }] : [];

/**
 * Split a stream of { type, h } items into pages.
 * @param {(pageIndex:number) => number} maxFor  usable body height per page
 * @param {(item, ctx) => object[]} [continuationFor]  items to repeat at the
 *        top of a new page before `item` (default: the table's thead)
 */
export const paginate = (stream, maxFor, continuationFor = defaultContinuation) => {
  const pages = [];
  let page = [];
  let used = 0;
  const ctx = { thead: null };

  const flush = () => {
    pages.push(page);
    page = [];
    used = 0;
  };

  for (const item of stream) {
    if (item.type === 'thead') ctx.thead = item;
    else if (item.type !== 'row') ctx.thead = null;

    if (used + item.h > maxFor(pages.length) && page.length > 0) {
      flush();
      continuationFor(item, ctx).forEach(c => {
        page.push(c);
        used += c.h;
      });
    }

    page.push(item);
    used += item.h;
  }

  if (page.length > 0) flush();

  // Move an orphaned trailing title/thead/banner to the top of the next page,
  // dropping the auto-added "continued" duplicate there.
  const isLeading = it => ['thead', 'sectionTitle', 'attachBanner'].includes(it.type);
  for (let i = 0; i < pages.length - 1; i++) {
    const pg = pages[i];
    let j = pg.length - 1;
    while (j >= 0 && isLeading(pg[j])) j--;
    if (j + 1 < pg.length && j >= 0) {
      const trailing = pg.splice(j + 1);
      const next = pages[i + 1];
      trailing.forEach(t => {
        if (t.type === 'thead') {
          const dup = next.findIndex(n => n.type === 'thead' && n.table === t.table && n.continued);
          if (dup !== -1) next.splice(dup, 1);
        }
      });
      next.unshift(...trailing);
    }
  }

  return pages.filter(pg => pg.length > 0);
};

/** Groups consecutive thead/row items of the same table into one block. */
export const takeTableBlock = (items, start) => {
  const tbl = items[start].table;
  const block = [];
  let i = start;
  while (i < items.length && (items[i].type === 'thead' || items[i].type === 'row') && items[i].table === tbl) {
    block.push(items[i]);
    i++;
  }
  return { table: tbl, rows: block.filter(x => x.type === 'row'), next: i };
};

// ── Document ─────────────────────────────────────────────────────────────────

const BASE_STYLES = `
  @page { size: ${PAGE_W}px ${PAGE_H}px; margin: 0; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #fff; }

  .ais-sheet {
    width: ${PAGE_W}px;
    height: ${PAGE_H}px;
    overflow: hidden;
    background: #fff;
    box-sizing: border-box;
    color: #000;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 12px;
    display: flex;
    flex-direction: column;
    page-break-after: always;
    break-after: page;
  }
  .ais-sheet:last-child { page-break-after: auto; break-after: auto; }

  .ais-page-header { padding: 14px 34px 0; }
  .ais-sheet-body  { flex: 1; padding: 8px 34px 0; }
  .ais-page-footer { margin-top: auto; padding: 10px 34px 14px; border-top: 1px solid #ccc; }
  .ais-logo  { height: 58px; }
  .ais-label { font-weight: 700; }

  .ais-table { width: 100%; border-collapse: collapse; margin: 2px 0 8px; }
  .ais-table th,
  .ais-table td { border: 1px solid #000; padding: 4px 6px; font-size: 11px; }
  .ais-table th  { background: #dde3ea; text-align: center; font-weight: 700; }
  .ais-table td  { height: 16px; }

  .ais-table-wrap { margin: 2px 0 8px; }
  .ais-table-wrap .ais-table { margin: 0; }
  .ais-steps-table { table-layout: fixed; border: 1px solid #000; }
  .ais-steps-table th { background: #5c8c5c; color: #fff; border: 1px solid #000; }
  .ais-steps-th-task  { text-align: left; }
  .ais-steps-task     { text-align: left; word-break: break-word; }
  .ais-steps-group-row { background: #dde3ea; font-weight: 700; text-align: left; }
  .ais-steps-completed { text-align: center; word-break: break-word; }
  .ais-steps-comments  { text-align: left; word-break: break-word; white-space: pre-wrap; }
  .ais-chk { display: inline-block; width: 13px; height: 13px; line-height: 13px; border: 1px solid #000; text-align: center; font-size: 10px; font-weight: 700; margin-right: 3px; vertical-align: middle; }
  .ais-yesno { display: inline-flex; align-items: center; line-height: 1; }
  .ais-yesno-label { position: relative; top: 1px; }
  .ais-choice-group { display: flex; width: 100%; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; }
  .ais-attach-hint { display: inline-flex; flex-direction: column; align-items: center; gap: 2px; }
  .ais-attach-hint .ais-chk { margin-right: 0; }
  .ais-attach-hint-text { font-style: italic; color: #2f6fb0; }
  .ais-steps-sig-cell { text-align: center; }
  .ais-steps-sig-lg { max-height: 60px; max-width: 260px; object-fit: contain; }
  .ais-steps-comment-cell { text-align: left; padding-left: 16px; white-space: pre-wrap; }

  .ais-attach-banner { background: #5c8c5c; color: #fff; font-weight: 700; padding: 6px 8px; margin: 10px 0 0; }
  .ais-attach-thumbs { display: flex; flex-wrap: wrap; gap: 8px; }
  .ais-attach-thumb { position: relative; box-sizing: border-box; width: calc((100% - 16px) / 3); height: 170px; border: 1px solid #ccc; background: #eee; overflow: hidden; }
  .ais-attach-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .ais-attach-file { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; color: #555; }
  .ais-attach-num { position: absolute; top: 2px; left: 2px; background: #2f6fb0; color: #fff; font-size: 9px; font-weight: 700; border-radius: 50%; width: 15px; height: 15px; display: flex; align-items: center; justify-content: center; }

  .ais-foot     { display: flex; justify-content: space-between; align-items: flex-end; }
  .ais-sign-box { width: 280px; height: 50px; border: 1px solid #000; display: flex; align-items: center; justify-content: center; }
  .ais-sign-img { max-width: 100%; max-height: 100%; object-fit: contain; }
`;

export const wrapDocument = (sheets, extraStyles = '') => `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=${PAGE_W}" />
    <style>${BASE_STYLES}${extraStyles}</style>
  </head>
  <body>${sheets}</body>
</html>`;
