// Copies electrical ratings read off a dataplate scan (Volts / Amps / Capacity)
// into the equipment's additional fields whose label names that rating.

// Scan value -> label words that identify a matching additional field.
// Labels are matched on whole words, so "AMP" never matches "CLAMP".
const SCAN_FIELD_LABELS = [
  { keys: ['Volts', 'volts'], labels: ['VOLT', 'VOLTS', 'VOLTAGE', 'VAC', 'VDC'] },
  { keys: ['Amps', 'amps'], labels: ['AMP', 'AMPS', 'AMPERAGE', 'FLA', 'RLA', 'CURRENT'] },
  {
    keys: ['Capacity', 'capacity'],
    labels: ['CAPACITY', 'KW', 'BTU', 'TON', 'TONS', 'TONNAGE', 'HP', 'HORSEPOWER', 'OUTPUT'],
  },
];

// Control types that hold free text or a number; dates and dropdowns are skipped.
const TEXT_CONTROL_TYPES = ['Character', 'Numeric', 'integer'];

const labelWords = name =>
  String(name ?? '')
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);

const readScanValue = (scanResult, keys) => {
  for (const key of keys) {
    const value = String(scanResult?.[key] ?? '').trim();
    if (value) return value;
  }
  return '';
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
  if (!Array.isArray(fields) || !scanResult) return { fields, filledIds };

  const scanned = SCAN_FIELD_LABELS.map(({ keys, labels }) => ({
    labels,
    value: readScanValue(scanResult, keys),
  })).filter(entry => entry.value);
  if (scanned.length === 0) return { fields, filledIds };

  const updated = fields.map(field => {
    if (!field?.additional || !TEXT_CONTROL_TYPES.includes(field?.control_type)) return field;
    if (!isFillable(field)) return field;

    const words = labelWords(field?.name);
    const match = scanned.find(entry => entry.labels.some(label => words.includes(label)));
    if (!match) return field;

    const maxLength = field?.characterlength ? parseInt(field.characterlength, 10) : 100;
    const value = valueForControl(match.value, field.control_type).slice(0, maxLength);
    if (!value) return field;

    filledIds.push(field.field_id);
    return { ...field, value };
  });

  return { fields: updated, filledIds };
};
