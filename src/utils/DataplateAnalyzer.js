export const DATAPLATE_TYPE = {
  VEHICLE: 'VEHICLE',
  FOOD_SERVICE: 'FOOD_SERVICE',
  REFRIGERATION: 'REFRIGERATION',
  ELECTRICAL: 'ELECTRICAL',
  UNKNOWN: 'UNKNOWN',
};

const TYPE_SIGNALS = {
  [DATAPLATE_TYPE.VEHICLE]: [
    'GVW', 'GVWR', 'GAWR', 'AXLE', 'TIRE SIZE', 'FRONT AXLE', 'REAR AXLE',
    'PAYLOAD', 'CHASSIS', 'GROSS VEHICLE', 'LOAD RATING', 'TIRES INFL',
    'CURB WEIGHT', 'GROSS WEIGHT',
  ],
  [DATAPLATE_TYPE.FOOD_SERVICE]: [
    'BTU/HR', 'INPUT BTU', 'BTU', 'NATURAL GAS', 'NAT GAS', 'NAT.',
    'PROPANE', 'NSF', 'GAS TYPE', 'GAS PRESSURE', 'MANIFOLD PRESSURE',
    'ORIFICE', 'PILOT',
  ],
  [DATAPLATE_TYPE.REFRIGERATION]: [
    'REFRIGERANT', 'COMPRESSOR', 'HIGH SIDE', 'LOW SIDE', 'PSIG',
    'CHARGE OZ', 'ICEMAKER', 'ICE MAKER', 'DESIGN PRESSURES',
    'REFRIGERATING', 'CHARGE', 'BARS/MPA',
  ],
};

// Labels sorted longest-first per field so "MODEL NO" matches before "MODEL".
// Matching is fuzzy on internal punctuation/spacing (see buildLabelRegex), so
// "SER. NO", "SER NO", "SERNO" all match a single 'SER NO' entry — the list
// below only needs to cover distinct label *wordings*, not every OCR spacing
// variant of the same wording.
const SERIAL_LABELS = [
  'SERIAL NUMBER', 'SERIES NUMBER', 'SERIAL NO', 'SERIES NO', 'SER NO',
  'SL NO', 'SER#', 'SERIAL#', 'SERIAL', 'MFG SERIAL', 'UNIT SERIAL', 'S/N', 'SN',
  'N° DE SÉRIE', 'NO DE SERIE', 'N DE SERIE',
];
const MODEL_LABELS = [
  'MODEL NUMBER', 'MODEL NO', 'MODEL#', 'MOD NO', 'MOD.', 'MODEL/TYPE',
  'TYPE NO', 'CATALOG NO', 'CAT NO', 'PART NO', 'P/N', 'M/N', 'MODEL',
  'N° DE MODÈLE', 'NO DE MODELE', 'MODELE',
];
// Bare 'MFG'/'MFR'/'MANUF' are deliberately excluded here — they're a prefix
// of compound labels like "MFG DATE"/"MFG BY", so matching them on their own
// risks grabbing a date/other field's value as the manufacturer name. Only
// DATAPLATE_TYPE.UNKNOWN falls back to the looser variant below, since it has
// no more specific signal to prefer.
const MANUFACTURER_LABELS = [
  'MANUFACTURED BY', 'MANUFACTURED FOR', 'FABRIQUE PAR', 'MANUFACTURER',
  'MFG BY', 'MADE BY', 'BUILT BY', 'BRAND',
];
const MANUFACTURER_LABELS_LOOSE = [...MANUFACTURER_LABELS, 'MANUF', 'MFR', 'MFG'];
const DATE_LABELS = [
  'DATE OF MANUFACTURE', 'MANUFACTURE DATE', 'MANUFACTURED DATE', 'MFG DATE',
  'MFR DATE', 'DATE MFG', 'PROD DATE', 'PRODUCTION DATE', 'DATE CODE',
  'MFD DATE', 'MFD',
];

