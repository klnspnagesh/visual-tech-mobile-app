import parsePhoneNumberFromString from 'libphonenumber-js';

// National format without the trunk prefix. formatNational() adds the
// country's dial-in "0" (India, UK, Australia, ...), so a stored 9998832810
// read as "099988 32810" and, next to the +91 prefix, as "+91 099988 32810".
const NATIONAL_NO_TRUNK_PREFIX = { nationalPrefix: false };

const parse = (phone, region) => {
  if (typeof phone !== 'string' || !phone.trim()) return undefined;
  try {
    return parsePhoneNumberFromString(phone, region);
  } catch (error) {
    return undefined;
  }
};

/** National display text of an already-parsed number, without the trunk prefix. */
export const toNationalDisplay = parsed => {
  const national = parsed.format('NATIONAL', NATIONAL_NO_TRUNK_PREFIX);
  if (national.replace(/\D/g, '') === parsed.nationalNumber) return national;
  // The metadata keeps the prefix where it is not optional (the UK's "0"), so
  // use the international grouping, which never has it, minus the country code.
  return parsed
    .formatInternational()
    .replace(`+${parsed.countryCallingCode}`, '')
    .trim();
};

/**
 * Display text for a stored number in the sponsor's region, e.g. "99988 32810"
 * or "(631) 555-1234". Blank, non-string and invalid numbers come back unchanged.
 */
export const formatPhoneForDisplay = (phone, region) => {
  const parsed = parse(phone, region);
  return parsed?.isValid() ? toNationalDisplay(parsed) : phone;
};

/**
 * Digits to save for a number typed or shown in any format. A valid number in
 * the sponsor's region is saved as its national number (no trunk prefix, no
 * country code), so display formatting never leaks into the stored value.
 * Anything else keeps its digits, so a foreign number keeps its country code.
 */
export const toStoredPhone = (phone, region) => {
  if (typeof phone !== 'string') return '';
  const parsed = parse(phone, region);
  const isLocal = parsed?.isValid() && (!region || parsed.country === region);
  return isLocal ? parsed.nationalNumber : phone.replace(/\D/g, '');
};
