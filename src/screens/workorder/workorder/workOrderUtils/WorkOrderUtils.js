import {Buffer} from 'buffer';
import {Platform} from 'react-native';

export const convertToBase64 = hexString => {
  if (!hexString || typeof hexString !== 'string') {
    console.error('Invalid hex input:', hexString);
    return null;
  }

  const cleanHex = hexString.replace(/\\x/g, '').replace(/\s+/g, '');

  try {
    let binaryString = Buffer.from(cleanHex, 'hex').toString('base64');

    // Trim unnecessary padding
    binaryString =
      Platform.OS === 'ios' ? binaryString : binaryString.replace(/=*$/, '');

    // Fix malformed base64 prefix
    if (/^dataimage\/[a-zA-Z]+base64/.test(binaryString)) {
      binaryString = binaryString.replace(
        /^dataimage\/([a-zA-Z]+)base64/,
        'data:image/$1;base64,',
      );
    }
    return binaryString.includes('base64')
      ? binaryString
      : `data:image/png;base64,${binaryString}`;
  } catch (error) {
    console.error('Error converting hex to base64:', error);
    return null;
  }
};


export const getImageUri = (imageData) => {
  if (!imageData) return ''; // guard clause
  return imageData.includes('base64')
    ? imageData
    : `data:image/jpg;base64,${imageData}`;
};