const FIELD_PATTERNS_BY_TYPE = {
  [DATAPLATE_TYPE.VEHICLE]: [
    { key: 'manufacturerName', labels: MANUFACTURER_LABELS },
    { key: 'model',            labels: MODEL_LABELS },
    { key: 'serialNumber',     labels: [...SERIAL_LABELS, 'VIN'] },
    { key: 'manufactureDate',  labels: DATE_LABELS },
    { key: 'capacity',         labels: ['GROSS VEHICLE WEIGHT', 'GAWR FRONT', 'GAWR REAR', 'GVWR', 'GVW'] },
  ],
  [DATAPLATE_TYPE.FOOD_SERVICE]: [
    { key: 'manufacturerName', labels: MANUFACTURER_LABELS },
    { key: 'model',            labels: MODEL_LABELS },
    { key: 'serialNumber',     labels: SERIAL_LABELS },
    { key: 'capacity',         labels: ['INPUT BTU', 'BTU/HR', 'RATED CAPACITY', 'GAS INPUT', 'HEAT INPUT', 'BTU', 'OUTPUT', 'LOAD'] },
    { key: 'volts',            labels: ['SUPPLY VOLTAGE', 'RATED VOLTAGE', 'VOLTAGE', 'VOLTS', 'VOLT', 'VAC'] },
    { key: 'manufactureDate',  labels: DATE_LABELS },
  ],
  [DATAPLATE_TYPE.REFRIGERATION]: [
    { key: 'manufacturerName', labels: MANUFACTURER_LABELS },
    { key: 'model',            labels: [...MODEL_LABELS, 'ITEM NO'] },
    { key: 'serialNumber',     labels: SERIAL_LABELS },
    { key: 'manufactureDate',  labels: DATE_LABELS },
    { key: 'volts',            labels: ['RATED VOLTAGE', 'SUPPLY VOLTAGE', 'VOLTAGE', 'VOLTS', 'VAC'] },
    { key: 'capacity',         labels: ['FULL LOAD AMPS', 'REFRIGERANT', 'CHARGE', 'AMPS'] },
  ],
  [DATAPLATE_TYPE.ELECTRICAL]: [
    { key: 'manufacturerName', labels: MANUFACTURER_LABELS },
    { key: 'model',            labels: [...MODEL_LABELS, 'MOD'] },
    { key: 'serialNumber',     labels: SERIAL_LABELS },
    { key: 'volts',            labels: ['RATED VOLTAGE', 'SUPPLY VOLTAGE', 'VOLTAGE', 'VOLTS', 'VAC'] },
    { key: 'capacity',         labels: ['RATED CURRENT', 'AMPERES', 'WATTS', 'AMPS', 'HP', 'KW'] },
    { key: 'manufactureDate',  labels: DATE_LABELS },
  ],
  [DATAPLATE_TYPE.UNKNOWN]: [
    { key: 'manufacturerName', labels: MANUFACTURER_LABELS_LOOSE },
    { key: 'model',            labels: MODEL_LABELS },
    { key: 'serialNumber',     labels: SERIAL_LABELS },
    { key: 'volts',            labels: ['SUPPLY VOLTAGE', 'RATED VOLTAGE', 'POWER SUPPLY', 'VOLTAGE', 'VOLTS', 'VOLT', 'VAC'] },
    { key: 'capacity',         labels: ['COOLING CAPACITY', 'HEATING CAPACITY', 'RATED CAPACITY', 'TOTAL CAPACITY', 'CAPACITY', 'OUTPUT'] },
    { key: 'manufactureDate',  labels: DATE_LABELS },
  ],
};

const ALL_LABELS = [...new Set(
  Object.values(FIELD_PATTERNS_BY_TYPE).flatMap(pats => pats.flatMap(p => p.labels))
)];

// Field values must pass these to be accepted — prevents grabbing English sentences
const FIELD_VALIDATORS = {
  volts:           v => /\d/.test(v),
  capacity:        v => /\d/.test(v),
  // serial must have at least one digit and be ≤20 chars, not a sentence
  serialNumber:    v => /\d/.test(v) && v.length <= 20 && v.split(/\s+/).length <= 3,
  // mfg date must contain a 4-digit year, or be a MM/YY code (e.g. "04/24")
  manufactureDate: v => /\b\d{4}\b/.test(v) || /^\d{1,2}\/\d{2}$/.test(v.trim()),
  // model must have a digit, not just common words
  model:           v => /\d/.test(v) && v.split(/\s+/).length <= 4,
  // manufacturer names run a handful of words at most — this exists mainly to
  // stop a wide look-ahead from adopting an unrelated multi-field spec row
  // (e.g. "SEAIAL NO 4132W411F PH 1H 60") as if it were a company name
  manufacturerName: v => v.split(/\s+/).length <= 5,
};

