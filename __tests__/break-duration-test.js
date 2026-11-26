/**
 * Schedule break (Profile -> Schedule -> Break): picked on the 24-hour clock
 * picker (01:30 = 1 hour 30 minutes) and stored as the same label the web
 * writes ("1h", "30m", "1h 30m"). The picker must still open on values typed
 * before it existed.
 */
import {
  BREAK_MAX_MINUTES,
  breakDurationFromDate,
  breakDurationToDate,
  formatBreakDuration,
  parseBreakDuration,
} from '../src/screens/ProfileUser/components/utils/breakDuration';

const at = (hours, minutes) => {
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
};
const clockOf = date => [date.getHours(), date.getMinutes()];

describe('parseBreakDuration', () => {
  it('reads the labels the web and the picker write', () => {
    expect(parseBreakDuration('1h')).toBe(60);
    expect(parseBreakDuration('30m')).toBe(30);
    expect(parseBreakDuration('1h 30m')).toBe(90);
  });

  it('reads older typed variants', () => {
    expect(parseBreakDuration('1 hr 15 mins')).toBe(75);
    expect(parseBreakDuration('2 hours')).toBe(120);
    expect(parseBreakDuration('45 min')).toBe(45);
    expect(parseBreakDuration('1.5h')).toBe(90);
    expect(parseBreakDuration('90m')).toBe(90);
    expect(parseBreakDuration(' 1H30M ')).toBe(90);
    expect(parseBreakDuration('01:30')).toBe(90);
  });

  it('reads a bare number as minutes', () => {
    expect(parseBreakDuration('45')).toBe(45);
  });

  it('returns null for empty and unreadable values', () => {
    expect(parseBreakDuration('')).toBeNull();
    expect(parseBreakDuration('   ')).toBeNull();
    expect(parseBreakDuration(null)).toBeNull();
    expect(parseBreakDuration(undefined)).toBeNull();
    expect(parseBreakDuration('lunch')).toBeNull();
    expect(parseBreakDuration('-')).toBeNull();
  });
});

describe('formatBreakDuration', () => {
  it('writes hours, minutes, or both', () => {
    expect(formatBreakDuration(60)).toBe('1h');
    expect(formatBreakDuration(30)).toBe('30m');
    expect(formatBreakDuration(90)).toBe('1h 30m');
    expect(formatBreakDuration(BREAK_MAX_MINUTES)).toBe('23h 59m');
  });

  it('writes an empty label for no break and bad input', () => {
    expect(formatBreakDuration(0)).toBe('');
    expect(formatBreakDuration(-5)).toBe('');
    expect(formatBreakDuration(NaN)).toBe('');
    expect(formatBreakDuration(undefined)).toBe('');
  });

  it('round-trips with parseBreakDuration', () => {
    [1, 7, 30, 60, 85, 90, 600].forEach(total => {
      expect(parseBreakDuration(formatBreakDuration(total))).toBe(total);
    });
  });
});

describe('breakDurationToDate', () => {
  it('opens the clock on the stored break', () => {
    expect(clockOf(breakDurationToDate('1h'))).toEqual([1, 0]);
    expect(clockOf(breakDurationToDate('1h 30m'))).toEqual([1, 30]);
    expect(clockOf(breakDurationToDate('45m'))).toEqual([0, 45]);
    expect(clockOf(breakDurationToDate('7m'))).toEqual([0, 7]);
  });

  it('opens at 00:00 for an empty or unreadable value', () => {
    expect(clockOf(breakDurationToDate(''))).toEqual([0, 0]);
    expect(clockOf(breakDurationToDate(undefined))).toEqual([0, 0]);
    expect(clockOf(breakDurationToDate('lunch'))).toEqual([0, 0]);
  });

  it('caps a value the 24-hour clock cannot show at 23:59', () => {
    expect(clockOf(breakDurationToDate('30h'))).toEqual([23, 59]);
  });
});

describe('breakDurationFromDate', () => {
  it('turns the picked clock time into the stored label', () => {
    expect(breakDurationFromDate(at(1, 0))).toBe('1h');
    expect(breakDurationFromDate(at(1, 30))).toBe('1h 30m');
    expect(breakDurationFromDate(at(0, 45))).toBe('45m');
    expect(breakDurationFromDate(at(23, 59))).toBe('23h 59m');
  });

  it('clears the break when 00:00 is picked', () => {
    expect(breakDurationFromDate(at(0, 0))).toBe('');
  });

  it('round-trips with breakDurationToDate', () => {
    ['1h', '30m', '1h 30m', '2h 15m', ''].forEach(label => {
      expect(breakDurationFromDate(breakDurationToDate(label))).toBe(label);
    });
  });
});
