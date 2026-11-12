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
  'MFD DATE', 'MFD', 'MFG DT', 'MFR DT',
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

const REFRIGERANT_TOKEN = /^(?:H[FE]C|HCFC|CFC|R)-?\d{2,3}[A-Z]?$/i;

const isRefrigerant = v => REFRIGERANT_TOKEN.test(String(v || '').replace(/\s+/g, ''));

const MANUFACTURER_REJECT_WORDS = new Set([
  'MODEL', 'MODELE', 'MODELO', 'SERIAL', 'SERIE', 'PART', 'CAT', 'VOLTS', 'VOLT', 'AMPS', 'AMP',
  'INPUT', 'OUTPUT', 'DATE', 'DT', 'MADE', 'ASSEMBLED', 'LISTED', 'CERTIFIED', 'WARNING',
  'CAUTION', 'DANGER', 'SAFETY', 'INJURY', 'RISK', 'UNSAFE', 'MEETS', 'REQUIREMENTS',
  'INSTRUCTIONS', 'INSTALLATION', 'INTENDED', 'PREVENT', 'SERIOUS', 'HDMI', 'PREFIX', 'SUFFIX', 'PHASE', 'HZ', 'MUST', 'READ', 'WEAR',
  'BEFORE', 'SERVICING', 'WITHOUT', 'DESIGN', 'PRESSURE', 'USER', 'QTY', 'SHOCK', 'CHANGE',
  'REFRIG', 'TYPE', 'CHARGE', 'CYCLE', 'VERIFICATION', 'COMPLIANCE',
]);
const MANUFACTURER_COUNTRY_WORDS = new Set(['CANADA', 'USA', 'CHINA', 'MEXICO']);
const COMPANY_SUFFIX_ONLY = /^(?:INC|INCORPORATED|CORP|CORPORATION|COMPANY|LTD|LIMITED|LLC|GMBH|GROUP)\.?$/i;
const ADDRESS_LIKE = /,\s*[A-Z]{2}\s+\d{5}\b/;
const MANUFACTURER_STANDARD_BODIES = new Set(['ANSI', 'NSF', 'NSE', 'UL', 'CSA', 'ETL', 'FCC', 'CE', 'ROHS', 'INT', 'FSC', 'AHRI', 'ARI', 'TUV', 'NORD', 'GS', 'IPX']);
const SENTENCE_WORDS = new Set(['TO', 'OF', 'FOR', 'THE', 'IN', 'OR', 'WITH', 'THAN', 'IS', 'BE', 'NOT', 'ON', 'THIS']);
const MANUFACTURER_COMPANY_SUFFIX = /\b(INC|INCORPORATED|CORP|CORPORATION|COMPANY|CO|LTD|LIMITED|LLC|MFG|MANUFACTURING|GMBH|INDUSTRIES|GROUP|SLU|SA|AG|PLC)\b/i;

function isFuzzyStandardBody(word) {
  if (word.length < 4) return false;
  for (const body of MANUFACTURER_STANDARD_BODIES) {
    if (body.length >= 4 && word !== body && editDistance(word, body) <= 1) return true;
  }
  return false;
}

function isTruncatedRejectWord(word) {
  if (word.length < 4) return false;
  for (const reject of MANUFACTURER_REJECT_WORDS) {
    if (reject.length < 6 || word.length >= reject.length) continue;
    const prefix = reject.slice(0, word.length);
    if (word === prefix) return true;
    if (word.length >= 5 && editDistance(word, prefix) <= 1) return true;
  }
  return false;
}

const FILE_NAME_LIKE = /\.\s?(?:png|jpe?g|gif|bmp|heic|webp|pdf|txt|docx?)\b/i;
const LOGO_GLYPH_PREFIX = /^[A-Z](?=[A-Z][a-z]{3,}$)/;

function stripLogoGlyph(name) {
  return LOGO_GLYPH_PREFIX.test(name) ? name.slice(1) : name;
}

function isPlausibleDate(value) {
  const text = String(value || '').trim();
  if (/^\d{1,2}\/\d{2}$/.test(text)) return true;
  const groups = text.match(/\b\d{4}\b/g) || [];
  return groups.some(group => {
    const year = Number(group);
    if (year >= 1950 && year <= 2099) return true;
    const head = Number(group.slice(0, 2));
    const tail = Number(group.slice(2));
    return (head >= 1 && head <= 12) || (tail >= 1 && tail <= 12);
  });
}

function isPlausibleSerial(value) {
  const text = String(value || '');
  if (!/^[A-Za-z0-9/.-]+(?: [A-Za-z0-9/.-]+)*$/.test(text)) return false;
  return (text.match(/\d/g) || []).length >= 2;
}