// Common words that can never be valid field values on their own
const JUNK_VALUES = new Set(['NO', 'YES', 'N/A', 'NA', 'SEE', 'FOR', 'THE', 'AND', 'OR',
  'TYPE', 'DATE', 'NONE', 'UNKNOWN', 'N', 'A', 'BY', 'IN', 'OF', 'AT']);

const REGEX_FALLBACKS = [
  { key: 'serialNumber',    pattern: /\bS\/N[\s:]*([A-Z0-9][A-Z0-9\-]{4,20})/i },
  // Wye/delta three-phase voltage, e.g. "480Y/277" or "600D/347" — the Y/D
  // disambiguates this from a plain dual-voltage pair so it's safe to grab.
  // No trailing \b (would fail before a "V" suffix, e.g. "480Y/277V").
  { key: 'volts',           pattern: /\b(\d{2,3}[YD]\/\d{2,3})(?=V|\s|$)/i },
  // Unit-BEFORE-number column layout ("V 208", "V 208/230"), common on plates
  // that lay out header/value pairs across a row.
  { key: 'volts',           pattern: /(?:^|\s)V\s+(\d{2,3}(?:[/\-]\d{2,3})?)(?=\s|$)/i },
  { key: 'volts',           pattern: /\b(\d{2,3}(?:[/\-]\d{2,3})?\s*V(?:AC|DC)?(?:[\s]*\d{2,3}\s*Hz)?)\b/i },
  { key: 'capacity',        pattern: /\b(\d+(?:[,.]\d+)?\s*(?:BTU(?:\/HR)?|TON(?:S)?|HP|KW|KCAL(?:\/HR)?))\b/i },
  // Unit-before-number current ("A 15.2", "A 12") in the same column layout.
  { key: 'capacity',        pattern: /(?:^|\s)A\s+(\d{1,3}(?:\.\d+)?)(?=\s|$)/i },
  { key: 'manufactureDate', pattern: /\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{4}|\d{4}-\d{2}|(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\.?\s+\d{4})\b/i },
  { key: 'serialNumber',    pattern: /\b([A-Z][A-Z0-9]{2}\d{3,}[A-Z0-9]*)\b/ },
];

// Inline voltage: "115 V~" where number precedes the unit. The (?<![YD]\/)
// guard keeps it from grabbing the "277" tail of a wye value like "480Y/277V"
// so the dedicated wye fallback can capture the whole "480Y/277" instead.
const INLINE_VOLT_PATTERN = /(?<![YD]\/)\b(\d{2,3}(?:[/\-]\d{2,3})?)\s*V[~\s]/i;

const MIN_VALID_FIELDS = 2;
const MIN_CONFIDENCE   = 0.25;

const DISCLAIMER_WORDS = [
  'THIS', 'PRODUCT', 'COVERED', 'PATENT', 'CERTIFIED', 'STANDARDS',
  'PRESCRIBED', 'REGULATION', 'APPLICABLE', 'CONFORMES', 'WARNING',
  'CAUTION', 'NOTE', 'ASSEMBLED', 'MADE IN', 'DISTRIBUTED', 'CONFORMS',
  'VIGUEUR', 'INFORMATION', 'SUITABLE', 'INTENDED', 'INSTALLATION',
];

// ── Fuzzy label matching ─────────────────────────────────────────────────────
// OCR frequently mangles the punctuation/spacing *inside* a label ("S / N",
// "SER.NO", "MODEL   NO") even when the words themselves are read correctly,
// and just as often misreads individual glyphs that look alike on a glossy
// metal plate ("MFR" -> "MER"). Labels are matched via a regex that treats
// internal whitespace as an optional run of separators, slashes as optionally
// spaced, and known confusable letters/digits as interchangeable.
const OCR_CONFUSABLES = {
  0: '0OQD', O: 'O0QD', D: 'DO0Q', 1: '1IL', I: 'I1L', L: 'L1I',
  5: '5S', S: 'S5', 8: '8B', B: 'B8', F: 'FE', E: 'EF',
};

