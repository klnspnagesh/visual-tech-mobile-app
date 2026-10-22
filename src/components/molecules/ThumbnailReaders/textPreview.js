// Pure parts of the text thumbnail reader: which attachments it reads, how
// much of each to read, and the lines a thumbnail shows for each format. No
// native modules, so they can be unit tested.
//
// Every format here is text on disk; each gets a preview that reads well at
// thumbnail size - markup stripped, an email's sender and subject, a contact
// card's name - rather than its raw first bytes.

const fileNameOf = item => item?.filename || item?.file_name || item?.attachment_name || '';

const extensionOf = name => {
  const match = /\.([a-z0-9]+)$/i.exec(String(name || '').split('?')[0]);
  return match ? match[1].toLowerCase() : '';
};

// format -> { color, badge, bytes, extensions, mimes }. `color` names the
// Colors token for the badge (RTF is a Word format: Word blue). `bytes` is how much of the
// file to read: formats with long headers (email, HTML, RTF) need more before
// anything worth showing appears.
export const TEXT_FORMATS = {
  txt: { color: 'fileBadgeTxt', badge: 'TXT', bytes: 2048, extensions: ['txt', 'text'], mimes: ['text/plain'] },
  log: { color: 'fileBadgeLog', badge: 'LOG', bytes: 2048, extensions: ['log', 'out'], mimes: [] },
  csv: { color: 'fileBadgeCsv', badge: 'CSV', bytes: 2048, extensions: ['csv'], mimes: ['text/csv', 'application/csv'] },
  tsv: { color: 'fileBadgeTsv', badge: 'TSV', bytes: 2048, extensions: ['tsv', 'tab'], mimes: ['text/tab-separated-values'] },
  html: { color: 'fileBadgeHtml', badge: 'HTML', bytes: 8192, extensions: ['html', 'htm', 'xhtml'], mimes: ['text/html', 'application/xhtml+xml'] },
  xml: { color: 'fileBadgeXml', badge: 'XML', bytes: 4096, extensions: ['xml', 'kml', 'gpx'], mimes: ['text/xml', 'application/xml'] },
  eml: { color: 'fileBadgeEml', badge: 'EML', bytes: 8192, extensions: ['eml', 'mht', 'mhtml'], mimes: ['message/rfc822'] },
  json: { color: 'fileBadgeJson', badge: 'JSON', bytes: 2048, extensions: ['json', 'geojson'], mimes: ['application/json', 'text/json'] },
  yaml: { color: 'fileBadgeYaml', badge: 'YAML', bytes: 2048, extensions: ['yaml', 'yml'], mimes: ['application/x-yaml', 'text/yaml', 'application/yaml'] },
  ini: { color: 'fileBadgeCfg', badge: 'CFG', bytes: 2048, extensions: ['ini', 'cfg', 'conf', 'config', 'properties'], mimes: [] },
  md: { color: 'fileBadgeMd', badge: 'MD', bytes: 2048, extensions: ['md', 'markdown'], mimes: ['text/markdown', 'text/x-markdown'] },
  vcf: { color: 'fileBadgeVcf', badge: 'VCF', bytes: 4096, extensions: ['vcf', 'vcard'], mimes: ['text/vcard', 'text/x-vcard', 'text/directory'] },
  ics: { color: 'fileBadgeIcs', badge: 'ICS', bytes: 4096, extensions: ['ics', 'ical', 'ifb'], mimes: ['text/calendar'] },
  rtf: { color: 'fileBadgeWord', badge: 'RTF', bytes: 8192, extensions: ['rtf'], mimes: ['application/rtf', 'text/rtf'] },
};

// The format of an attachment, or null when it is not one of these. The file
// name wins over the MIME type, which is often application/octet-stream.
export const detectTextFormat = (item, fileType) => {
  const ext = extensionOf(fileNameOf(item));
  const byExt = Object.keys(TEXT_FORMATS).find(f => TEXT_FORMATS[f].extensions.includes(ext));
  if (byExt) return byExt;
  const mime = String(item?.file_type || fileType || '').toLowerCase().split(';')[0].trim();
  return Object.keys(TEXT_FORMATS).find(f => TEXT_FORMATS[f].mimes.includes(mime)) || null;
};

export const canReadText = (item, fileType) => detectTextFormat(item, fileType) != null;

