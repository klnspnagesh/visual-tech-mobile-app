import {WINDOWWIDTH, WINDOWHEIGHT} from './constants';
export let FontsValues = {
  VERYSMALL: 10,
  MINISMALL: 11,
  SEMISMALL: 12,
  FONTSIZE13: 13,
  SMALL: 14,
  SMALLSEMI: 15,
  SEMIMEDIUM: 16,
  SMALLMEDIUM: 17,
  MEDIUM: 18,
  LARGEMEDIUM: 19,
  SEMILARGE: 20,
  MEDIUMLARGE: 21,
  lARGE: 22,
  EXTRALARGE: 23,
  FONTSIZE24: 24,
  SIZE25: 25,
  SEMISMALL13: 13,
  SIZE30: 30,
};

export const increaseFontSize = (currentSize, increaseSize) => {
  const currentFontSize = Object.values(FontsValues).find(
    size => size === currentSize,
  );

  if (currentFontSize !== undefined) {
    const increasedFontSize = currentFontSize + increaseSize;

    return increasedFontSize;
  } else {
    return undefined;
  }
};

export const FontsFamily = {
  SOFIAPROBOLD: 'Roboto-Bold',
  SOFIAPRO: 'Roboto-Regular',
  SOFIAPROSEMIBOLD: 'Roboto-Semi-Bold',
  SOFIAPROREGULAR: 'Roboto-Regular',
  SOFIAPROMEDIUM: 'Roboto-Medium',
  ROBOTO: 'Roboto',
};

export const RadiusValues = {
  RADIUS_8: 8,
  RADIUS_10: 10,
  RADIUS_5: 5,
};

export const FontStyle = {
  NORMAL: 'normal',
};

export const FontWeight = {
  WEIGHT_800: '800',
  WEIGHT_600: '600',
  WEIGHT_400: '400',
  WEIGHT_700: '700',
  WEIGHT_300: '300',
  WEIGHT_500: '500',
  BOLD: 'bold',
};

export const LettersSpacing = {
  NORMAL: 0.2,
  EMWIDE: 0.4,
  EMSMALLWide: 0.5,
  EMWIDER: 0.6,
  EMTIGHT: 0.8,
  PXWIDE: 0.8,
  EMLARGE: 1.5,
  MEDIUM: 0.3,
};

export const IconSizes = {
  TINY: 11,
  ICONSIZE13: 13,
  LITTLESMALL: 15,
  ICONSIZE14: 14,
  VERYSMALL: 16,
  SIZE17: 17,
  SEMISMALL: 18,
  SMALL: 20,
  SMALL2: 14,
  MEDIUM: 22,
  SEMILARGE: 23,
  LARGE: 25,
  LITTLELARGE: 26,
  EXTRAL: 28,
  MEDIUMLARGE: 30,
  MEDIUMSMALLLARGE: 33,
  EXTRALARGE: 60,
  SIZE40: 40,
  SIZE38: 38,
  SIZE30: 30,
  ICONFIGMA: 24,
  SIZE48: 48,
  SIZE50: 50,
  SIZE45: 45,
  SIZE43: 43,
  SIZE44: 44,
};

export const increaseIconSize = (currentSize, increaseSize) => {
  const currentIconSize = Object.values(IconSizes).find(
    size => size === currentSize,
  );
  if (currentIconSize !== undefined) {
    const increasedIconSize = currentIconSize + increaseSize;
    return increasedIconSize;
  } else {
    return undefined;
  }
};

export const IconNames = {
  BOOK: 'book',
  SCANOUTLINE: 'scan-outline',
  MICOUTLINE: 'mic-outline',
  CLOSE: 'close',
  SAVE: 'save',
  DOWNLOAD: 'download',
  CHECKMARK: 'checkmark',
  STOP: 'stop',
  ELLIPSISVERTICAL: 'ellipsis-vertical',
  MDCHATBUBBLEELLIPSES: 'md-chatbubble-ellipses',
  PERSON: 'person',
  SHARESOCIAL: 'share-social',
  Add: 'add',
  SEARCH: 'search',
  TRASH: 'trash',
  CLIPBORD: 'clipboard',
  MUSICALNOTE: 'musical-note',
  YOUTUBE: 'logo-youtube',
  CALENDAROUTLINE: 'calendar-outline',
  CLIPBORDOUTLINE: 'clipboard-outline',
  LOCATION: 'location',
  GALLERYIMAGE: 'image',
  CHEVRONFORWARD: 'chevron-forward',
  CHEVRONBACKOUTLINE: 'chevron-back-outline',
  CHEVRONUPOUTLINE: 'chevron-up-outline',
  CHEVRONDOWN: 'chevron-down-outline',
  CAMERA: 'camera',
  DOCUMENT: 'document',
  VIDEOCAM: 'videocam',
  CHEVRONFORWARDOUTLINE: 'chevron-forward-outline',
  IMAGES: 'images',
  ARROWFORWARD: 'arrow-forward-outline',
  CALL: 'call',
  VIDEOCAMS: 'videocam',
  MAIL: 'mail',
  PENCIL: 'pencil',
};
export const FlexProps = {
  DIRECTIONROW: 'row',
  FLEX: 'flex',
  NONE: 'none',
};