const labelRegexCache = new Map();

function buildLabelRegex(label) {
  let cached = labelRegexCache.get(label);
  if (cached) return cached;

  let pattern = '';
  for (const ch of label) {
    if (ch === ' ') {
      pattern += '[\\s.\\-]*';
    } else if (ch === '/') {
      pattern += '\\s*/\\s*';
    } else if (/[.*+?^${}()|[\]\\]/.test(ch)) {
      pattern += `\\${ch}`;
    } else {
      const confusables = OCR_CONFUSABLES[ch.toUpperCase()];
      pattern += confusables ? `[${confusables}]` : ch;
    }
  }

  cached = new RegExp(pattern, 'i');
  labelRegexCache.set(label, cached);
  return cached;
}

// Finds the first fuzzy match of `label` in `text`. Returns { index, length } or null.
function findLabelMatch(text, label) {
  const m = text.match(buildLabelRegex(label));
  return m ? { index: m.index, length: m[0].length } : null;
}

// True if some OTHER field's label matches at the same position with a longer
// span — e.g. bare 'MFG' (manufacturerName) starting where 'MFG DATE'
// (manufactureDate) also starts. That means the short label is really just a
// prefix of the more specific one and shouldn't be treated as its own match.
function isShadowedByLongerLabel(line, index, length, currentFieldKey, patterns) {
  return patterns.some(field =>
    field.key !== currentFieldKey &&
    field.labels.some(label => {
      const m = findLabelMatch(line, label);
      return m && m.index === index && m.length > length;
    }),
  );
}

// ── Utility helpers ───────────────────────────────────────────────────────────

function isNoiseLine(line) {
  if (!line || line.length === 0) return true;
  const alnum = (line.match(/[A-Z0-9]/gi) || []).length;
  return alnum / line.length < 0.35;
}

function cleanValue(raw) {
  // Strip leading/trailing brackets, pipes, commas, punctuation OCR artifacts.
  // Comma matters: OCR often reads "MODEL NO." as "MODEL N0," so the value
  // arrives as ", 21CGA5" — without stripping the comma the value is lost.
  return raw.replace(/^[\s\[\]|:=\-.,/]+/, '').replace(/[\s\[\]|:=\-.,]+$/, '').trim();
}

// Model/serial numbers never legitimately contain a space — but the row a
// label sits on may also contain the NEXT field's label+value (e.g. "SERIAL
// NO. 4132W411F PH 1 Hz 60", where "PH"/"HZ" aren't tracked labels to
// truncate at). Keep only the first token for these fields so that trailing
// unrelated text on the same physical row doesn't get swept into the value.
const SINGLE_TOKEN_FIELDS = new Set(['model', 'serialNumber']);

function toFieldValue(key, value) {
  return SINGLE_TOKEN_FIELDS.has(key) ? value.split(/\s+/)[0] : value;
}

function isJunk(value) {
  const upper = value.toUpperCase().trim();
  return JUNK_VALUES.has(upper) || upper.length === 0;
}

function validateValue(key, value) {
  if (isJunk(value)) return false;
  const validator = FIELD_VALIDATORS[key];
  return validator ? validator(value) : true;
}

function classifyType(upperText) {
  let bestType = DATAPLATE_TYPE.UNKNOWN;
  let bestScore = 0;
  for (const [type, signals] of Object.entries(TYPE_SIGNALS)) {
    const score = signals.filter(s => upperText.includes(s)).length;
    if (score > bestScore) {
      bestScore = score;
      bestType = type;
    }
  }
  return bestType;
}

function truncateAtNextLabel(raw) {
  let cutIdx = raw.length;
  for (const label of ALL_LABELS) {
    const match = findLabelMatch(raw, label);
    if (!match || match.index <= 1 || match.index >= cutIdx) continue;
    // Only a real cut point if something follows — otherwise the "label"
    // is just the tail word of the value itself (e.g. a manufacturer name
    // that happens to end in "Brand").
    const hasContentAfter = raw.slice(match.index + match.length).trim().length > 0;
    if (hasContentAfter) cutIdx = match.index;
  }
  return raw.substring(0, cutIdx).replace(/[\s:=\-./|[\]]+$/, '').trim();
}

