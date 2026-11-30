// Time range presets for All Logs, ported from web's activity_log_range.js so
// both apps ask VTAPI for the same window. The API defaults to the last 24
// hours when no `from` is sent, but the screen always sends one so what the
// chip says and what the server filters by can never drift apart.

export const RANGE_PRESETS = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};

// A custom range with no From date ("Any date") reaches back to the start of
// the log; without a `from` VTAPI would answer with the last 24 hours only.
export const ALL_TIME_FROM = new Date(0).toISOString();

// { from, to } as ISO strings for the API. A preset ends "now" (no `to`, so
// changes keep showing up). A custom range covers whole local days: from the
// start of `customFrom` to the end of `customTo` (both 'YYYY-MM-DD'); a blank
// From means the start of the log, a blank To means now.
export const rangeParams = (preset, {customFrom, customTo} = {}, now = Date.now()) => {
  if (preset === 'custom') {
    // OLD: const params = {}; - a blank From sent no `from`, so VTAPI fell back
    // to the last 24 hours while the chip said "Any date".
    // if (customFrom) params.from = new Date(`${customFrom}T00:00:00`).toISOString();
    const params = {
      from: customFrom ? new Date(`${customFrom}T00:00:00`).toISOString() : ALL_TIME_FROM,
    };
    if (customTo) params.to = new Date(`${customTo}T23:59:59.999`).toISOString();
    return params;
  }
  const span = RANGE_PRESETS[preset] ?? RANGE_PRESETS['24h'];
  return {from: new Date(now - span).toISOString()};
};

// A custom range whose start is after its end; the screen says so instead of
// asking the API (which would answer 422).
export const isInvertedRange = ({customFrom, customTo} = {}) =>
  Boolean(customFrom && customTo && customFrom > customTo);
