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

// Labels sorted longest-first per field so "MODEL NO" matches before "MODEL"
const FIELD_PATTERNS_BY_TYPE = {
  [DATAPLATE_TYPE.VEHICLE]: [
    { key: 'manufacturerName', labels: ['MANUFACTURED BY', 'FABRIQUE PAR', 'MANUFACTURER', 'MFG BY', 'BRAND'] },
    { key: 'model',            labels: ['MODEL NUMBER', 'MODEL NO', 'MOD NO', 'MODEL'] },
    { key: 'serialNumber',     labels: ['SERIAL NUMBER', 'SERIAL NO', 'SER. NO', 'S/N', 'VIN'] },
    { key: 'manufactureDate',  labels: ['DATE OF MANUFACTURE', 'MFG DATE', 'DATE MFG', 'MFD DATE'] },
    { key: 'capacity',         labels: ['GROSS VEHICLE WEIGHT', 'GAWR FRONT', 'GAWR REAR', 'GVWR', 'GVW'] },
  ],
  [DATAPLATE_TYPE.FOOD_SERVICE]: [
    { key: 'manufacturerName', labels: ['MANUFACTURED BY', 'MANUFACTURER', 'MFG BY', 'BRAND'] },
    { key: 'model',            labels: ['MODEL NUMBER', 'MODEL NO', 'MODEL#', 'MODEL'] },
    { key: 'serialNumber',     labels: ['SERIAL NUMBER', 'SERIAL NO', 'SER. NO', 'SERIAL#', 'SERIAL', 'S/N', 'SN'] },
    { key: 'capacity',         labels: ['INPUT BTU', 'BTU/HR', 'RATED CAPACITY', 'BTU', 'OUTPUT', 'LOAD'] },
    { key: 'volts',            labels: ['SUPPLY VOLTAGE', 'VOLTAGE', 'VOLTS', 'VOLT'] },
    { key: 'manufactureDate',  labels: ['MANUFACTURE DATE', 'MFG DATE', 'DATE MFG', 'MFD DATE'] },
  ],
  [DATAPLATE_TYPE.REFRIGERATION]: [
    { key: 'manufacturerName', labels: ['MANUFACTURED BY', 'MANUFACTURER', 'MFG BY', 'BRAND'] },
    { key: 'model',            labels: ['MODEL NUMBER', 'MODEL NO', 'ITEM NO', 'MODEL'] },
    { key: 'serialNumber',     labels: ['SERIAL NUMBER', 'SERIAL NO', 'SER. NO', 'SERIAL', 'S/N', 'SN'] },
    { key: 'manufactureDate',  labels: ['MANUFACTURE DATE', 'MFG DATE', 'DATE MFG', 'MFD DATE'] },
    { key: 'volts',            labels: ['RATED VOLTAGE', 'SUPPLY VOLTAGE', 'VOLTAGE', 'VOLTS'] },
    { key: 'capacity',         labels: ['FULL LOAD AMPS', 'REFRIGERANT', 'CHARGE', 'AMPS'] },
  ],
  [DATAPLATE_TYPE.ELECTRICAL]: [
    { key: 'manufacturerName', labels: ['MANUFACTURED BY', 'MANUFACTURER', 'MFG BY', 'BRAND'] },
    { key: 'model',            labels: ['MODEL NUMBER', 'MODEL NO', 'MODEL', 'MOD'] },
    { key: 'serialNumber',     labels: ['SERIAL NUMBER', 'SERIAL NO', 'SER. NO', 'S/N', 'SN'] },
    { key: 'volts',            labels: ['RATED VOLTAGE', 'SUPPLY VOLTAGE', 'VOLTAGE', 'VOLTS'] },
    { key: 'capacity',         labels: ['RATED CURRENT', 'AMPERES', 'WATTS', 'AMPS', 'HP', 'KW'] },
    { key: 'manufactureDate',  labels: ['MANUFACTURE DATE', 'MFG DATE', 'DATE MFG', 'MFD DATE'] },
  ],
  [DATAPLATE_TYPE.UNKNOWN]: [
    { key: 'manufacturerName', labels: ['MANUFACTURED BY', 'MANUFACTURER', 'MFG BY', 'MADE BY', 'BRAND', 'MANUF', 'MFR', 'MFG'] },
    { key: 'model',            labels: ['MODEL NUMBER', 'MODEL NO', 'MODEL#', 'MOD NO', 'MOD.', 'MODEL'] },
    { key: 'serialNumber',     labels: ['SERIAL NUMBER', 'SERIAL NO', 'SER. NO', 'SERIAL#', 'SER NO', 'S/N', 'SN'] },
    { key: 'volts',            labels: ['SUPPLY VOLTAGE', 'RATED VOLTAGE', 'POWER SUPPLY', 'VOLTAGE', 'VOLTS', 'VOLT'] },
    { key: 'capacity',         labels: ['COOLING CAPACITY', 'HEATING CAPACITY', 'RATED CAPACITY', 'TOTAL CAPACITY', 'CAPACITY', 'OUTPUT'] },
    { key: 'manufactureDate',  labels: ['DATE OF MANUFACTURE', 'MANUFACTURE DATE', 'MFG DATE', 'DATE MFG', 'PROD DATE', 'MFD DATE', 'MFD'] },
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
  // mfg date must contain a 4-digit year
  manufactureDate: v => /\b\d{4}\b/.test(v),
  // model must have a digit, not just common words
  model:           v => /\d/.test(v) && v.split(/\s+/).length <= 4,
};

// Common words that can never be valid field values on their own
const JUNK_VALUES = new Set(['NO', 'YES', 'N/A', 'NA', 'SEE', 'FOR', 'THE', 'AND', 'OR',
  'TYPE', 'DATE', 'NONE', 'UNKNOWN', 'N', 'A', 'BY', 'IN', 'OF', 'AT']);

const REGEX_FALLBACKS = [
  { key: 'serialNumber',    pattern: /\bS\/N[\s:]*([A-Z0-9][A-Z0-9\-]{4,20})/i },
  { key: 'volts',           pattern: /\b(\d{2,3}(?:[/\-]\d{2,3})?\s*V(?:AC|DC)?(?:[\s]*\d{2,3}\s*Hz)?)\b/i },
  { key: 'capacity',        pattern: /\b(\d+(?:[,.]\d+)?\s*(?:BTU(?:\/HR)?|TON(?:S)?|HP|KW|KCAL(?:\/HR)?))\b/i },
  { key: 'manufactureDate', pattern: /\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{4}|\d{4}-\d{2}|(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\.?\s+\d{4})\b/i },
  { key: 'serialNumber',    pattern: /\b([A-Z][A-Z0-9]{2}\d{3,}[A-Z0-9]*)\b/ },
];

// Inline voltage: "115 V~" where number precedes the unit
const INLINE_VOLT_PATTERN = /\b(\d{2,3}(?:[/\-]\d{2,3})?)\s*V[~\s]/i;

const MIN_VALID_FIELDS = 2;
const MIN_CONFIDENCE   = 0.25;

const DISCLAIMER_WORDS = [
  'THIS', 'PRODUCT', 'COVERED', 'PATENT', 'CERTIFIED', 'STANDARDS',
  'PRESCRIBED', 'REGULATION', 'APPLICABLE', 'CONFORMES', 'WARNING',
  'CAUTION', 'NOTE', 'ASSEMBLED', 'MADE IN', 'DISTRIBUTED', 'CONFORMS',
  'VIGUEUR', 'INFORMATION', 'SUITABLE', 'INTENDED', 'INSTALLATION',
];

// ── Utility helpers ───────────────────────────────────────────────────────────

function isNoiseLine(line) {
  if (!line || line.length === 0) return true;
  const alnum = (line.match(/[A-Z0-9]/gi) || []).length;
  return alnum / line.length < 0.35;
}

function cleanValue(raw) {
  // Strip leading/trailing brackets, pipes, punctuation OCR artifacts
  return raw.replace(/^[\s\[\]|:=\-./]+/, '').replace(/[\s\[\]|:=\-.]+$/, '').trim();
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

function truncateAtNextLabel(raw, rawUpper) {
  let cutIdx = raw.length;
  for (const label of ALL_LABELS) {
    const idx = rawUpper.indexOf(label);
    if (idx > 1 && idx < cutIdx) cutIdx = idx;
  }
  return raw.substring(0, cutIdx).replace(/[\s:=\-./|[\]]+$/, '').trim();
}

function lineIsLabelOnly(line, patterns) {
  const upper = line.toUpperCase().trim();
  return patterns.some(field =>
    field.labels.some(label => {
      if (!upper.startsWith(label)) return false;
      const rest = upper.slice(label.length).replace(/^[\s:=\-./]+/, '');
      return rest.length === 0;
    }),
  );
}

/**
 * Returns true if the line begins with ANY known label across all types.
 * Used in look-ahead to avoid treating another field's label+value as a value for the current field.
 */
function lineStartsWithAnyLabel(line) {
  const upper = line.toUpperCase().trim();
  return ALL_LABELS.some(label => {
    if (!upper.startsWith(label)) return false;
    const charAfter = upper[label.length];
    return !charAfter || !/[A-Z0-9]/.test(charAfter);
  });
}

function isDateLike(line) {
  return /\d{4}[-\/]\d{2}/.test(line) || /\[\s*\d/.test(line);
}

/**
 * Scan first few lines for unlabeled brand name.
 * Skips noise, disclaimers, dates, and address-like content.
 */
function inferManufacturerFromHeader(lines) {
  const cleanLines = lines.filter(l => !isNoiseLine(l));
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
    return line;
  }
  return null;
}

function extractWithPatterns(lines, patterns) {
  const result = {};
  const cleanLines = lines.filter(l => !isNoiseLine(l));

  for (let i = 0; i < cleanLines.length; i++) {
    const line = cleanLines[i];
    const upper = line.toUpperCase();

    for (const field of patterns) {
      if (result[field.key]) continue;

      // Labels already sorted longest-first in FIELD_PATTERNS_BY_TYPE
      for (const label of field.labels) {
        const idx = upper.indexOf(label);
        if (idx === -1) continue;

        // Avoid partial-word matches
        const charBefore = upper[idx - 1];
        if (charBefore && /[A-Z0-9]/.test(charBefore)) continue;
        const charAfter = upper[idx + label.length];
        if (charAfter && /[A-Z0-9]/.test(charAfter)) continue;

        const afterLabel = line.substring(idx + label.length).replace(/^[\s:=\-./|[\]]+/, '');
        const afterUpper = afterLabel.toUpperCase();

        if (afterLabel.trim().length > 0) {
          const raw = truncateAtNextLabel(afterLabel, afterUpper);
          const value = cleanValue(raw);
          if (value.length > 0 && value.length < 80 && validateValue(field.key, value)) {
            result[field.key] = value;
            break;
          }
        }

        // Look ahead — value on next non-noise, non-label line
        const nextLine = cleanLines.slice(i + 1).find(l => l.trim().length > 0);
        if (nextLine && !lineStartsWithAnyLabel(nextLine) && !isNoiseLine(nextLine)) {
          const candidate = cleanValue(nextLine.trim());
          if (candidate.length > 0 && candidate.length < 80 && validateValue(field.key, candidate)) {
            result[field.key] = candidate;
            break;
          }
        }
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

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Analyze OCR text from a dataplate image.
 *
 * Handles varied layouts: same-line label+value, value on next line,
 * multi-field single lines, unlabeled brand headers, noisy reflective surfaces.
 *
 * @param {string} rawText - OCR output from ML Kit / Tesseract
 * @returns {{ type: string, fields: object, confidence: number, isValid: boolean }}
 */
export function analyzeDataplate(rawText) {
  if (!rawText?.trim()) {
    return { type: DATAPLATE_TYPE.UNKNOWN, fields: {}, confidence: 0, isValid: false };
  }

  const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);
  const upperText = rawText.toUpperCase();

  const type = classifyType(upperText);
  const patterns = FIELD_PATTERNS_BY_TYPE[type];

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