function lineIsLabelOnly(line, patterns) {
  return patterns.some(field =>
    field.labels.some(label => {
      const match = findLabelMatch(line.trim(), label);
      if (!match || match.index !== 0) return false;
      const rest = line.trim().slice(match.length).replace(/^[\s:=\-./]+/, '');
      return rest.length === 0;
    }),
  );
}

/**
 * Returns true if the line begins with ANY known label across all types.
 * Used in look-ahead to avoid treating another field's label+value as a value for the current field.
 */
function lineStartsWithAnyLabel(line) {
  const trimmed = line.trim();
  return ALL_LABELS.some(label => {
    const match = findLabelMatch(trimmed, label);
    if (!match || match.index !== 0) return false;
    const charAfter = trimmed[match.length];
    return !charAfter || !/[A-Z0-9]/.test(charAfter);
  });
}

/**
 * Returns true if a known label appears ANYWHERE in the line, not just at
 * the start. Used in look-ahead so a bare/loose label with nothing after it
 * on its own row (e.g. a stray "MFR" fragment at the end of a scrambled row)
 * doesn't fall through to grabbing an entire unrelated multi-field row as its
 * value just because that row's label isn't at position 0.
 */
function lineContainsAnyLabel(line) {
  return ALL_LABELS.some(label => !!findLabelMatch(line, label));
}

