import {Buffer} from 'buffer';
import {Platform} from 'react-native';
import { AUDIO_TYPES, DOCUMENT_TYPES, IMAGE_TYPES, PDF_TYPES, PICK_MEDIA, TEXT_TYPES, VIDEO_TYPES, XML_TYPES } from '../../../../utils/constants';


export const convertToBase64 = hexString => {
  if (!hexString || typeof hexString !== 'string') {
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
    return null;
  }
};

export const getImageUri = imageData => {
  if (!imageData) return ''; // guard clause
  return imageData.includes('base64')
    ? imageData
    : `data:image/jpg;base64,${imageData}`;
};

export const getFileCategory = (file_type = "") => {
  const ft = file_type.toLowerCase();
  console.log(ft,'yegyfdgfeyfcgeuf')
  const check = (list) => list.some(t => t.toLowerCase().includes(ft));

  if (check(IMAGE_TYPES)) return PICK_MEDIA.IMAGE;
  if (check(VIDEO_TYPES)) return PICK_MEDIA.VIDEO;
  if (check(AUDIO_TYPES)) return PICK_MEDIA.AUDIO;
  if (check(PDF_TYPES)) return PICK_MEDIA.PDF;
  if (check(TEXT_TYPES)) return PICK_MEDIA.TEXT;
  if (check(DOCUMENT_TYPES)) return PICK_MEDIA.MSWORD;

  return file_type;
};

export const isImage = (ft) =>
  IMAGE_TYPES.some(t => t?.toLowerCase().includes(ft.toLowerCase())) ||
  ft?.toLowerCase().includes("signature");

  export const isAudio = (ft) =>
  AUDIO_TYPES.some(t => t?.toLowerCase().includes(ft.toLowerCase()));

  export const isVideo = (ft) =>
  VIDEO_TYPES.some(t => t?.toLowerCase().includes(ft.toLowerCase()));

  export const isPdf = (ft) =>
  PDF_TYPES.some(t => t?.toLowerCase().includes(ft.toLowerCase()));

  export const isText = (ft) =>
  TEXT_TYPES.some(t => t?.toLowerCase().includes(ft.toLowerCase()));

  export const isDoc = (ft) =>
  DOCUMENT_TYPES.some(t => t?.toLowerCase().includes(ft.toLowerCase()));

  export const isXml = (ft) =>
  XML_TYPES.some(t => t?.toLowerCase().includes(ft.toLowerCase()));

  export const isAtleastOneRequiredAdditionalField = (data) => {
    return data?.some(item => item?.required);
  };

export const safeParse = (value) => {
  try {
    return value ? JSON.parse(value) : [];
  } catch {
    return [];
  }
};
