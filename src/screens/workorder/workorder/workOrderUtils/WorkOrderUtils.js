import {Buffer} from 'buffer';
import {Platform} from 'react-native';
import { AUDIO_TYPES, DOCUMENT_TYPES, EMAIL_TYPES, IMAGE_TYPES, PDF_TYPES, PICK_MEDIA, TEXT_PREVIEW_TYPES, TEXT_TYPES, VIDEO_TYPES, XML_TYPES } from '../../../../utils/constants';
import { getCurrentStartedTimesheetWoAndAssignment } from '../../../../services/StatusChangeService';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { canReadText } from '../../../../components/molecules/ThumbnailReaders/textPreview';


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

/**
 * True only when the value carries actual image data. Sync can send a bare
 * header such as "data:image/png;base64," for a contact with no photo, which
 * renders as a blank image instead of falling back to initials.
 */
export const hasValidImageData = imageData => {
  if (!imageData || typeof imageData !== 'string') return false;
  const value = imageData.trim();
  if (!value || value === 'null' || value === 'undefined') return false;
  if (value.startsWith('data:')) {
    const payload = value.split(',')[1];
    return Boolean(payload?.trim());
  }
  return true;
};

const DATA_URI_PREFIX = /^data:[^,]*;base64,/;
// "data:" base64-encoded — marks a payload that is itself an encoded data URI.
const ENCODED_DATA_URI_START = 'ZGF0YT';

/**
 * Brings a picture to the raw-base64 form we store for contacts we post
 * ourselves. Sync can send it wrapped as "data:image/png;base64," + base64 of
 * another "data:image/png;base64,..." string; that unwraps here. Returns ''
 * when there is no image data at all.
 */
export const normalizeImageBase64 = imageData => {
  let value = hasValidImageData(imageData) ? imageData.trim() : '';
  for (let depth = 0; value && depth < 3; depth++) {
    value = value.replace(DATA_URI_PREFIX, '').trim();
    if (!value.startsWith(ENCODED_DATA_URI_START)) break;
    try {
      const decoded = Buffer.from(value, 'base64').toString('utf8').trim();
      if (!decoded.startsWith('data:')) break;
      value = decoded;
    } catch {
      break;
    }
  }
  return value;
};

export const getImageUri = imageData => {
  if (!imageData) return ''; // guard clause
  return imageData.includes('base64')
    ? imageData
    : `data:image/jpg;base64,${imageData}`;
};

export const getFileCategory = (file_type = "") => {
  const ft = file_type?.toLowerCase();
  // Guard against an empty/unrecognized file_type (e.g. an extension Android has no
  // mime mapping for, like .bat) — "".includes("") is vacuously true for every entry,
  // which used to misclassify such files as the first category checked (images).
  const check = (list) => !!ft && list.some(t => t.toLowerCase().includes(ft));

  if (check(IMAGE_TYPES)) return PICK_MEDIA.IMAGE;
  if (check(VIDEO_TYPES)) return PICK_MEDIA.VIDEO;
  if (check(AUDIO_TYPES)) return PICK_MEDIA.AUDIO;
  if (check(PDF_TYPES)) return PICK_MEDIA.PDF;
  if (check(TEXT_TYPES)) return PICK_MEDIA.TEXT;
  if (check(DOCUMENT_TYPES)) return PICK_MEDIA.MSWORD;

  return file_type;
};

