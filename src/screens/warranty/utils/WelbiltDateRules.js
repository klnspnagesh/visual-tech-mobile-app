// Welbilt's claim wizard stops on an out-of-order or future date, so these
// are checked before the claim is posted. Ported from VTWeb's
// welbilt_date_rules.js; mobile stores dates as yyyy-mm-dd strings, which
// compare correctly as plain strings.

// Service dates, in the order they must happen (each on or after the one before it).
export const WELBILT_SERVICE_DATES = [
  { key: 'failureDate', label: 'Failure Date' },
  { key: 'phoneCallMadeToServicer', label: 'Phone Call Made to Servicer' },
  { key: 'phoneCallReceivedReturned', label: 'Phone Call Received/Returned' },
  { key: 'dateServiceRequested', label: 'Date Service Requested' },
  { key: 'servicerArrivedOnSite', label: 'Servicer Arrived on Site' },
  { key: 'repairCompleted', label: 'Repair Completed' },
];

// Every Welbilt date field, for the "not in the future" check.
export const WELBILT_DATE_KEYS = [
  ...WELBILT_SERVICE_DATES.map(d => d.key),
  'purchaseDate',
  'installDate',
  'invoiceDate',
];

const pad = n => String(n).padStart(2, '0');
const dateToDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const toDayKey = value => {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(String(value || '').trim());
  return match ? match[1] : '';
};

// Welbilt checks dates in US Pacific time, so "today" is the Pacific day.
// Falls back to the device's own day if the JS engine can't format the zone.
export const welbiltToday = () => {
  try {
    const us = new Date().toLocaleDateString('en-US', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(us);
    if (match) return `${match[3]}-${match[1]}-${match[2]}`;
  } catch (_) {}
  return dateToDay(new Date());
};

// For each service date, the latest of the dates it must not be earlier than.
const earliestDays = days => {
  const earliest = {};
  WELBILT_SERVICE_DATES.forEach(({ key }, i) => {
    if (i === 0) return;
    const before = [WELBILT_SERVICE_DATES[i - 1]];
    if (key === 'repairCompleted') before.push(WELBILT_SERVICE_DATES[0]);
    const filled = before.filter(b => days[b.key]);
    if (filled.length === 0) return;
    const day = filled.map(b => days[b.key]).sort().pop();
    earliest[key] = { day, labels: filled.map(b => b.label) };
  });
  return earliest;
};

// { [fieldKey]: message } for every date that Welbilt would reject.
export const getWelbiltDateErrors = (values, today = welbiltToday()) => {
  const days = Object.fromEntries(WELBILT_DATE_KEYS.map(k => [k, toDayKey(values?.[k])]));
  const errors = {};

  WELBILT_DATE_KEYS.forEach(key => {
    if (days[key] && days[key] > today) {
      errors[key] = `Future dates are not allowed. Please select a date on or before ${today}.`;
    }
  });

  // Equipment is installed on or after the day it was bought.
  if (!errors.installDate && days.purchaseDate && days.installDate && days.installDate < days.purchaseDate) {
    errors.installDate = `Install Date cannot be earlier than Purchase Date. Please select a date on or after ${days.purchaseDate}.`;
  }

  // The invoice is raised once the repair is done.
  if (!errors.invoiceDate && days.repairCompleted && days.invoiceDate && days.invoiceDate < days.repairCompleted) {
    errors.invoiceDate = `Invoice Date cannot be earlier than Repair Completed. Please select a date on or after ${days.repairCompleted}.`;
  }

  // A Replacement Part claim sends Install Date as the replacement part's
  // install date, which Welbilt wants on or after the Failure Date.
  if (
    isReplacementPartClaim(values) &&
    !errors.installDate &&
    days.failureDate &&
    days.installDate &&
    days.installDate < days.failureDate
  ) {
    errors.installDate = `For a Replacement Part claim, Install Date cannot be earlier than Failure Date. Please select a date on or after ${days.failureDate}.`;
  }

  const [failure, callMade] = WELBILT_SERVICE_DATES;
  if (
    !errors.failureDate &&
    days.failureDate &&
    days.phoneCallMadeToServicer &&
    days.failureDate > days.phoneCallMadeToServicer
  ) {
    errors.failureDate = `${failure.label} cannot be after ${callMade.label}. Please select a date on or before ${days.phoneCallMadeToServicer}.`;
  }

  const earliest = earliestDays(days);
  WELBILT_SERVICE_DATES.forEach(({ key, label }) => {
    const min = earliest[key];
    if (errors[key] || !days[key] || !min || days[key] >= min.day) return;
    // Name only the dates this one is actually earlier than.
    const broken = WELBILT_SERVICE_DATES.filter(
      d => min.labels.includes(d.label) && days[d.key] > days[key],
    ).map(d => d.label);
    errors[key] = `${label} cannot be earlier than ${broken.join(' or ')}. Please select a date on or after ${min.day}.`;
  });

  return errors;
};

export const isReplacementPartClaim = values =>
  String(values?.claimType || '').trim().toLowerCase() === 'replacement part';

// A Repair Completed later than Servicer Arrived on Site is a delay Welbilt
// wants a Reason for Delay of Service for.
const WELBILT_DELAY_STEPS = [['servicerArrivedOnSite', 'repairCompleted']];

const dayDiff = (from, to) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

// Each late step as "<later> is N day(s) after <earlier>.", for the prompt.
export const getWelbiltServiceDelays = values => {
  const label = key => WELBILT_SERVICE_DATES.find(d => d.key === key)?.label || key;
  return WELBILT_DELAY_STEPS.flatMap(([fromKey, toKey]) => {
    const from = toDayKey(values?.[fromKey]);
    const to = toDayKey(values?.[toKey]);
    const days = from && to ? dayDiff(from, to) : 0;
    return days > 0 ? [`${label(toKey)} is ${days} day${days === 1 ? '' : 's'} after ${label(fromKey)}.`] : [];
  });
};

export const isWelbiltServiceDelayed = values => getWelbiltServiceDelays(values).length > 0;