// Formats with no text preview that still get a badge on their file icon, so a
// Word document is told apart from a spreadsheet at a glance.
export const ICON_BADGES = {
  doc: { color: 'fileBadgeWord', badge: 'DOC', extensions: ['doc', 'docx', 'dot', 'dotx', 'odt'] },
  xls: { color: 'fileBadgeCsv', badge: 'XLS', extensions: ['xls', 'xlsx', 'xlsm', 'ods'] },
  ppt: { color: 'fileBadgePowerPoint', badge: 'PPT', extensions: ['ppt', 'pptx', 'odp'] },
};

const ICON_BADGE_MIMES = {
  doc: ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  xls: ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ppt: ['application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
};

// The badge for a file icon ({ color, badge }), or null.
export const iconBadgeFor = (item, fileType) => {
  const ext = extensionOf(fileNameOf(item));
  const mime = String(item?.file_type || fileType || '').toLowerCase().split(';')[0].trim();
  const key = Object.keys(ICON_BADGES).find(
    k => ICON_BADGES[k].extensions.includes(ext) || ICON_BADGE_MIMES[k].includes(mime),
  );
  return key ? { color: ICON_BADGES[key].color, badge: ICON_BADGES[key].badge } : null;
};

const trailingPartialLength = bytes => {
  for (let i = 1; i <= Math.min(3, bytes.length); i++) {
    const code = bytes.charCodeAt(bytes.length - i);
    if (code >= 0xc0) {
      const needed = code >= 0xf0 ? 4 : code >= 0xe0 ? 3 : 2;
      return needed > i ? i : 0;
    }
    if (code < 0x80) return 0;
  }
  return 0;
};

const UTF8_LEAD_OFFSET = [0, 0, 0xc0, 0xe0, 0xf0];

const utf8SequenceLength = lead => {
  if (lead < 0x80) return 1;
  if (lead < 0xc2) return 0;
  if (lead < 0xe0) return 2;
  if (lead < 0xf0) return 3;
  if (lead < 0xf5) return 4;
  return 0;
};

export const decodeText = bytes => {
  const raw = String(bytes || '');
  const end = raw.length - trailingPartialLength(raw);
  let text = '';
  for (let i = 0; i < end; ) {
    const lead = raw.charCodeAt(i);
    const length = utf8SequenceLength(lead);
    if (!length || i + length > end) return raw;
    let codePoint = lead - UTF8_LEAD_OFFSET[length];
    for (let k = 1; k < length; k++) {
      const next = raw.charCodeAt(i + k);
      if (next < 0x80 || next > 0xbf) return raw;
      codePoint = codePoint * 64 + (next - 0x80);
    }
    text += String.fromCodePoint(codePoint);
    i += length;
  }
  return text;
};

// ---- cleaning -------------------------------------------------------------

const normalise = raw =>
  String(raw || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/\uFFFD+$/, ''); // a multi-byte character cut by the byte limit

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decodeEntities = s =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);

// Markup to its readable text: scripts, styles and comments dropped, block
// tags become line breaks, the rest of the tags removed.
const stripMarkup = s =>
  decodeEntities(
    s
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(script|style|head)\b[\s\S]*?<\/\1>/gi, '')
      .replace(/<\?[\s\S]*?\?>/g, '')
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/<(br|p|div|li|tr|h[1-6]|table|section|article)\b[^>]*>/gi, '\n')
      .replace(/<[^>]*>/g, ' '),
  )
    .split('\n')
    .map(l => l.replace(/\s+/g, ' ').trim())
    .join('\n');

const csvRow = (line, sep) =>
  line
    .split(sep)
    .map(c => c.trim().replace(/^"(.*)"$/, '$1'))
    .join(' | ');