export const isImage = (ft) =>
  !!ft && (IMAGE_TYPES.some(t => t?.toLowerCase().includes(ft?.toLowerCase())) ||
  ft?.toLowerCase().includes("signature"));

  export const isAudio = (ft) =>
  !!ft && AUDIO_TYPES.some(t => t?.toLowerCase().includes(ft?.toLowerCase()));

  export const isVideo = (ft) =>
  !!ft && VIDEO_TYPES.some(t => t?.toLowerCase().includes(ft?.toLowerCase()));

  export const isPdf = (ft) =>
  !!ft && PDF_TYPES.some(t => t?.toLowerCase().includes(ft?.toLowerCase()));

  export const isText = (ft) =>
  !!ft && TEXT_TYPES.some(t => t?.toLowerCase().includes(ft?.toLowerCase()));

  export const isDoc = (ft) =>
  !!ft && DOCUMENT_TYPES.some(t => t?.toLowerCase().includes(ft?.toLowerCase()));

  export const isXml = (ft) =>
  !!ft && XML_TYPES.some(t => t?.toLowerCase().includes(ft?.toLowerCase()));

  // .eml/.msg have no native viewer on either platform — these route to the
  // system browser (Chrome/Safari) instead of FileViewer, so this is checked
  // separately rather than folded into isViewableDocument.
  // file_type isn't reliable for .msg, so also fall back to the extension.
  export const isEmailFile = (ft, fileName) => {
    if (ft && EMAIL_TYPES.some(t => t?.toLowerCase().includes(ft?.toLowerCase()))) return true;
    const name = fileName?.toLowerCase() || '';
    return name.endsWith('.eml') || name.endsWith('.msg');
  };

  // .txt/.rtf get a lightweight in-app preview instead of the native
  // FileViewer. Checked separately from isText/isDoc so other text/document
  // extensions keep opening via FileViewer.
  export const isTextPreviewFile = (ft, fileName) => {
    if (ft && TEXT_PREVIEW_TYPES.some(t => t?.toLowerCase().includes(ft?.toLowerCase()))) return true;
    const name = fileName?.toLowerCase() || '';
    return name.endsWith('.txt') || name.endsWith('.rtf');
  };

  // Single check for every call site that used to test isEmailFile and
  // isTextPreviewFile separately — all four types share one in-app screen
  // (FilePreviewScreen), which figures out how to render each from fileType/fileName.
  // Contact cards, calendar invites, CSV, HTML, XML, JSON, YAML, Markdown,
  // logs and config files open here too (the formats the text thumbnail
  // reader knows): Android has no app for most of them, so FileViewer fails.
  export const isInAppPreviewFile = (ft, fileName) =>
    isEmailFile(ft, fileName) ||
    isTextPreviewFile(ft, fileName) ||
    canReadText({ filename: fileName }, ft);

// Single source of truth for "can FileViewer open this" (doc/text/xml) — used
// before every FileViewer.open() call site so a supported type never has to be
// kept in sync by hand across screens (that drift is what let XML silently stop
// opening in some screens while still working in others).
export const isViewableDocument = (ft) => isDoc(ft) || isText(ft) || isXml(ft);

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



export const normalizeTime = (time) => {
  if (!time) return '00:00:00Z';

  // Already ISO with timezone → normalize to Z safely
  if (time.includes('Z')) return time;

  if (time.includes('+')) {
    // Convert +00:00 → Z (only if it's UTC)
    if (time.endsWith('+00') || time.endsWith('+00:00')) {
      return time.replace(/\+00(:00)?$/, 'Z');
    }
    return time; // keep other timezones intact
  }

  // HH:mm → HH:mm:00Z
  if (/^\d{2}:\d{2}$/.test(time)) {
    return `${time}:00Z`;
  }

  // HH:mm:ss → HH:mm:ssZ
  if (/^\d{2}:\d{2}:\d{2}$/.test(time)) {
    return `${time}Z`;
  }

  // HH:mm:ss.sss → HH:mm:ss.sssZ
  if (/^\d{2}:\d{2}:\d{2}\.\d+$/.test(time)) {
    return `${time}Z`;
  }

  return time;
};

export const getFormattedDate = () => {
  const now = new Date();
  const pad = n => n.toString().padStart(2, '0');
  const year = now.getFullYear();
  const month = pad(now.getMonth() + 1); // Months are 0-based
  const day = pad(now.getDate());

  return `${year}-${month}-${day}`;
};


export const getReadOnlyParams = async (subscribedPackages, assignmentId, workOrderId) => {
  if (!subscribedPackages?.hasVisualTechLabor) return {};

  const truncatedAssignmentId = MathTruncHandler(assignmentId);
  const latest = await getCurrentStartedTimesheetWoAndAssignment(
    truncatedAssignmentId,
    workOrderId,
  );

  if (
    latest?.work_order_id &&
    latest?.assignment_id &&
    latest.assignment_id != truncatedAssignmentId
  ) {
    return {
      isReadOnly: true,
      prevAssignment: {
        work_order_id: latest.work_order_id,
        assignment_id: latest.assignment_id,
        interfaceNumber: latest.interface_number,
        customerId: latest.customer_id,
        currentWoId: workOrderId,
      },
    };
  }

  return {};
};

export const extractNoteDescription = (raw) => {
  if (!raw) return raw;
  const text = String(raw).trim();
  const match =
    text.match(/^\[\s*(?:\d+\s+)?(["'])([\s\S]*)\1(?:(?!\1)[\s\S])*\]$/) ||
    text.match(/^(?:\d+\s+)?(["'])([\s\S]*)\1\s*\|[\s\S]*$/);
  return match ? match[2] : raw;
};