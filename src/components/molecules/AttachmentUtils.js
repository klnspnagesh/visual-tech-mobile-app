
import { getFileCategory } from "../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils";
import { DOCUMENT_TYPES, PDF_TYPES, PICK_MEDIA, SIGNATURE, SMALLAUDIO, SMALLIMAGE, SMALLVIDEO, TEXT_TYPES, XML_TYPES } from "../../utils/constants";

const _resolveUri = (item) => {
  // 1. Thumbnail FIRST
  if (item?.thumbnail_url) {
    return item.thumbnail_url.startsWith('http') ||
      item.thumbnail_url.startsWith('file://')
      ? item.thumbnail_url
      : `file://${item.thumbnail_url}`;
  }

  // 2. Local original file
  const rawLocal =
    item?.local_file_path ||
    item?.file_path ||
    item?.path_url;

  if (rawLocal && !rawLocal.startsWith('http')) {
    return rawLocal.startsWith('file://')
      ? rawLocal
      : `file://${rawLocal}`;
  }

  // 3. Remote original
  const sasUrl =
    item?.original_path_url ||
    item?.original_file_path;

  if (sasUrl) return sasUrl;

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


const imageSourceCache = new Map();

const normalizeUri = uri => {
  if (!uri) return null;

  // Encode literal spaces so iOS NSURLSession doesn't reject the URL
  // (a bare space in a path causes URLWithString: to return nil, breaking Image loads)
  const safe = uri.replace(/ /g, '%20');

  if (
    safe.startsWith('http://') ||
    safe.startsWith('https://') ||
    safe.startsWith('file://') ||
    safe.startsWith('data:')
  ) {
    return safe;
  }

  return `file://${safe}`;
};

export const resolveImageSource = (
  attachment,
  fileType,
) => {
  if (!attachment) {
    return fileTypeMapping[fileType];
  }

  // Static icons
  if (fileType !== PICK_MEDIA.IMAGE) {
    return fileTypeMapping[fileType];
  }

  let uri = null;

  // Thumbnail priority
  if (attachment?.thumbnail_url) {
    uri = attachment.thumbnail_url;
  }

  // // Base64 fallback
  // else if (attachment?.thumbnail) {
  //   uri = attachment.thumbnail.startsWith('data:')
  //     ? attachment.thumbnail
  //     : `data:${attachment?.file_type};base64,${attachment.thumbnail}`;
  // }

  // Local cache fallback (mapped field name)
  else if (
    attachment?.local_file_path &&
    !attachment.local_file_path.endsWith('/undefined')
  ) {
    uri = attachment.local_file_path;
  }

  // Local path fallback — raw DB rows use file_path / path_url instead of local_file_path
  else if (
    attachment?.file_path &&
    !attachment.file_path.startsWith('http') &&
    !attachment.file_path.endsWith('/undefined')
  ) {
    uri = attachment.file_path;
  }
  else if (
    attachment?.path_url &&
    !attachment.path_url.startsWith('http') &&
    !attachment.path_url.endsWith('/undefined')
  ) {
    uri = attachment.path_url;
  }

  // Original fallback (mapped field name)
  else if (attachment?.original_file_path) {
    uri = attachment.original_file_path;
  }

  // Raw DB original fallback — Media Center uses raw DB rows where column is original_path_url
  else if (attachment?.original_path_url) {
    uri = attachment.original_path_url;
  }

  if (!uri) {
    return fileTypeMapping[fileType];
  }

  const normalizedUri = normalizeUri(uri);

  // IMPORTANT
  if (imageSourceCache.has(normalizedUri)) {
    return imageSourceCache.get(normalizedUri);
  }

  const source = {
    uri: normalizedUri,
  };

  // Prevent unbounded memory growth
  if (imageSourceCache.size > 2000) {
    imageSourceCache.clear();
  }

  imageSourceCache.set(normalizedUri, source);

  return source;
};





