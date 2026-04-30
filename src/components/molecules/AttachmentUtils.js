
import { getFileCategory } from "../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils";
import { DOCUMENT_TYPES, PDF_TYPES, PICK_MEDIA, SIGNATURE, SMALLAUDIO, SMALLIMAGE, SMALLVIDEO, TEXT_TYPES, XML_TYPES } from "../../utils/constants";

const _resolveUri = (item) => {
  // 1. Local file path — works offline
  const rawLocal = item?.file_path || item?.path_url;
  if (rawLocal && !rawLocal.startsWith('http')) {
    return rawLocal.startsWith('file://') ? rawLocal : `file://${rawLocal}`;
  }
  // 2. SAS URL — has auth token, works online
  const sasUrl = item?.original_path_url || item?.original_file_path;
  if (sasUrl) return sasUrl;
  // 3. Blob URL — last resort (may 403, but better than nothing)
  if (rawLocal) return rawLocal;
  return null;
};

export const getThumbnailSource = (item, fileType) => {
  if (fileType !== PICK_MEDIA.PDF) {
    if (item?.thumbnail) {
      const t = item.thumbnail;
      if (t.startsWith('data:') || t.startsWith('http://') || t.startsWith('https://') || t.startsWith('file://')) {
        return { uri: t };
      }
      return { uri: `data:${item?.file_type};base64,${t}` };
    }
    const uri = _resolveUri(item);
    return uri ? { uri } : undefined;
  }
};

export const fileTypeMapping = {
    [PICK_MEDIA.IMAGE]: null,
    [PICK_MEDIA.SIGNATURE]: null,
    [PICK_MEDIA.ONLYPNG]: null,
    [PICK_MEDIA.PDF]: require('../../assets/Images/pdfimg.jpg'),
    [PICK_MEDIA.MSWORD]: require('../../assets/Images/word.png'),
    [PICK_MEDIA.EXCEL]: require('../../assets/Images/excel.png'),
    [PICK_MEDIA.VIDEO]: require('../../assets/Images/videoimage.png'),
    [PICK_MEDIA.AUDIO]: require('../../assets/Images/audio.png'),
    [PICK_MEDIA.TEXT]: require('../../assets/Images/Notes.png'),
    [PICK_MEDIA.OCTETSTREAM]: require('../../assets/Images/Notes.png'),
    [PICK_MEDIA.XMLFILES]: require('../../assets/Images/Notes.png'),
     default: require('../../assets/Images/Notes.png'),
};

export const filterAttachmentsByType = (attachments, type) => {
  if (!attachments?.length) return [];

  return attachments.filter(att => {
    const cat = getFileCategory(att?.file_type)?.toLowerCase();

    if (type === "media") {
      return (
        cat?.includes(SMALLIMAGE) ||
        cat?.includes(SMALLVIDEO) ||
        cat?.includes(SMALLAUDIO) ||
        cat?.includes(SIGNATURE)
      );
    }

    if (type === "document") {
      return (
        DOCUMENT_TYPES?.includes(cat) ||
        XML_TYPES?.includes(cat) ||
        TEXT_TYPES?.includes(cat) ||
        PDF_TYPES?.includes(cat)
      );
    }

    return false;
  });
};


export const resolveImageSource = (item, fileType) => {
  if (item?.file_type === PICK_MEDIA.OCTETSTREAM) {
    return fileTypeMapping[item?.file_type];
  }

  if (fileType?.includes(PICK_MEDIA.IMAGE)) {
    if (item?.thumbnail) {
      const t = item.thumbnail;
      if (t.startsWith('data:') || t.startsWith('http://') || t.startsWith('https://') || t.startsWith('file://')) {
        return { uri: t };
      }
      return { uri: `data:${item?.file_type};base64,${t}` };
    }
    const uri = _resolveUri(item);
    return uri ? { uri } : fileTypeMapping.default;
  }

  return fileTypeMapping[fileType] || fileTypeMapping.default;
};