const decodeQuotedPrintable = s =>
  s.replace(/[=]\n/g, '').replace(/[=]([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

// RFC 2047 encoded words in headers (=?utf-8?Q?...?=); B (base64) words are
// left as they are.
const decodeHeaderWords = v =>
  String(v || '').replace(/[=]\?[^?]+\?[Qq]\?([^?]*)\?=/g, (_, w) =>
    w.replace(/_/g, ' ').replace(/[=]([0-9A-F]{2})/gi, (__, h) => String.fromCharCode(parseInt(h, 16))),
  );

// RFC 822: unfolded headers, then the body. Shows sender, subject and date,
// then the first lines of the body (the first text part of a multipart
// message; HTML stripped; quoted-printable decoded).
const emailLines = text => {
  const [head, ...rest] = text.split(/\n\n/);
  const headers = {};
  head
    .replace(/\n[ \t]+/g, ' ')
    .split('\n')
    .forEach(l => {
      const m = /^([A-Za-z-]+):\s*(.*)$/.exec(l);
      if (m) headers[m[1].toLowerCase()] = m[2];
    });
  let body = rest.join('\n\n');
  const part = /content-type:\s*text\/(plain|html)[\s\S]*?\n\n([\s\S]*?)(\n--|$)/i.exec(body);
  if (part) body = part[1].toLowerCase() === 'html' ? stripMarkup(part[2]) : part[2];
  else if (/<html/i.test(body)) body = stripMarkup(body);
  body = decodeQuotedPrintable(body);
  return [
    headers.from ? `From: ${decodeHeaderWords(headers.from)}` : null,
    headers.subject ? `Subject: ${decodeHeaderWords(headers.subject)}` : null,
    headers.date ? `Date: ${headers.date}` : null,
    '',
    ...body.split('\n'),
  ].filter(l => l !== null);
};

// vCard / iCalendar: KEY;params:value lines; the fields a person reads.
const propertyLines = (text, wanted) => {
  const props = {};
  text
    .replace(/\n[ \t]/g, '')
    .split('\n')
    .forEach(l => {
      const m = /^([A-Z-]+)(?:;[^:]*)?:(.*)$/i.exec(l);
      const key = m && m[1].toUpperCase();
      if (m && !props[key]) props[key] = m[2].replace(/\\n/g, ' ').replace(/\\([,;])/g, '$1');
    });
  return wanted.map(([key, label]) => (props[key] ? `${label}${props[key]}` : null)).filter(Boolean);
};

// 20261021T090000(Z) -> 2026-10-21 09:00; anything else unchanged.
const icsDate = v =>
  String(v).replace(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{2}(Z?))?$/, (_, y, mo, d, h, mi, z) =>
    h ? `${y}-${mo}-${d} ${h}:${mi}${z ? ' UTC' : ''}` : `${y}-${mo}-${d}`,
  );

const rtfText = s =>
  s
    .replace(/\{\\\*[^{}]*\}/g, '')
    .replace(/\{\\(fonttbl|colortbl|stylesheet|info)[\s\S]*?\}\}?/g, '')
    .replace(/\\par[d]?\b ?/g, '\n')
    .replace(/\\'([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\[a-z]+-?\d* ?/gi, '')
    .replace(/[{}]/g, '');

// ---- preview lines ---------------------------------------------------------

const toLines = (format, text) => {
  switch (format) {
    case 'csv':
      return text.split('\n').map(l => csvRow(l, l.includes(';') && !l.includes(',') ? ';' : ','));
    case 'tsv':
      return text.split('\n').map(l => csvRow(l, /\s{2,}/));
    case 'html':
    case 'xml':
      return stripMarkup(text).split('\n');
    case 'eml':
      return emailLines(text);
    case 'vcf':
      return propertyLines(text, [
        ['FN', ''],
        ['ORG', ''],
        ['TITLE', ''],
        ['TEL', 'Tel: '],
        ['EMAIL', 'Email: '],
        ['ADR', 'Address: '],
        ['NOTE', ''],
      ]).map(l => l.replace(/;+/g, ' ').trim());
    case 'ics':
      return propertyLines(text, [
        ['SUMMARY', ''],
        ['DTSTART', 'Starts: '],
        ['DTEND', 'Ends: '],
        ['LOCATION', 'At: '],
        ['ORGANIZER', 'From: '],
        ['DESCRIPTION', ''],
      ])
        .map(l => l.replace(/^(Starts|Ends): (\S+)$/, (_, k, v) => `${k}: ${icsDate(v)}`))
        .map(l => l.replace(/mailto:/i, ''));
    case 'rtf':
      return rtfText(text).split('\n');
    case 'md':
      return text
        .split('\n')
        .map(l => l.replace(/^#{1,6}\s*/, '').replace(/^\s*[-*+]\s+/, '- ').replace(/[*_`]{1,3}/g, ''));
    default:
      return text.split('\n');
  }
};

// The lines a thumbnail shows for `format` (default plain text): leading
// blank lines dropped, runs of blank lines collapsed, each line capped. Null
// when there is nothing to show.
export const toPreviewLines = (raw, maxLines = 14, format = 'txt') => {
  const lines = toLines(format, normalise(raw)).map(l => String(l).replace(/\s+$/, ''));
  while (lines.length && !lines[0].trim()) lines.shift();
  const compact = lines.filter((l, i) => l.trim() || (lines[i - 1] || '').trim());
  const shown = compact.slice(0, maxLines).map(l => l.slice(0, 80));
  return shown.some(l => l.trim()) ? shown : null;
};
