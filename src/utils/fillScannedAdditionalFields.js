// Copies the specs the dataplate AI returned in `additionalFields` (e.g.
// { "Volts": "230", "Refrigeration Charge": "17 OZ" }) into the equipment's
// additional fields whose label matches or partially matches the key.

// Dates and dropdowns are skipped; every other control type renders as a text input.
const SKIPPED_CONTROL_TYPES = ['Date', 'Browse'];

const labelWords = label =>
  String(label ?? '')
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);

// Same word, abbreviation or variant: "AMP" ~ "AMPS", "REFRIG" ~ "REFRIGERATION",
// "VOLTS" ~ "VOLTAGE", "REFRIGERANT" ~ "REFRIGERATION" (shared start of 3+ letters
// covering 75% of the shorter word); "PRESSURE" !~ "PRESET".
const wordsMatch = (a, b) => {
  if (a === b) return true;
  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  if (shorter.length >= 3 && longer.startsWith(shorter)) return true;
  let common = 0;
  while (common < shorter.length && shorter[common] === longer[common]) common++;
  return common >= 3 && common >= shorter.length * 0.75;
};

const containsAllWords = (words, inWords) =>
  words.every(word => inWords.some(other => wordsMatch(word, other)));

// 0 = no match. Any shared word is a partial match ("Part Number" ~ "Article Number",
// "Protection Class" ~ "Ingress Protection"). Higher is better: exact label, then a
// label that contains all the other's words, then the closest in length, then the
// most shared words ("Fan Amps" prefers "Fan Full Load Amps" over plain "Amps").
const matchScore = (fieldWords, keyWords) => {
  if (!fieldWords.length || !keyWords.length) return 0;
  if (fieldWords.join(' ') === keyWords.join(' ')) return 3;
  const shared = fieldWords.filter(word => keyWords.some(other => wordsMatch(word, other))).length;
  if (shared === 0) return 0;
  const containsAll = containsAllWords(fieldWords, keyWords) || containsAllWords(keyWords, fieldWords);
  return (containsAll ? 1 : 0) + shared / Math.max(fieldWords.length, keyWords.length) + shared * 0.01;
};

// The best-matching value; '' when nothing matches or two different values tie
// (e.g. "Design Pressure" fits both the high side and the low side).
const findScannedValue = (fieldName, scanned) => {
  const fieldWords = labelWords(fieldName);
  let best = { score: 0, value: '' };
  let tied = false;
  for (const entry of scanned) {
    const score = matchScore(fieldWords, entry.words);
    if (score > best.score) {
      best = { score, value: entry.value };
      tied = false;
    } else if (score > 0 && score === best.score && entry.value !== best.value) {
      tied = true;
    }
  }
  return tied ? '' : best.value;
};

// Numeric fields take the first number ("15 KW" -> "15"); integer fields drop decimals.
const valueForControl = (value, controlType) => {
  if (controlType === 'Numeric') return value.match(/\d+(?:\.\d+)?/)?.[0] ?? '';
  if (controlType === 'integer') return value.match(/\d+/)?.[0] ?? '';
  return value;
};

/**
 * Returns { fields, filledIds }: a copy of `fields` with matched values
 * overwritten, and the field_ids that were filled. `isFillable(field)` decides
 * whether the current mode may write the field.
 */
export const fillScannedAdditionalFields = (fields, scanResult, isFillable = () => true) => {
  const filledIds = [];
  const scanned = Object.entries(scanResult?.additionalFields ?? {})
    .map(([key, value]) => ({ words: labelWords(key), value: String(value ?? '').trim() }))
    .filter(entry => entry.words.length && entry.value);
  if (!Array.isArray(fields) || scanned.length === 0) return { fields, filledIds };

  const updated = fields.map(field => {
    if (!field?.additional || SKIPPED_CONTROL_TYPES.includes(field?.control_type)) return field;
    if (!isFillable(field)) return field;

    const scannedValue = findScannedValue(field?.name, scanned);
    if (!scannedValue) return field;

    const maxLength = field?.characterlength ? parseInt(field.characterlength, 10) : 100;
    const value = valueForControl(scannedValue, field.control_type).slice(0, maxLength);
    if (!value) return field;

    filledIds.push(field.field_id);
    return { ...field, value };
  });

  return { fields: updated, filledIds };
};