function isPlausibleManufacturer(value) {
  const text = String(value || '').trim();
  if (!/[A-Za-z]{3}/.test(text)) return false;
  if (!/^[A-Za-z]/.test(text)) return false;
  if (FILE_NAME_LIKE.test(text)) return false;
  if (/\d{1,2}\s*[/-]\s*\d{2,4}/.test(text)) return false;
  const compact = text.replace(/\s+/g, '');
  const letters = (compact.match(/[A-Za-z]/g) || []).length;
  if (letters / compact.length < 0.6) return false;
  const words = text.toUpperCase().replace(/[^A-Z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.some(w => MANUFACTURER_REJECT_WORDS.has(w) || isTruncatedRejectWord(w) || isFuzzyLabelWord(w) || isFuzzyStandardBody(w))) return false;
  if (!MANUFACTURER_COMPANY_SUFFIX.test(text) && words.some(w => MANUFACTURER_COUNTRY_WORDS.has(w))) return false;
  if (words.length === 1 && (words[0].length <= 3 || MANUFACTURER_STANDARD_BODIES.has(words[0]))) return false;
  if (words.every(w => MANUFACTURER_STANDARD_BODIES.has(w) || /^\d+$/.test(w))) return false;
  const sentenceWordCount = words.filter(w => SENTENCE_WORDS.has(w)).length;
  if (!MANUFACTURER_COMPANY_SUFFIX.test(text) && sentenceWordCount >= 1 && words.length >= 3) return false;
  return true;
}

// Field values must pass these to be accepted — prevents grabbing English sentences
const FIELD_VALIDATORS = {
  volts:           v => /\d/.test(v),
  capacity:        v => /\d/.test(v),
  // serial must have at least one digit and be ≤20 chars, not a sentence
  serialNumber:    v => /\d/.test(v) && v.length <= 20 && v.split(/\s+/).length <= 3 && !isRefrigerant(v) && isPlausibleSerial(v),
  // mfg date must contain a 4-digit year, or be a MM/YY code (e.g. "04/24")
  manufactureDate: v => isPlausibleDate(v),
  // model must have a digit, not just common words
  model:           v => /\d/.test(v) && v.split(/\s+/).length <= 4 && !isRefrigerant(v),
  // manufacturer names run a handful of words at most — this exists mainly to
  // stop a wide look-ahead from adopting an unrelated multi-field spec row
  // (e.g. "SEAIAL NO 4132W411F PH 1H 60") as if it were a company name
  manufacturerName: v => v.split(/\s+/).length <= 5 && isPlausibleManufacturer(v),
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
  { key: 'volts',           pattern: /\b(\d{2,3}(?:[/\-]\d{2,3})?[ \t]*V(?:AC|DC)?(?:[ \t]*\d{2,3}[ \t]*Hz)?)\b/i },
  { key: 'capacity',        pattern: /\b(\d+(?:[,.]\d+)?[ \t]*(?:BTU(?:\/HR)?|TON(?:S)?|HP|KW|KCAL(?:\/HR)?))\b/i },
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

const SERIAL_LABEL_PREFIX = /^(?:N[O0]|#)(?=\d)/i;

function stripSerialLabelPrefix(value) {
  const stripped = String(value || '').replace(SERIAL_LABEL_PREFIX, '');
  return stripped.length >= 4 ? stripped : value;
}

const VALUE_STOP_TOKENS = new Set([
  'PH', 'HZ', 'V', 'A', 'KW', 'HP', 'LRA', 'RLA', 'FLA', 'AMPS', 'AMP', 'VAC', 'VDC', 'KG',
  'LBS', 'OZ', 'PSI', 'NO', 'NR', 'VOLTS', 'VOLT', 'USA', 'MFG', 'MFR', 'DATE', 'TYPE',
]);

function isValueContinuation(token) {
  const cleaned = cleanValue(token);
  if (!cleaned || !/^[A-Za-z0-9-]+$/.test(cleaned)) return false;
  if (VALUE_STOP_TOKENS.has(cleaned.toUpperCase())) return false;
  if (lineStartsWithAnyLabel(cleaned)) return false;
  return /\d/.test(cleaned) || /^[A-Za-z]{1,2}$/.test(cleaned);
}

function joinSplitValue(key, tokens, startIndex, first) {
  let joined = first;
  for (let k = startIndex + 1; k < Math.min(tokens.length, startIndex + 3); k++) {
    if (!isValueContinuation(tokens[k])) break;
    const dashed = tokens[k].startsWith('-') || tokens[k - 1].endsWith('-');
    const next = `${joined}${dashed ? '-' : ''}${cleanValue(tokens[k])}`;
    if (next.length > 20 || !validateValue(key, next)) break;
    joined = next;
  }
  return joined;
}

function normalizeCodeCase(value) {
  const text = String(value || '');
  const lowerCount = (text.match(/[a-z]/g) || []).length;
  const strongCount = (text.match(/[A-Z0-9]/g) || []).length;
  if (lowerCount === 0 || strongCount < 4 || lowerCount > strongCount / 2) return text;
  return text.replace(/o/g, '0').replace(/[li]/g, '1').toUpperCase();
}

function multiWordModel(tokens) {
  const leading = [];
  let i = 0;
  while (i < tokens.length && leading.length < 2 && /^[A-Z]{2,4}$/.test(tokens[i]) &&
         !VALUE_STOP_TOKENS.has(tokens[i]) && !lineStartsWithAnyLabel(tokens[i])) {
    leading.push(tokens[i]);
    i++;
  }
  if (leading.length === 0 || i >= tokens.length) return '';
  const last = cleanValue(tokens[i]);
  if (!/\d/.test(last) || !/^[A-Za-z0-9/.-]+$/.test(last)) return '';
  const phrase = `${leading.join(' ')} ${last}`;
  return validateValue('model', phrase) ? phrase : '';
}

const LETTER_MODEL_TOKEN = /^[A-Z][A-Z0-9/-]{3,14}$/;
const FOREIGN_LABEL_LINE = /^[A-Z][A-Z./ ]{0,20}(?:\.\s*[-:]\s*|\s*[-:]\s+)\S/i;

function inlineLetterModel(raw) {
  const token = cleanValue(String(raw || '').trim().split(/\s+/)[0] || '');
  if (!LETTER_MODEL_TOKEN.test(token)) return '';
  if (isJunk(token) || VALUE_STOP_TOKENS.has(token) || lineStartsWithAnyLabel(token)) return '';
  if (MANUFACTURER_REJECT_WORDS.has(token) || SENTENCE_WORDS.has(token) || isRefrigerant(token)) return '';
  const letters = token.replace(/[^A-Z]/g, '');
  const vowels = letters.replace(/[^AEIOU]/g, '').length;
  return letters.length > 0 && vowels / letters.length <= 0.25 ? token : '';
}

function firstValidFieldValue(key, value) {
  if (!SINGLE_TOKEN_FIELDS.has(key)) {
    return validateValue(key, value) ? value : '';
  }
  const tokens = value.split(/\s+/);
  if (key === 'model') {
    const phrase = multiWordModel(tokens);
    if (phrase) return phrase;
  }
  for (let i = 0; i < Math.min(tokens.length, 3); i++) {
    const cleaned = cleanValue(tokens[i]);
    const startsDashGroup = (tokens[i + 1] || '').startsWith('-') || tokens[i].endsWith('-');
    if (cleaned.length <= 2 && i + 1 < tokens.length && !startsDashGroup) continue;
    const candidate = key === 'serialNumber' ? stripSerialLabelPrefix(cleaned) : cleaned;
    if (candidate.length > 0 && validateValue(key, candidate)) {
      const joined = normalizeCodeCase(joinSplitValue(key, tokens, i, candidate));
      return validateValue(key, joined) ? joined : candidate;
    }
  }
  return '';
}

const EQUIPMENT_CATEGORIES = [
  'AIR CONDITIONER', 'HEAT PUMP', 'PACKAGED UNIT', 'PACKAGE UNIT', 'CONDENSING UNIT',
  'AIR HANDLER', 'AIR HANDLING UNIT', 'ROOFTOP UNIT', 'FURNACE', 'BOILER', 'WATER HEATER',
  'CHILLER', 'EVAPORATOR', 'ICE MAKER', 'ICE MACHINE', 'FRYER', 'REFRIGERATOR', 'FREEZER',
  'WALK IN COOLER', 'WALK IN FREEZER', 'DISHWASHER', 'CONVECTION OVEN', 'COMBI OVEN',
  'GRIDDLE', 'STEAMER', 'BROILER', 'DEHUMIDIFIER', 'EXHAUST FAN', 'UNIT HEATER', 'AIR CURTAIN',
  'CLOTHES DRYER', 'DRYER', 'WASHER', 'WASHING MACHINE', 'PRESSURE WASHER', 'FORKLIFT',
  'FORKLIFT TRUCK', 'GENERATOR', 'PUMP', 'AIR COMPRESSOR', 'CRANE', 'LAWN MOWER', 'MOWER',
  'SNOW BLOWER', 'WATER SOFTENER', 'WATER TREATMENT SYSTEM', 'WATER COOLER', 'ICE CREAM MACHINE',
  'MICROWAVE OVEN', 'RANGE HOOD', 'VACUUM CLEANER', 'TRANSFORMER', 'BATTERY CHARGER', 'WELDER',
];

const CODE_LIKE_TOKEN = /\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{5,}\b/i;

function editDistance(a, b) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 1) return 2;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
}

function wordMatchesFuzzy(textWord, phraseWord, multiWord) {
  if (textWord === phraseWord) return true;
  if (!/^[A-Z]+$/.test(phraseWord) || phraseWord.length < 3) return false;
  if (!multiWord && phraseWord.length < 6) return false;
  return editDistance(textWord, phraseWord) <= 1;
}

function findPhraseStart(words, phrase, canFuzzy = () => true) {
  const phraseWords = phrase.split(' ').filter(Boolean);
  if (phraseWords.length === 0 || phraseWords.length > words.length) return -1;
  const multiWord = phraseWords.length > 1;
  const allowFuzzy = !multiWord || phraseWords.some(w => w.length >= 5);
  for (let start = 0; start + phraseWords.length <= words.length; start++) {
    const matched = phraseWords.every((phraseWord, k) => {
      const textWord = words[start + k];
      if (textWord === phraseWord) return true;
      return allowFuzzy && canFuzzy(phraseWord) && wordMatchesFuzzy(textWord, phraseWord, multiWord);
    });
    if (matched) return start;
  }
  return -1;
}

function phraseInWords(words, phrase, canFuzzy) {
  return findPhraseStart(words, phrase, canFuzzy) >= 0;
}

const FUZZY_LABEL_WORDS = ['SERIAL', 'MODEL'];
const LABEL_NUMBER_TOKEN = /^(?:N[O0]|#|NUMBER|NUM)$/i;

function isFuzzyLabelWord(word) {
  const upper = String(word || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (upper.length < 4 || upper.length > 7) return '';
  return FUZZY_LABEL_WORDS.find(label => upper !== label && editDistance(upper, label) <= 1) || '';
}

function canonicalizeLabelWords(line) {
  const parts = String(line || '').split(/(\s+)/);
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i] || /^\s+$/.test(parts[i])) continue;
    const label = isFuzzyLabelWord(parts[i]);
    if (!label) continue;
    let j = i + 1;
    while (j < parts.length && /^\s*$/.test(parts[j])) j++;
    const next = (parts[j] || '').replace(/[.,:;]+$/, '');
    if (next && (LABEL_NUMBER_TOKEN.test(next) || /\d/.test(next))) {
      parts[i] = parts[i].replace(/[A-Za-z]+/, label);
    }
  }
  return parts.join('');
}

