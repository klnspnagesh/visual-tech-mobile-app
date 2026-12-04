// Schedule break length. It is picked on the same clock picker as Start / End
// (24-hour, so 01:30 reads as 1 hour 30 minutes), and stored as the same
// free-text label the web writes ("1h", "30m", "1h 30m"), so both apps can read
// each other's values.

// The longest break the 24-hour clock can show.
export const BREAK_MAX_MINUTES = 23 * 60 + 59;

const HOURS_PART = /(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)(?![a-z])/;
const MINUTES_PART = /(\d+)\s*(?:m|min|mins|minute|minutes)(?![a-z])/;
const CLOCK_FORMAT = /^(\d{1,2}):(\d{2})$/;
const BARE_NUMBER = /^\d+$/;

/**
 * A stored break label -> total minutes. null for an empty value or one that
 * can't be read (typed free text from before the picker, e.g. "lunch").
 * Accepts "1h", "30m", "1h 30m", "1 hr 15 mins", "1.5h", "01:30", and a bare
 * number as minutes ("45"), since the field is breakMinutes.
 */
export const parseBreakDuration = value => {
  const text = String(value ?? '').trim().toLowerCase();
  if (!text) return null;

  const clock = CLOCK_FORMAT.exec(text);
  if (clock) return parseInt(clock[1], 10) * 60 + parseInt(clock[2], 10);

  if (BARE_NUMBER.test(text)) return parseInt(text, 10);

  const hours = HOURS_PART.exec(text);
  const minutes = MINUTES_PART.exec(text);
  if (!hours && !minutes) return null;
  return Math.round((hours ? parseFloat(hours[1]) * 60 : 0) + (minutes ? parseInt(minutes[1], 10) : 0));
};

/** Total minutes -> the stored label: "1h", "30m", "1h 30m"; "" for none. */
export const formatBreakDuration = totalMinutes => {
  const total = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  if (minutes) return `${minutes}m`;
  return '';
};

/**
 * A stored break label -> the Date the clock picker opens on: 1h 30m opens at
 * 01:30. 00:00 for an empty or unreadable value; capped at 23:59.
 */
export const breakDurationToDate = value => {
  const total = Math.min(parseBreakDuration(value) ?? 0, BREAK_MAX_MINUTES);
  const date = new Date();
  date.setHours(Math.floor(total / 60), total % 60, 0, 0);
  return date;
};

/** The picked clock time -> the stored label: 01:30 -> "1h 30m", 00:00 -> "". */
export const breakDurationFromDate = date =>
  formatBreakDuration(date.getHours() * 60 + date.getMinutes());
