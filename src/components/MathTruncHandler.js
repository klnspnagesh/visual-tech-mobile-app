import {Platform} from 'react-native';
export const MathTruncHandler = value =>
  !isNaN(value) && isFinite(value) && Platform.OS === 'ios'
    ? Math.trunc(value)
    : value;


export const MathTruncStringHandler = value => {
  if (value === null || value === undefined || value === "") return value;

  const num = Number(value);
  if (Number.isNaN(num) || !Number.isFinite(num)) return value;

  return Platform.OS === "ios" ? Math.trunc(num) : value;
};

// Numeric ids become numbers (what the APIs expect); an offline-created uuid id is kept as
// is — Number() would turn it into NaN, which SQLite stores as NULL and JSON as null.
export const numericIdOrRaw = value => {
  if (value === null || value === undefined || value === '') return value;
  const num = Number(value);
  return Number.isFinite(num) ? num : value;
};

// iOS binds JS numbers as doubles, so downloaded ids land in TEXT columns as
// '84560.0' while offline code passes '84560'. Use with `col IN (?, ?)` to match
// either spelling. UUID ids pass through unchanged.
export const idVariants = value => {
  if (value === null || value === undefined || value === '') return [null, null];
  const base = String(value).replace(/\.0+$/, '');
  return [base, `${base}.0`];
};