const CATEGORIES_BY_SPECIFICITY = [...EQUIPMENT_CATEGORIES].sort((a, b) => b.split(' ').length - a.split(' ').length);

function findEquipmentCategory(line) {
  const trimmed = (line || '').trim();
  if (!trimmed || /\d/.test(trimmed)) return null;
  const normalized = trimmed.toUpperCase().replace(/[^A-Z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.split(' ').length > 5) return null;
  if (DISCLAIMER_WORDS.some(w => normalized.includes(w))) return null;
  const words = normalized.split(' ');
  for (const category of CATEGORIES_BY_SPECIFICITY) {
    const start = findPhraseStart(words, category);
    if (start >= 0) return { category, start, words };
  }
  return null;
}

function matchEquipmentCategory(line) {
  return findEquipmentCategory(line)?.category || '';
}

const CATEGORY_MODIFIERS = new Set([
  'OPEN', 'GAS', 'ELECTRIC', 'COMMERCIAL', 'INDUSTRIAL', 'CENTRAL', 'COOLING', 'HEATING',
  'PORTABLE', 'AUTOMATIC', 'OUTDOOR', 'INDOOR', 'SPLIT', 'PACKAGED', 'WALK', 'REACH',
  'UNDERCOUNTER', 'COUNTERTOP', 'DOUBLE', 'SINGLE', 'CONVEYOR', 'DECK', 'PIZZA', 'NATURAL',
  'LISTED', 'COMPACT', 'HIGH', 'LOW', 'STANDARD', 'DELUXE',
]);

function brandBeforeCategory(lines) {
  for (const line of lines.slice(0, 12)) {
    const found = findEquipmentCategory(line);
    if (!found || found.start === 0) continue;
    const brandWords = found.words.slice(0, found.start);
    if (brandWords.every(w => CATEGORY_MODIFIERS.has(w))) continue;
    const candidate = brandWords.join(' ');
    if (candidate.replace(/\s/g, '').length >= 4 && isPlausibleManufacturer(candidate)) return candidate;
  }
  return null;
}

function isEquipmentCategoryLine(line) {
  return matchEquipmentCategory(line).length > 0;
}

const normalizeToken = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function isSameToken(a, b) {
  const left = normalizeToken(a);
  return left.length > 0 && left === normalizeToken(b);
}

function tokensOverlap(a, b) {
  const left = normalizeToken(a);
  const right = normalizeToken(b);
  if (left.length < 4 || right.length < 4) return isSameToken(a, b);
  return left.includes(right) || right.includes(left);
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
const COMPANY_SUFFIXES = /\b(INC|INCORPORATED|CORP|CORPORATION|COMPANY|CO|LTD|LIMITED|LLC|MFG|MANUFACTURING|GMBH|INDUSTRIES|GROUP|AG|SA|SLU|PLC)\b\.?/i;

/**
 * Scan the top of the plate for an unlabeled brand name.
 * Skips noise, disclaimers, dates, and address-like content.
 */
function inferManufacturerFromHeader(lines) {
  const cleanLines = lines.filter(l => !isNoiseLine(l));

  // Preferred pass: a line naming a company (e.g. "Pitco Frialator, Inc.").
  // Search a wider window since the brand can sit below a few noisy header
  // fragments. Trim any trailing address ("..., Inc. 552 Rt 3A" -> "..., Inc.").
  for (let i = 0; i < cleanLines.length; i++) {
    const line = cleanLines[i].trim();
    if (line.length < 3 || line.length > 60) continue;
    if (DISCLAIMER_WORDS.some(w => line.toUpperCase().includes(w))) continue;
    if (lineStartsWithAnyLabel(line)) continue;
    if (isEquipmentCategoryLine(line)) continue;
    const m = line.match(COMPANY_SUFFIXES);
    if (m) {
      const end = m.index + m[0].length;
      const candidate = cleanValue(line.slice(0, end));
      if (COMPANY_SUFFIX_ONLY.test(candidate) && i > 0) {
        const previous = cleanLines[i - 1].trim();
        const combined = `${previous} ${candidate}`;
        if (previous.split(/\s+/).length <= 3 && isPlausibleManufacturer(previous) && isPlausibleManufacturer(combined)) {
          return combined;
        }
        continue;
      }
      if (candidate.length >= 3 && isPlausibleManufacturer(candidate)) return candidate;
    }
  }

  const brand = brandBeforeCategory(cleanLines);
  if (brand) return brand;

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
    if (lineStartsWithAnyLabel(line) || CODE_LIKE_TOKEN.test(line)) break;
    if (isEquipmentCategoryLine(line)) continue;
    // A merged multi-field row may carry a label further along (e.g.
    // "Allegiance 14 MFR DATE 03/2004") — trim at that point rather than
    // returning the whole row as the manufacturer name.
    const truncated = cleanValue(truncateAtNextLabel(line));
    const candidate = truncated.length >= 3 ? truncated : line;
    if (isPlausibleManufacturer(candidate)) return stripLogoGlyph(candidate);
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
          const value = firstValidFieldValue(field.key, cleanValue(raw)) ||
            (field.key === 'model' ? inlineLetterModel(raw) : '');
          if (value.length > 0 && value.length < 80) {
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
          if (isNoiseLine(cand) || lineContainsAnyLabel(cand) || FOREIGN_LABEL_LINE.test(cand.trim())) continue;
          if (field.key === 'serialNumber' && ADDRESS_LIKE.test(cand)) continue;
          const candidate = firstValidFieldValue(field.key, cleanValue(cand.trim()));
          if (candidate.length > 0 && candidate.length < 80 && validateValue(field.key, candidate)) {
            result[field.key] = candidate;
            filled = true;
            break;
          }
          if (field.key === 'manufacturerName') break;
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
    if (key === 'serialNumber') {
      const globalPattern = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`);
      for (const m of rawText.matchAll(globalPattern)) {
        const val = stripSerialLabelPrefix(cleanValue(m[1]));
        if (validateValue(key, val) && !tokensOverlap(val, fields.model)) {
          fields[key] = val;
          break;
        }
      }
      continue;
    }
    const m = rawText.match(pattern);
    if (m) {
      const val = cleanValue(m[1]);
      if (validateValue(key, val)) fields[key] = val;
    }
  }

  if (!fields.serialNumber) {
    const modelKey = (fields.model || '').toUpperCase();
    const tokens = rawText.toUpperCase().match(/\b\d[A-Z0-9]{7,19}\b/g) || [];
    const serial = tokens.find(token =>
      /[A-Z]/.test(token) &&
      token !== modelKey &&
      !(modelKey && modelKey.includes(token)) &&
      validateValue('serialNumber', token),
    );
    if (serial) fields.serialNumber = serial;
  }
}

export const UNKNOWN_PLACEHOLDER = 'Unknown';

// Loosened model guess — any alphanumeric token that mixes letters and
// digits, which is the common shape of a model/part number.
function looseModelGuess(rawText, serialNumber) {
  const tokens = rawText.match(/\b[A-Z0-9][A-Z0-9\-\/]{2,14}\b/gi) || [];
  for (const token of tokens) {
    if (/\d/.test(token) && /[A-Za-z]/.test(token) && !lineStartsWithAnyLabel(token) && !isJunk(token) &&
        !isSameToken(token, serialNumber)) {
      return normalizeCodeCase(token);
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
    if (!isUsableAlias(fieldKey, alias)) return false;
    const k = `${fieldKey}|${alias}`;
    if (!seen.has(k)) { seen.add(k); out.push({ fieldKey, alias }); }
    return true;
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
        if (okLabel(a, needle) && add(fieldKey, a)) { done = true; break; }
      }
      // 2) Value at line start -> label is the nearest previous non-empty line
      //    (the common stacked layout: "MODEL NO." over "21CGA5"). Only trust
      //    it as a bare label if it has no digits of its own — a line with
      //    digits is already a labeled value (e.g. a date), not a waiting label.
      if (fieldKey === 'manufacturerName') continue;
      for (let j = i - 1; j >= 0 && j >= i - 3; j--) {
        if (!lines[j].trim()) continue;
        if (!/\d/.test(lines[j])) {
          const a = toLabel(lines[j]);
          if (okLabel(a, needle) && add(fieldKey, a)) { done = true; }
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
const FIELD_ALIAS_KEYWORDS = {
  manufacturerName: ['MFG', 'MFR', 'MANUF', 'MADE', 'BRAND', 'BUILT'],
  model: ['MOD', 'M/N', 'PART', 'CAT', 'P/N', 'ITEM'],
  serialNumber: ['SER', 'S/N', 'SN', 'NO', 'MATRICULE'],
  manufactureDate: ['DATE', 'DT', 'MFD', 'YEAR'],
  volts: ['VOLT', 'VAC', 'VDC'],
  capacity: ['CAPACITY', 'BTU', 'CHARGE', 'REFRIG', 'AMP', 'HP', 'KW', 'WATT', 'OUTPUT', 'LOAD', 'GVW', 'GAWR'],
};

const SERIAL_ALIAS_FOREIGN_WORDS = /\b(?:MODEL|MOD|CAT|PART|P\/N|M\/N)\b/;

function isUsableAlias(fieldKey, alias) {
  const upper = String(alias || '').toUpperCase().trim().replace(/\bN0\b/g, 'NO');
  if (upper.length < 2 || upper.length > 24 || /\d/.test(upper)) return false;
  if (fieldKey === 'serialNumber' && SERIAL_ALIAS_FOREIGN_WORDS.test(upper)) return false;
  const words = upper.replace(/[^A-Z\s]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 3) return false;
  if (words.some(w => MANUFACTURER_STANDARD_BODIES.has(w) || isFuzzyStandardBody(w))) return false;
  const keywords = FIELD_ALIAS_KEYWORDS[fieldKey];
  return !keywords || keywords.some(k => upper.includes(k));
}

function withAliases(patterns, aliasesByField) {
  if (!aliasesByField || Object.keys(aliasesByField).length === 0) return patterns;
  return patterns.map(field => {
    const extra = (aliasesByField[field.key] || []).filter(a => isUsableAlias(field.key, a));
    if (extra.length === 0) return field;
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

  const lines = rawText.split('\n').map(l => canonicalizeLabelWords(l.trim())).filter(Boolean);
  const upperText = rawText.toUpperCase();

  const type = classifyType(upperText);
  const patterns = withAliases(FIELD_PATTERNS_BY_TYPE[type], aliasesByField);

  const fields = extractWithPatterns(lines, patterns);
  applyRegexFallbacks(lines.join('\n'), fields);

  if (!fields.manufacturerName) {
    const inferred = inferManufacturerFromHeader(lines);
    if (inferred) fields.manufacturerName = inferred;
  }

  if (fields.serialNumber && fields.model && tokensOverlap(fields.serialNumber, fields.model)) {
    delete fields.serialNumber;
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

  if (!result.fields.manufacturerName) {
    result.fields.manufacturerName = UNKNOWN_PLACEHOLDER;
  }
  if (!result.fields.model) {
    result.fields.model = looseModelGuess(rawText || '', result.fields.serialNumber) || UNKNOWN_PLACEHOLDER;
  }

  return { ...result, isValid: true };
}

const GENERIC_TYPE_WORDS = new Set([
  'GAS', 'ELECTRIC', 'ELEC', 'UNIT', 'UNITS', 'OTHER', 'MISC', 'GENERAL', 'EQUIPMENT',
  'SYSTEM', 'TYPE', 'THE', 'AND', 'WITH', 'FOR', 'NEW', 'OLD', 'SMALL', 'LARGE',
]);

const normalizePhrase = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();

const GENERIC_MANUFACTURER_WORDS = new Set([
  'INC', 'CORP', 'CORPORATION', 'COMPANY', 'LTD', 'LIMITED', 'LLC', 'MFG', 'MANUFACTURING',
  'INDUSTRIES', 'INTERNATIONAL', 'GROUP', 'PRODUCTS', 'SYSTEMS', 'USA', 'THE', 'AND',
  'NSF', 'LISTED', 'CERTIFIED', 'MADE', 'ASSEMBLED', 'MOD', 'MODEL', 'SERIAL', 'MFR', 'DATE',
  'VOLTS', 'VOLT', 'AMPS', 'PHASE', 'TYPE', 'DOOR', 'LOCK', 'SAFE', 'SUPPLY', 'SERVICE',
  'AIR', 'UNIT', 'ELECTRIC', 'GAS', 'POWER', 'CONTROLS', 'EQUIPMENT',
]);

export function detectEquipmentCategory(rawText) {
  const lines = (rawText || '').split('\n').map(l => l.trim()).filter(l => l && !isNoiseLine(l));
  let singleWordFallback = '';
  for (let i = 0; i < Math.min(lines.length, 12); i++) {
    if (lineStartsWithAnyLabel(lines[i])) continue;
    const category = matchEquipmentCategory(lines[i]);
    if (!category) continue;
    if (category.includes(' ')) return category;
    if (i < 3 && !singleWordFallback) singleWordFallback = category;
  }
  return singleWordFallback;
}

function matchCatalogInText(rawText, items, { codeKey, descriptionKey, genericWords, includeCode, allowScattered, fuzzyGenericOnly }) {
  const normalizedText = normalizePhrase(rawText);
  if (!normalizedText || !Array.isArray(items) || items.length === 0) return '';

  const textWordList = normalizedText.split(' ');
  const textWords = new Set(textWordList);
  let best = null;
  let bestScore = 0;

  for (const item of items) {
    const code = item?.[codeKey];
    if (!code) continue;
    const candidates = includeCode ? [item?.[descriptionKey], code] : [item?.[descriptionKey]];
    for (const candidate of candidates) {
      const phrase = normalizePhrase(candidate);
      if (phrase.length < 3) continue;
      const words = phrase.split(' ').filter(w => w.length >= 3);
      const specificWords = words.filter(w => !genericWords.has(w) && /[A-Z]{3}/.test(w));
      if (specificWords.length === 0) continue;

      let score = 0;
      const canFuzzy = fuzzyGenericOnly ? w => genericWords.has(w) : undefined;
      if (phraseInWords(textWordList, phrase, canFuzzy)) {
        score = 1000 + phrase.length;
      } else if (allowScattered && words.every(w => textWords.has(w))) {
        score = 100 * words.length + phrase.length;
      }
      if (score > bestScore) {
        bestScore = score;
        best = code;
      }
    }
  }

  return best || '';
}

export function inferEquipmentTypeFromText(rawText, equipTypes = []) {
  return matchCatalogInText(rawText, equipTypes, {
    codeKey: 'equipment_code',
    descriptionKey: 'equipment_description',
    genericWords: GENERIC_TYPE_WORDS,
    includeCode: true,
    allowScattered: true,
  });
}

export function inferManufacturerFromText(rawText, manufacturers = []) {
  return matchCatalogInText(rawText, manufacturers, {
    codeKey: 'manufacturer_code',
    descriptionKey: 'manufacturer_description',
    genericWords: GENERIC_MANUFACTURER_WORDS,
    includeCode: false,
    allowScattered: false,
    fuzzyGenericOnly: true,
  });
}

// ── Additional fields (offline) ──────────────────────────────────────────────
// Offline counterpart of the AI's `additionalFields`: every "LABEL value" row on
// the plate that isn't one of the main fields, keyed by its label in Title Case
// (e.g. "REFRIG. CHARGE 17OZ" -> { "Refrig Charge": "17OZ" }).

// A row whose whole label is one of these belongs to a main field, not here.
const MAIN_FIELD_LABELS = [
  ...SERIAL_LABELS, ...MODEL_LABELS, ...MANUFACTURER_LABELS_LOOSE, ...DATE_LABELS,
  'TYPE', 'EQUIPMENT TYPE', 'LOCATION', 'INSTALL DATE', 'INSTALLATION DATE', 'WARRANTY DATE', 'WARRANTY',
];
const MAX_LABEL_WORDS = 7;
const MAX_ADDITIONAL_VALUE_LENGTH = 40;

const hasDigit = token => /\d/.test(token);
// A label token: letters with label punctuation ("REFRIG.", "(USA", "ONLY)", "/").
const isLabelToken = token => /^[A-Za-z(/][A-Za-z.()#°/&'-]*:?$/.test(token) || token === '/';
// A word that starts a new label inside a merged row ("... R-404A PHASE 1").
const isLabelStartWord = token => /^[A-Za-z]{4,}[.:]?$/.test(token);

const normalizedAlnum = value => String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function labelToKey(label) {
  return label
    .split(/[^A-Za-z0-9#%°]+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function isMainFieldLabel(label) {
  const bare = label.replace(/[\s.:#]+$/, '');
  return MAIN_FIELD_LABELS.some(main => {
    const m = findLabelMatch(bare, main);
    return m && m.index === 0 && m.length === bare.length;
  });
}

function isUsableLabel(label) {
  const words = label.toUpperCase().split(/[^A-Z]+/).filter(Boolean);
  if (words.length === 0 || words.length > MAX_LABEL_WORDS) return false;
  if (!words.some(word => word.length >= 2)) return false;
  if (words.some(word => SENTENCE_WORDS.has(word))) return false;
  return !DISCLAIMER_WORDS.some(word => label.toUpperCase().includes(word));
}

// Splits one row's tokens into [label, value] pairs: a label is a run of label
// tokens, its value runs until the next label word that is followed by a value.
function rowPairs(tokens) {
  const pairs = [];
  let i = 0;
  while (i < tokens.length) {
    const labelStart = i;
    while (i < tokens.length && isLabelToken(tokens[i]) && !hasDigit(tokens[i])) i++;
    if (i === labelStart || i === tokens.length) break;
    const label = tokens.slice(labelStart, i).join(' ');
    const valueStart = i;
    i++;
    while (i < tokens.length) {
      if (isLabelStartWord(tokens[i])) {
        let j = i;
        while (j < tokens.length && isLabelToken(tokens[j]) && !hasDigit(tokens[j])) j++;
        if (j < tokens.length && hasDigit(tokens[j])) break;
      }
      i++;
    }
    pairs.push([label, tokens.slice(valueStart, i).join(' ')]);
  }
  return pairs;
}

// A value without a digit is only trusted after an explicit "Label: value" colon;
// otherwise rows like "FORT WAYNE, INDIANA USA" would read as label + value.
function linePairs(line) {
  const colon = line.indexOf(':');
  if (colon > 0 && !hasDigit(line.slice(0, colon))) {
    return [[line.slice(0, colon), line.slice(colon + 1)]];
  }
  return rowPairs(line.split(/\s+/).filter(Boolean)).filter(([, value]) => hasDigit(value));
}

const isLabelOnlyLine = line => {
  const tokens = line.split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every(token => isLabelToken(token) && !hasDigit(token));
};

/**
 * Every labelled spec on the plate except the main fields, as { "Label": "value" }.
 * `mainFields` (the analyzer's fields) lets rows that only repeat the model,
 * serial, manufacturer or date be skipped.
 */
export function extractAdditionalFields(rawText, mainFields = {}) {
  const additionalFields = {};
  if (!rawText?.trim()) return additionalFields;

  const mainValues = ['model', 'serialNumber', 'manufacturerName', 'manufactureDate']
    .map(key => normalizedAlnum(mainFields?.[key]))
    .filter(value => value.length >= 4);
  const repeatsMainField = value => {
    const normalized = normalizedAlnum(value);
    return mainValues.some(main => normalized.includes(main));
  };

  const lines = rawText.split('\n').map(l => l.trim()).filter(l => l && !isNoiseLine(l));
  for (let index = 0; index < lines.length; index++) {
    let pairs = linePairs(lines[index]);
    // Stacked layout: a label-only row with its value on the next row.
    if (pairs.length === 0 && isLabelOnlyLine(lines[index]) && hasDigit(lines[index + 1]?.split(/\s+/)[0] ?? '')) {
      pairs = [[lines[index], lines[index + 1]]];
      index++;
    }
    for (const [rawLabel, rawValue] of pairs) {
      const label = rawLabel.trim();
      const value = cleanValue(rawValue).replace(/\s+/g, ' ');
      if (!value || value.length > MAX_ADDITIONAL_VALUE_LENGTH) continue;
      if (!isUsableLabel(label) || isMainFieldLabel(label) || repeatsMainField(value)) continue;
      const key = labelToKey(label);
      if (key && !(key in additionalFields)) additionalFields[key] = value;
    }
  }

  // Voltage the analyzer found without a label (e.g. "115VAC 60HZ").
  if (mainFields?.volts && !Object.keys(additionalFields).some(key => /VOLT/i.test(key))) {
    additionalFields.Volts = mainFields.volts;
  }
  return additionalFields;
}
