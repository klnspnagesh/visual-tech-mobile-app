import {isValidPhoneNumber} from 'libphonenumber-js';
import {fetchSponsorCountryDetails} from '../sqlDatabase/LocalDbComponents/DbSponsor';
import {getCountryCodeFromName} from './constants';

export const mobileNumberValidation = async number => {
  const content = number === null || number === undefined ? '' : number;
  const phoneRegex =
    /^(?:\+\d{1,2}\s?)?(?:\d{1,3}[-\s]?)?(?:\(\d{3}\)|\d{3})[-\s]?\d{3}[-\s]?\d{4}$/;
  const rawNumber = content.replace(/[^\d+]/g, '');

  let countryCode = 'US'; // Default fallback

  try {
    const {country} = await new Promise((resolve, reject) => {
      fetchSponsorCountryDetails(
        data => resolve(data),
        error => reject(error),
      );
    });
    countryCode = country || 'US';
  } catch (error) {
    console.error('Error fetching user details:', error);
  }
  const isoCode = getCountryCodeFromName(countryCode) || 'US';
  const isValid = isValidPhoneNumber(rawNumber, isoCode);

  if (content?.trim() !== '' && phoneRegex.test(content) && isValid) {
    return true;
  } else {
    return false;
  }
};

export const emailValidation = email => {
  const content = email === null || email === undefined ? '' : email;
  const emailRegex =
    /^[a-zA-Z0-9]+(?:[._+-][a-zA-Z0-9]+)*@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.(com|net|org|info|biz|us|uk|ca|de|jp|in|edu|gov|co|io|fr|cn|ru|ae)$/i;
  if (content?.trim() !== '' && !emailRegex.test(content.trim())) {
    return false;
  } else {
    return true;
  }
};