export const AttachmentDimensions = {
  HEIGHT: 300,
  WIDTH: 310,
  AttachmentDimensions: 'contain',
};

export const SearchDimensions = {
  HEIGHT: 42,
  WIDTH: '97%',
  HEIGHT2: 35,
  HEIGHT39: 39,
  WIDTH2: '90%',
  WIDTH13: '13%',
  WIDTH98: '98%',
  WIDTH99: '99%',
  WIDTH95: '95%',
  WIDTHORIENTATION: '30%',
  WIDTHAUTO: 'auto',
  WIDTH85: '85%',
  WIDTH96: '96%',
  WIDTH52: '52%',
  WIDTH100: '100%',
  WIDTH50: '50%',
  WIDTH70: '70%',
  WIDTH75: '75%',
  WIDTH60: '60%',
  WIDTH34: '34%',
  WIDTH33: '33%',
  WIDTH25: '25%',
  WIDTH40: '40%',
  WIDTH45: '45%',
};

export const ImageDimensions = {
  HEIGHT: 64,
  WIDTH: 64,
  HEIGHTSALL: 20,
  WIDTHSMALL: 20,
  HEIGHTMEDIUM: 40,
  WIDTHMEDIUM: 40,
};

export const YEARMONTHDATE = {
  MMDDYYYY: 'MM/DD/YYYY',
  HHMMA: 'hh:mm A',
  YYYYMMDDHHMMSS: 'YYYY-MM-DD[T]hh:mm:ss',
  MMDYYYYATHMM: 'MMM D, YYYY [at] h:mm',
  WODateFilter: 'YYYY-MM-DD',
  DisplayDate: 'DD/MM/YYYY',
};
export const ChangePswdModal = {
  HEIGHT: '25%',
  HEIGHT20: '20%',
  HEIGHT100: '100%',
  HEIGHT130: '130%',
  HEIGHT120: '120%',
  HEIGHT50: '50%',
  HEIGHT60: '60%',
  HEIGHT35: '35%',
  HEIGHT40: '40%',
  HEIGHT80: '80%',
  HEIGHTAUTO: 'auto',
  WIDTH: (WINDOWWIDTH * 89) / 100,
};

export const UpdateAppModal = {
  MARGINTOP: (WINDOWHEIGHT * 70) / 100,
  HEIGHT: (WINDOWHEIGHT * 30) / 100,
  WIDTH: WINDOWWIDTH,
  MARGNTOP3: '3%',
  MARGNTOP2: '2%',
  MARGNTOP7: '7%',
  MARGNTOP23: '23%',
  MARGNTOP25: '25%',
  MARGNLEFT: '4%',
  MARGNLEFT7: '7%',
  MARGNTOP20: '20%',
  MARGNTOP4: '4%',
  MARGNTOP19: '19%',
  MARGNTOP0: '0%',
  MARGINTOP5: '5%',
  MARGINTOP35: '35%',
  MARGINTOP45: '45%',
  MARGINTOP65: '65%',
  MARGINTOP10: '10%',
  MARGINTOP_12: '-12%',
  MARGINBOTTOM10: '10%',
  MARGINBOTTOM15: '15%',
  MARGINTOP83: '83%',
  MARGINTOP8: '8%',
  MARGINTOP30: '30%',
  LEFT: 'left',
};
export const CustModal = {
  HEIGHT: (WINDOWHEIGHT * 22) / 100,
  HEIGHT2: (WINDOWHEIGHT * 27) / 100,
  WIDTH: (WINDOWWIDTH * 95) / 100,
  CALLCHATLOCHEIGHT: '100%',
  CALLCHATLOCWIDTH: '33.33%',
};
export const HeaderValues = {
  HEIGHT: 45,
  WIDTH: WINDOWWIDTH,
};