function isDateLike(line) {
  return /\d{4}[-\/]\d{2}/.test(line) || /\[\s*\d/.test(line);
}

// A trailing company designation is a strong, junk-resistant signal that a
// line is the manufacturer name — far more reliable on noisy scans than
// "first non-noise line", which is often an OCR fragment ("PREFI", "JS").
const COMPANY_SUFFIXES = /\b(INC|INCORPORATED|CORP|CORPORATION|COMPANY|CO|LTD|LIMITED|LLC|MFG|MANUFACTURING|GMBH|INDUSTRIES)\b\.?/i;

/**
 * Scan the top of the plate for an unlabeled brand name.
 * Skips noise, disclaimers, dates, and address-like content.
 */
function inferManufacturerFromHeader(lines) {
  const cleanLines = lines.filter(l => !isNoiseLine(l));

  // Preferred pass: a line naming a company (e.g. "Pitco Frialator, Inc.").
  // Search a wider window since the brand can sit below a few noisy header
  // fragments. Trim any trailing address ("..., Inc. 552 Rt 3A" -> "..., Inc.").
  for (let i = 0; i < Math.min(12, cleanLines.length); i++) {
    const line = cleanLines[i].trim();
    if (line.length < 3 || line.length > 60) continue;
    if (DISCLAIMER_WORDS.some(w => line.toUpperCase().includes(w))) continue;
    if (lineStartsWithAnyLabel(line)) continue;
    const m = line.match(COMPANY_SUFFIXES);
    if (m) {
      const end = m.index + m[0].length;
      const candidate = cleanValue(line.slice(0, end));
      if (candidate.length >= 3) return candidate;
    }
  }

  for (let i = 0; i < Math.min(6, cleanLines.length); i++) {
    const line = cleanLines[i].trim();
    if (!line || line.length < 3 || line.length > 60) continue;
    const upper = line.toUpperCase();
    if (DISCLAIMER_WORDS.some(w => upper.includes(w))) continue;
    if (/^\d+$/.test(line.replace(/\s/g, ''))) continue;
    if (!/[A-Za-z]{2}/.test(line)) continue;
    if (isDateLike(line)) continue;
    // skip address-like (contains comma + 2-letter state code or zip)
    if (/,\s*[A-Z]{2}[\s,]/.test(line) || /\b\d{5}\b/.test(line)) continue;
    const words = line.split(/\s+/);
    // single-word candidates must be ≥5 chars to filter OCR artifacts like "MODI", "Ty"
    if (words.length === 1 && line.length < 5) continue;
    // skip if line starts with a known label (e.g. "MFG DATE ...", "MODEL NO ...")
    if (lineStartsWithAnyLabel(line)) continue;
    // A merged multi-field row may carry a label further along (e.g.
    // "Allegiance 14 MFR DATE 03/2004") — trim at that point rather than
    // returning the whole row as the manufacturer name.
    const truncated = cleanValue(truncateAtNextLabel(line));
    return truncated.length >= 3 ? truncated : line;
  }
  return null;
}

function extractWithPatterns(lines, patterns) {
  const result = {};
  const cleanLines = lines.filter(l => !isNoiseLine(l));

  for (let i = 0; i < cleanLines.length; i++) {
    const line = cleanLines[i];

    for (const field of patterns) {
      if (result[field.key]) continue;

      // Labels already sorted longest-first in FIELD_PATTERNS_BY_TYPE
      for (const label of field.labels) {
        const match = findLabelMatch(line, label);
        if (!match) continue;
        if (isShadowedByLongerLabel(line, match.index, match.length, field.key, patterns)) continue;

        // Avoid partial-word matches
        const charBefore = line[match.index - 1];
        if (charBefore && /[A-Z0-9]/i.test(charBefore)) continue;
        // A letter right after the label means we matched inside a longer word
        // ("MODEL" in "MODELING") — skip. A digit, though, almost always means
        // OCR merged the label with its value ("SN8891234", "MODEL1234",
        // "VAC120"); allow it so value extraction below picks up from the digit.
        const charAfter = line[match.index + match.length];
        if (charAfter && /[A-Za-z]/.test(charAfter)) continue;

        const afterLabel = line.substring(match.index + match.length).replace(/^[\s:=\-.,/|[\]]+/, '');

        if (afterLabel.trim().length > 0) {
          const raw = truncateAtNextLabel(afterLabel);
          const value = toFieldValue(field.key, cleanValue(raw));
          if (value.length > 0 && value.length < 80 && validateValue(field.key, value)) {
            result[field.key] = value;
            break;
          }
        }

        // Look ahead — value on one of the next few non-noise lines. Bilingual
        // plates often stack "LABEL (English)" / "LABEL (French)" / "VALUE" —
        // skip over any intervening line that's itself a label (in any
        // language) instead of giving up after the first peek, but bound the
        // search so we don't wander off into an unrelated later value. Keep
        // trying candidates that fail validation (e.g. an "NSF LISTED" cert
        // line between "MODEL NO" and the real value) rather than stopping at
        // the first peek.
        const lookaheadWindow = cleanLines.slice(i + 1).filter(l => l.trim().length > 0).slice(0, 3);
        let filled = false;
        for (const cand of lookaheadWindow) {
          if (isNoiseLine(cand) || lineContainsAnyLabel(cand)) continue;
          const candidate = toFieldValue(field.key, cleanValue(cand.trim()));
          if (candidate.length > 0 && candidate.length < 80 && validateValue(field.key, candidate)) {
            result[field.key] = candidate;
            filled = true;
            break;
          }
        }
        if (filled) break;
      }
    }
  }

  return result;
}

function applyRegexFallbacks(rawText, fields) {
  // Inline voltage "115 V~" — number precedes the unit label
  if (!fields.volts) {
    const m = rawText.match(INLINE_VOLT_PATTERN);
    if (m) fields.volts = `${m[1]}V`;
  }

  for (const { key, pattern } of REGEX_FALLBACKS) {
    if (fields[key]) continue;
    const m = rawText.match(pattern);
    if (m) {
      const val = cleanValue(m[1]);
      if (validateValue(key, val)) fields[key] = val;
    }
  }
}

const UNKNOWN_PLACEHOLDER = 'Unknown';

// Loosened manufacturer guess — used only when strict extraction + header
// inference both come up empty. Drops the disclaimer/address/date filters
// so it always returns *something* rather than leaving the field blank.
function looseManufacturerGuess(lines) {
  const cleanLines = lines.filter(l => !isNoiseLine(l));
  for (let i = 0; i < Math.min(10, cleanLines.length); i++) {
    const line = cleanLines[i].trim();
    if (line.length >= 3 && /[A-Za-z]{2}/.test(line) && !lineStartsWithAnyLabel(line)) {
      return line;
    }
  }
  return null;
}

// Loosened model guess — any alphanumeric token that mixes letters and
// digits, which is the common shape of a model/part number.
function looseModelGuess(rawText) {
  const tokens = rawText.match(/\b[A-Z0-9][A-Z0-9\-\/]{2,14}\b/gi) || [];
  for (const token of tokens) {
    if (/\d/.test(token) && /[A-Za-z]/.test(token) && !lineStartsWithAnyLabel(token) && !isJunk(token)) {
      return token;
    }
  }
  return null;
}

// ── AI alias learning ───────────────────────────────────────────────────────
// The AI_Alias table maps a canonical field to the label strings the AI keyed
// off on real plates (e.g. serialNumber -> ["S/N","SER NO","N DE SERIE"]). Those
// aliases are merged into the label lists below so the on-device parser learns
// from the AI over time. Aliases come from two sources, unioned locally: pulled
// from the backend, and derived on-device from each AI response.

// Maps AI/API result keys AND the parser's own field keys to a canonical field.
// Covers every field we extract so each scan can learn a label for all of them.
const AI_KEY_TO_FIELD = {
  serialNumber: 'serialNumber',
  'Serial Number': 'serialNumber',
  model: 'model',
  'Model Number': 'model',
  manufacturerName: 'manufacturerName',
  Manufacturer: 'manufacturerName',
  volts: 'volts',
  Volts: 'volts',
  capacity: 'capacity',
  Capacity: 'capacity',
  manufactureDate: 'manufactureDate',
  'Install Date': 'manufactureDate',
  'Manufacture Date': 'manufactureDate',
};

/**
 * Infer, from the raw OCR text, the label the plate used for each field the AI
 * returned — the data for the AI_Alias table. For each returned value, locate it
 * in the OCR text and take the trailing label word(s) that precede it on the
 * same line. Returns [{ fieldKey, alias }] (alias uppercased, deduped). Skips
 * values it can't locate or that sit at the start of a line (no label before).
 */
export function deriveFieldAliases(rawText, resultObject) {
  if (!rawText || !resultObject) return [];
  const lines = String(rawText).split('\n');
  const out = [];
  const seen = new Set();
  // Trailing few words, stripped of surrounding punctuation, uppercased.
  const toLabel = s =>
    (s || '')
      .replace(/[\s:=\-.,/|[\]()]+$/, '')
      .split(/\s+/)
      .slice(-3)
      .join(' ')
      .replace(/^[^A-Za-z0-9]+/, '')
      .trim()
      .toUpperCase();
  // A usable label: has letters, sane length, and isn't just the value itself.
  const okLabel = (a, needle) =>
    a.length >= 2 && a.length <= 24 && /[A-Z]/.test(a) && a.indexOf(needle) !== 0;
  // Reject a substring hit embedded inside a longer alphanumeric run (e.g. "208"
  // inside "E62083D15000200") — only a standalone token counts as a real match.
  const isWordBoundaryMatch = (line, idx, len) => {
    const isAlnum = c => /[A-Za-z0-9]/.test(c);
    const before = idx > 0 ? line[idx - 1] : '';
    const after = idx + len < line.length ? line[idx + len] : '';
    return !isAlnum(before) && !isAlnum(after);
  };
  const add = (fieldKey, alias) => {
    const k = `${fieldKey}|${alias}`;
    if (!seen.has(k)) { seen.add(k); out.push({ fieldKey, alias }); }
  };
  for (const [aiKey, fieldKey] of Object.entries(AI_KEY_TO_FIELD)) {
    const rawVal = resultObject[aiKey];
    if (!rawVal || typeof rawVal !== 'string') continue;
    const value = rawVal.trim();
    if (value.length < 2) continue;
    // Match on the value's first token so reformatted/truncated values still locate.
    const needle = value.split(/\s+/)[0].toUpperCase();
    if (needle.length < 2) continue;
    let done = false;
    for (let i = 0; i < lines.length && !done; i++) {
      const upperLine = lines[i].toUpperCase();
      const idx = upperLine.indexOf(needle);
      if (idx < 0 || !isWordBoundaryMatch(upperLine, idx, needle.length)) continue;
      // 1) Label sits before the value on the SAME line ("MODEL NO 21CGA5").
      if (idx > 0) {
        const a = toLabel(lines[i].slice(0, idx));
        if (okLabel(a, needle)) { add(fieldKey, a); done = true; break; }
      }
      // 2) Value at line start -> label is the nearest previous non-empty line
      //    (the common stacked layout: "MODEL NO." over "21CGA5"). Only trust
      //    it as a bare label if it has no digits of its own — a line with
      //    digits is already a labeled value (e.g. a date), not a waiting label.
      for (let j = i - 1; j >= 0 && j >= i - 3; j--) {
        if (!lines[j].trim()) continue;
        if (!/\d/.test(lines[j])) {
          const a = toLabel(lines[j]);
          if (okLabel(a, needle)) { add(fieldKey, a); done = true; }
        }
        break; // only the nearest previous non-empty line
      }
    }
  }
  return out;
}

/**
 * Returns a new patterns array with the given aliases merged into each field's
 * label list (longest-first so specific labels still win). Does not mutate the
 * module-level FIELD_PATTERNS_BY_TYPE constants. aliasesByField maps a canonical
 * field key -> array of label strings.
 */
function withAliases(patterns, aliasesByField) {
  if (!aliasesByField || Object.keys(aliasesByField).length === 0) return patterns;
  return patterns.map(field => {
    const extra = aliasesByField[field.key];
    if (!extra || extra.length === 0) return field;
    const merged = [...new Set([...field.labels, ...extra.map(a => String(a).toUpperCase())])]
      .sort((a, b) => b.length - a.length);
    return { ...field, labels: merged };
  });
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Analyze OCR text from a dataplate image.
 *
 * Handles varied layouts: same-line label+value, value on next line,
 * multi-field single lines, unlabeled brand headers, noisy reflective surfaces.
 *
 * @param {string} rawText - OCR output from ML Kit / Tesseract
 * @param {object} [aliasesByField] - learned/synced AI aliases, keyed by canonical field
 * @returns {{ type: string, fields: object, confidence: number, isValid: boolean }}
 */
export function analyzeDataplate(rawText, aliasesByField = {}) {
  if (!rawText?.trim()) {
    return { type: DATAPLATE_TYPE.UNKNOWN, fields: {}, confidence: 0, isValid: false };
  }

  const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);
  const upperText = rawText.toUpperCase();

  const type = classifyType(upperText);
  const patterns = withAliases(FIELD_PATTERNS_BY_TYPE[type], aliasesByField);

  const fields = extractWithPatterns(lines, patterns);
  applyRegexFallbacks(rawText, fields);

  if (!fields.manufacturerName) {
    const inferred = inferManufacturerFromHeader(lines);
    if (inferred) fields.manufacturerName = inferred;
  }

  const fieldCount = Object.keys(fields).length;
  const confidence = fieldCount / patterns.length;
  const isValid = fieldCount >= MIN_VALID_FIELDS && confidence >= MIN_CONFIDENCE;

  return { type, fields, confidence, isValid };
}

/**
 * Same extraction as analyzeDataplate, but guarantees manufacturerName and
 * model are never left blank — per requirement, every field must be
 * populated with the best available estimate even when confidence is low.
 * Falls back to a loosened guess, and finally to a literal "Unknown".
 *
 * @param {string} rawText - OCR output from ML Kit / Tesseract
 * @returns {{ type: string, fields: object, confidence: number, isValid: boolean }}
 */
export function analyzeDataplateBestEffort(rawText, aliasesByField = {}) {
  const result = analyzeDataplate(rawText, aliasesByField);
  const lines = (rawText || '').split('\n').map(l => l.trim()).filter(Boolean);

  if (!result.fields.manufacturerName) {
    result.fields.manufacturerName = looseManufacturerGuess(lines) || UNKNOWN_PLACEHOLDER;
  }
  if (!result.fields.model) {
    result.fields.model = looseModelGuess(rawText || '') || UNKNOWN_PLACEHOLDER;
  }

  return { ...result, isValid: true };
}
