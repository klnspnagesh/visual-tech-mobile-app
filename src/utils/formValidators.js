import {isValidPhoneNumber, parsePhoneNumberFromString} from 'libphonenumber-js';
import {emailValidation} from './MobileEmailValidations';

export const FORM_ERROR_MESSAGES = {
  required: label => `${label} is required`,
  invalidEmail: 'Enter a valid email address',
  invalidPhone: 'Enter a valid phone number',
};

export const isBlank = value =>
  value === null || value === undefined || (typeof value === 'string' && !value.trim());

/** Same email rule as CreateWorkOrderUi (emailValidation). Blank counts as valid. */
export const isValidEmail = value => isBlank(value) || emailValidation(value);

const parsePhone = (value, region) => {
  const raw = String(value ?? '').replace(/[^\d+]/g, '');
  if (!raw) {
    return null;
  }
  try {
    return parsePhoneNumberFromString(raw, region) ?? null;
  } catch (error) {
    return null;
  }
};

/**
 * Same phone rule as CustomerCreation: libphonenumber against the sponsor's
 * region (see usePhoneRegion). Blank counts as valid.
 */
export const isValidPhone = (value, region) => {
  if (isBlank(value)) {
    return true;
  }
  const parsed = parsePhone(value, region);
  return !!parsed && isValidPhoneNumber(parsed.number);
};

/** National format (e.g. "(555) 888-5548") when valid, otherwise unchanged. */
export const formatPhone = (value, region) => {
  const parsed = parsePhone(value, region);
  return parsed && isValidPhoneNumber(parsed.number) ? parsed.formatNational() : value;
};
