import { Linking } from 'react-native';
import parsePhoneNumberFromString from 'libphonenumber-js';
import { getSponsorCountry } from '../services/LocalStorage';
import { getCountryCodeFromName } from './constants';

// full international number for tel:/sms: links
export const resolveContactNumber = async (rawPhone) => {
  const sponsorCountry = await getSponsorCountry();
  const region = getCountryCodeFromName(sponsorCountry?.country) || 'US';
  const parsed = parsePhoneNumberFromString(rawPhone, region);
  if (parsed?.isValid()) {
    // E.164 already carries the country code — prefixing again gives +1 +1 631...,
    // which dials the wrong number and messaging apps reject
    return parsed.number;
  }
  const callingCode = sponsorCountry?.callingCode || '';
  const cleaned = rawPhone.replace(/\D/g, '');
  return callingCode ? `+${callingCode}${cleaned}` : cleaned;
};

export const callPhoneNumber = async (rawPhone) => {
  if (!rawPhone) return;
  try {
    Linking.openURL(`tel:${await resolveContactNumber(rawPhone)}`);
  } catch (error) {
    Linking.openURL(`tel:${rawPhone}`);
  }
};

// sms: hands the number to the OS, which opens the messaging app (or app picker)
export const messagePhoneNumber = async (rawPhone) => {
  if (!rawPhone) return;
  let number = rawPhone;
  try {
    number = await resolveContactNumber(rawPhone);
    await Linking.openURL(`sms:${number}`);
  } catch (error) {
    Linking.openURL(`smsto:${number}`).catch(() => {});
  }
};
