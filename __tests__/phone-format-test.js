/**
 * Contact phone numbers: libphonenumber's formatNational() adds the country's
 * trunk prefix (the "0" in India/UK), which showed as "099988 32810" on the
 * contact card and "+91 099988 32810" in Edit Contact, and the Edit Contact
 * save then stripped that display text down to "09998832810" and stored it.
 * These tests pin the display without the prefix and the saved digits.
 */
import parsePhoneNumberFromString from 'libphonenumber-js';
import {
  formatPhoneForDisplay,
  toNationalDisplay,
  toStoredPhone,
} from '../src/utils/phoneFormat';

describe('formatPhoneForDisplay', () => {
  it('drops the trunk "0" for an Indian mobile', () => {
    expect(formatPhoneForDisplay('9998832810', 'IN')).toBe('99988 32810');
  });

  it('shows a number already stored with the "0" the same way', () => {
    expect(formatPhoneForDisplay('09998832810', 'IN')).toBe('99988 32810');
  });

  it('drops the trunk "0" for a UK mobile', () => {
    expect(formatPhoneForDisplay('07911123456', 'GB')).toBe('7911 123456');
  });

  it('leaves US formatting unchanged', () => {
    expect(formatPhoneForDisplay('2015550123', 'US')).toBe('(201) 555-0123');
  });

  it('keeps the Italian leading 0, which is part of the number', () => {
    expect(formatPhoneForDisplay('0212345678', 'IT')).toBe('02 1234 5678');
  });

  it('returns invalid, blank and non-string values unchanged', () => {
    expect(formatPhoneForDisplay('12345', 'IN')).toBe('12345');
    expect(formatPhoneForDisplay('', 'IN')).toBe('');
    expect(formatPhoneForDisplay('   ', 'IN')).toBe('   ');
    expect(formatPhoneForDisplay(null, 'IN')).toBe(null);
    expect(formatPhoneForDisplay(undefined, 'IN')).toBe(undefined);
  });
});

describe('toNationalDisplay', () => {
  it('formats a parsed number without the trunk prefix', () => {
    const parsed = parsePhoneNumberFromString('9998832810', 'IN');
    expect(toNationalDisplay(parsed)).toBe('99988 32810');
  });
});

describe('toStoredPhone', () => {
  it('saves the Edit Contact field text without the "0"', () => {
    expect(toStoredPhone('99988 32810', 'IN')).toBe('9998832810');
  });

  it('removes a "0" saved by the old Edit Contact on the next save', () => {
    expect(toStoredPhone('099988 32810', 'IN')).toBe('9998832810');
  });

  it('saves a US number as its ten digits', () => {
    expect(toStoredPhone('(201) 555-0123', 'US')).toBe('2015550123');
  });

  it('keeps the country code of a number from another country', () => {
    expect(toStoredPhone('+44 7911 123456', 'IN')).toBe('447911123456');
  });

  it('keeps the digits of a number that does not parse', () => {
    expect(toStoredPhone('123-45', 'IN')).toBe('12345');
  });

  it('saves an empty string for blank and non-string values', () => {
    expect(toStoredPhone('', 'IN')).toBe('');
    expect(toStoredPhone(null, 'IN')).toBe('');
    expect(toStoredPhone(undefined, 'IN')).toBe('');
  });
});