export const ModalPositions = {
  ABSOLUTE: 'absolute',
  FADE: 'fade',
  SLIDEINRIGHT: 'slideInRight',
  SLIDEOUTRIGHT: 'slideOutRight',
};
export const paddingValues = {
  PADDING_10: 10,
  PADDING_8: 8,
  PADDING_5: 5,
  PADDING_3: 3,
  PADDING_7: 7,
  PADDING_18: 18,
  PADDING_13: 13,
  PADDING_2: 2,
};
export const alignProps = {
  ITEMSCENTER: 'center',
  SELFCENTER: 'center',
  FLEXEND: 'flex-end',
  FLEXSTART: 'flex-start',
  SPACEBETWEEN: 'space-between',
  SPACEAROUND: 'space-around',
  UPPERCASE: 'uppercase',
};
export const JustifyContentProps = {
  CONTENTCENTER: 'center',
  SPACEBETWEEN: 'space-between',
  SPACEAROUND: 'space-around',
  SPACEEVENLY: 'space-evenly',
  FLEXEND: 'flex-end',
  FLEXSTART: 'flex-start',
  FLEX: 'flex',
  WRAP: 'wrap',
};
export const ToggleSwitchPositions = {
  ABSOLUTE: 'absolute',
  RELATIVE: 'relative',
};
export const NoteDifferentiation = {
  WONOTE: 'WORKORDER_NOTE',
  WOSTEPNOTE: 'WORKFLOW_SETP_NOTE',
};
export const LibraryCategories = {
  PHOTOS: 'photos',
  GALLERY: 'Gallery',
  DOCS: 'docs',
  PARTS: 'parts',
  MAINTENANCE: 'maintenance',
  USER: 'user',
  INSTALLATION: 'installation',
  SERVICE: 'service',
  INTERACTIVE: 'interactive',
  VIDEO: 'video',
  YOUTUBE: 'youtube',
  MANUALS: 'manuals',
};

export const MimeTypeEnum = {
  JPEG: 'image/jpeg',
  PNG: 'image/png',
};

export const base64Prefix = '/9j/';

export const newFigmaScreens = {
  NotesScreenVersion: '14.02.2023 Individual Note View',
};

export const Flags = {
  isUploadTransactionsRunning: false,
  isLoginSuccessRunning: false,
};

// export const generateUuiduuidv4 = async () => {
//   // Retrieve the current date and time components
//   // const now = new Date();
//   // const year = now.getFullYear();
//   // const month = now.getMonth() + 1; // Note: Month is zero-indexed in JavaScript.
//   // const day = now.getDate();
//   // const hours = now.getHours();
//   // const minutes = now.getMinutes();
//   // const seconds = now.getSeconds();
//   // const milliseconds = now.getMilliseconds();

//   // // Get the device unique ID
//   // let deviceId = await DeviceInfo.getUniqueId();
//   // if (Platform.OS === 'ios') {
//   //   // Remove dashes from the iOS device ID if present
//   //   deviceId = deviceId.replace(/-/g, '');
//   // }

//   // // Generate a base UUID using uuidv4 (ensuring a new UUID on every call)
//   // const baseUuid = uuidv4();
//   // console.log(
//   //   `${deviceId}-${day}${month}${year}-${hours}${minutes}${seconds}${milliseconds}-${baseUuid}`,
//   //   'UUID',
//   // );
//   // // Combine the device id, timestamp, and generated UUID to create a unique identifier.
//   // return `${deviceId}-${day}${month}${year}-${hours}${minutes}${seconds}${milliseconds}-${baseUuid}`;

//   let id = await DeviceInfo.getUniqueId();
//   if (Platform.OS === 'ios') {
//     id = id.replace(/-/g, '');
//   }

//   const now = new Date();
//   const parts = [
//     now.getDate().toString().padStart(2, '0'),
//     (now.getMonth() + 1).toString().padStart(2, '0'),
//     now.getFullYear().toString().slice(-2),
//     now.getHours().toString().padStart(2, '0'),
//     now.getMinutes().toString().padStart(2, '0'),
//     now.getSeconds().toString().padStart(2, '0'),
//     now.getMilliseconds().toString().padStart(3, '0'),
//   ];

//   const timestamp = parts.join('');
//   let combined = (id + timestamp).replace(/-/g, '');

//   // Ensure exactly 32 characters
//   if (combined.length > 32) {
//     combined = combined.slice(0, 32);
//   } else if (combined.length < 32) {
//     const randomDigit = Math.floor(Math.random() * 10);
//     combined = combined.padEnd(32,`${randomDigit}`);
//   }
// console.log(combined,"lllllllllll98765456789")
// console.log(combined.length,"lllllllllll98765456789")
//   return combined;
// };
