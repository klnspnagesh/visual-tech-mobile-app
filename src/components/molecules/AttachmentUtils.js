
import RNFS from 'react-native-fs';
import FileViewer from 'react-native-file-viewer';
import { normalizeAttachmentId, mergeAttachmentPair, isLocalFilePath } from '../../utils/attachmentIdentity';
import { Platform } from 'react-native';
import { getFileCategory } from "../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils";
import { FILEPREVIEW, PDF, PDFCOMVIEW, PICK_MEDIA, SIGNATURE, SMALLAUDIO, SMALLIMAGE, SMALLVIDEO } from "../../utils/constants";
import { getAttachmentSasUrlByPathUrl, localAttachmentPath } from "../../services/AttachmentServices";
import { SubNavigation } from "../../navigation/SubNavigation";
import Colors from '../../utils/Colors';
import { alignProps } from '../../utils/Values';
import Strings from '../../utils/Strings';
import InternetConnectionCheck from './InternetConnectionCheck';

// Backend occasionally double-wraps the SAS URL for attachments uploaded from the
// web app: containerBaseUrl + "/" + <percent-encoded full blob URL> + "?sv=...".
// Azure 404s on that composite path since no such blob exists. Strip the bogus
// outer prefix and recover the real signed URL (only the scheme's ":" is
// percent-encoded inline — https%3A// — so only that needs undoing).
export const unwrapDoubleEncodedSasUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  const match = url.match(/https?%3[Aa]\/\//);
  if (!match) return url;
  return url.slice(match.index).replace(/^(https?)%3[Aa]/i, '$1:');
};

// Canonical definition now lives in utils/attachmentIdentity.js, so stores and
// services can share it without importing this (React-heavy) module. Re-exported
// under the original name because a dozen call sites import normalizeId from here.
export const normalizeId = normalizeAttachmentId;

// useWorkOrderListStore's attachmentsById is a partial, incrementally-built cache —
// it only reflects whatever arrived via this session's login-sync or live socket
// pushes, never a full mirror of the DB. Treating "store non-empty" as "store
// complete" and replacing a DB-loaded list with it drops every attachment the
// store hasn't seen yet. Merge by id instead so the store only ever adds/refreshes
// entries on top of the existing (DB-sourced) base. isLocalFilePath,
// ATTACHMENT_PATH_FIELDS and mergeAttachmentPair moved to utils/attachmentIdentity.js.

export const mergeAttachmentsById = (base, updates) => {
  if (!Array.isArray(updates) || updates.length === 0) return base ?? [];

  const map = new Map();
  (base ?? []).forEach(item => {
    const id = item?.id ?? item?.attachment_id;
    // DB rows come back with id as a string (attachment.id is VARCHAR); socket/store
    // payloads carry it as a JSON number. Map keys are type-sensitive, so without
    // normalizing, "45695" and 45695 would be treated as different attachments —
    // normalize and stringify so both sides always collide on the same key.
    const normalizedId = normalizeId(id);
    if (normalizedId != null) map.set(normalizedId, item);
  });
  updates.forEach(item => {
    const id = item?.id ?? item?.attachment_id;
    const normalizedId = normalizeId(id);
    if (normalizedId != null) {
      map.set(normalizedId, mergeAttachmentPair(map.get(normalizedId), item));
    }
  });
  return Array.from(map.values());
};

export const attachmentScreenBase = {
  mainView: { flex: 1, backgroundColor: Colors.INWHITE },
  bottomLine: { height: 10 },
  bottomLineTop: { marginBottom: 80 },
  onLine: { alignSelf: alignProps.ITEMSCENTER, marginRight: 10 },
  icon: { marginTop: 2, marginLeft: 4 },
  collapseView: { marginTop: 5 },
  innerView: { marginTop: 8 },
  secondView: { marginTop: 12 },
};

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

export const openPdfAttachment = (navigation, data, workorder = '') => {
  try {
    if (!data?.file_type?.includes(PDF)) return;
    const fileName = data?.attachment_name || data?.filename || data?.file_name || '';
    const filePath = data?.original_file_path || data?.original_path_url || '';
    SubNavigation({
      to: PDFCOMVIEW,
      navigation,
      params: { fileName, filePath, workorder, action: 'view' },
    });
  } catch (err) {}
};

// A bare https blob url with no SAS token 403s when fetched.
const hasSasToken = (u) => typeof u === 'string' && u.startsWith('http') && u.includes('?sv=');

// Resolves a remote, authenticated url for an attachment. Remote-only —
// callers that can use a local copy should check for one first.
export const resolveAttachmentUrl = async (item) => {
  let url = [item?.original_path_url, item?.path_url, item?.original_file_path]
    .find(hasSasToken);

  if (!url) {
    const pathUrl = item?.path_url || item?.file_path;
    const attachId = item?.attachment_id || item?.id;
    if (pathUrl && attachId) {
      url = await getAttachmentSasUrlByPathUrl(pathUrl, attachId);
    }
  }

  return url?.startsWith('http') ? url : null;
};

export const getFilePreviewErrorMessage = (reason) => {
  if (reason === 'offline') return Strings.NOINTERNET;
  if (reason === 'error') return Strings.FILE_PREVIEW_UNAVAILABLE_MSG;
  if (reason === 'downloading') return Strings.FILE_DOWNLOADING_MSG;
  return Strings.UNSUPPORTED_FILE_TYPE_MSG;
};

const inFlightDownloads = new Set();

const localFileExists = async path => {
  const plain = path.replace(/^file:\/\//, '');
  if (await RNFS.exists(plain).catch(() => false)) return true;
  try {
    const decoded = decodeURIComponent(plain);
    return decoded !== plain && await RNFS.exists(decoded).catch(() => false);
  } catch (err) {
    return false;
  }
};

const resolveAttachmentFile = async (item, onUnavailable) => {
  const fileName = item?.attachment_name || item?.filename || item?.file_name || 'Document';
  const cacheName = item?.filename || item?.file_name || item?.attachment_name || 'Document';
  const attachId = item?.attachment_id || item?.id;
  const cachedPath = attachId ? localAttachmentPath(attachId, cacheName) : null;

  if (cachedPath && await RNFS.exists(cachedPath).catch(() => false)) {
    return { fileName, localPath: cachedPath };
  }

  for (const candidate of [item?.original_file_path, item?.path_url, item?.local_file_path]) {
    if (isLocalFilePath(candidate) && !isStaleLocalPath(candidate) && await localFileExists(candidate)) {
      return { fileName, localPath: candidate };
    }
  }

  if (!(await InternetConnectionCheck())) {
    onUnavailable?.('offline');
    return null;
  }

  const sasUrl = await resolveAttachmentUrl(item);
  if (!sasUrl) {
    onUnavailable?.('error');
    return null;
  }

  if (cachedPath) {
    if (inFlightDownloads.has(cachedPath)) {
      onUnavailable?.('downloading');
      return null;
    }
    onUnavailable?.('downloading');
    inFlightDownloads.add(cachedPath);
    try {
      const result = await RNFS.downloadFile({ fromUrl: sasUrl.replace(/ /g, '%20'), toFile: cachedPath }).promise;
      if (result?.statusCode >= 200 && result?.statusCode < 300) {
        return { fileName, localPath: cachedPath };
      }
    } catch (err) {
    } finally {
      inFlightDownloads.delete(cachedPath);
    }
    await RNFS.unlink(cachedPath).catch(() => {});
  }
  return { fileName, sasUrl };
};

// .eml/.msg/.rtf have no native viewer (and for .eml/.msg the system browser
// only downloads raw email content instead of rendering it), and .txt
// deserves an in-app view too — all four open in-app via FilePreviewScreen.
export const openFilePreview = async (navigation, item, onUnavailable) => {
  const resolved = await resolveAttachmentFile(item, onUnavailable);
  if (!resolved) return;

  navigation.navigate(FILEPREVIEW, {
    fileUrl: resolved.localPath || resolved.sasUrl,
    fileName: resolved.fileName,
    fileType: item?.file_type || item?.attachment_type || '',
  });
};

export const openDocumentAttachment = async (item, onUnavailable) => {
  const resolved = await resolveAttachmentFile(item, onUnavailable);
  if (!resolved) return;
  if (!resolved.localPath) {
    onUnavailable?.('error');
    return;
  }
  await FileViewer.open(resolved.localPath).catch(() => onUnavailable?.('unsupported'));
};

export const filterAttachmentsByType = (attachments, type) => {
  if (!attachments?.length) return [];

  return attachments.filter(att => {
    const cat = getFileCategory(att?.file_type)?.toLowerCase();
    const isSignature = cat?.includes(SIGNATURE);
    const isMedia =
      (cat?.includes(SMALLIMAGE) ||
      cat?.includes(SMALLVIDEO) ||
      cat?.includes(SMALLAUDIO)) &&
      !isSignature;

    if (type === "media") {
      return isMedia;
    }

    if (type === "document") {
      // "document" is everything that isn't media/signature — recognized doc/text/
      // pdf/xml types, but also an unrecognized/empty file_type (e.g. an extension
      // Android has no mime mapping for, like .bat). Otherwise such attachments
      // matched neither bucket and silently disappeared from the library entirely.
      return !isMedia && !isSignature;
    }

    return false;
  });
};


// Capture the current iOS Documents dir once — used to detect stale container UUID paths.
// On iOS each app install/reinstall gets a new UUID in the container path
// (e.g. /var/mobile/Containers/Data/Application/<UUID>/Documents). Paths stored in the DB
// from a previous install point to the old UUID and are unreadable by the current app.
const _docDirPrefix = Platform.OS === 'ios' ? RNFS.DocumentDirectoryPath : null;

const isStaleLocalPath = path => {
  if (!path || !_docDirPrefix) return false;
  if (path.startsWith('http') || path.startsWith('file://') || path.startsWith('data:')) return false;
  return (
    path.startsWith('/var/mobile/Containers/Data/Application/') &&
    !path.startsWith(_docDirPrefix)
  );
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

const SERVER_THUMBNAIL_FILE_TYPES = [PICK_MEDIA.VIDEO, PICK_MEDIA.PDF];

const pathKey = p => String(p).split('?')[0].replace(/^file:\/\//, '');

const getServerThumbnailUrl = attachment => {
  const thumb = attachment?.thumbnail_url;
  if (!thumb || typeof thumb !== 'string') return null;
  if (thumb.endsWith('/undefined') || isStaleLocalPath(thumb)) return null;
  const thumbKey = pathKey(thumb);
  const isOriginalFile = [
    attachment?.path_url,
    attachment?.original_path_url,
    attachment?.original_file_path,
  ].some(p => p && pathKey(p) === thumbKey);
  return isOriginalFile ? null : thumb;
};

export const getStaticFileIcon = fileType =>
  fileTypeMapping[fileType] || fileTypeMapping.default;

const toCachedSource = uri => {
  const normalizedUri = normalizeUri(uri);

  // IMPORTANT
  if (imageSourceCache.has(normalizedUri)) {
    return imageSourceCache.get(normalizedUri);
  }

  const source = { uri: normalizedUri };

  // Prevent unbounded memory growth
  if (imageSourceCache.size > 2000) {
    imageSourceCache.clear();
  }

  imageSourceCache.set(normalizedUri, source);

  return source;
};

export const resolveImageSource = (
  attachment,
  fileType,
  _debugTag = '',
) => {
  if (!attachment) {
    return getStaticFileIcon(fileType);
  }

  // Static icons — falls back to the generic file icon for an unrecognized/empty
  // file_type (e.g. an extension Android has no mime mapping for) instead of
  // resolving to `undefined` and rendering nothing.
  if (fileType !== PICK_MEDIA.IMAGE) {
    const serverThumb = SERVER_THUMBNAIL_FILE_TYPES.includes(fileType)
      ? getServerThumbnailUrl(attachment)
      : null;
    return serverThumb ? toCachedSource(serverThumb) : getStaticFileIcon(fileType);
  }

  let uri = null;
  let branch = 'none';

  // Thumbnail priority
  if (attachment?.thumbnail_url) {
    uri = attachment.thumbnail_url;
    branch = 'thumbnail_url';
  }

  // Local cache fallback (mapped field name)
  else if (
    attachment?.local_file_path &&
    !attachment.local_file_path.endsWith('/undefined')
  ) {
    uri = attachment.local_file_path;
    branch = 'local_file_path';
  }

  // Local path fallback — raw DB rows use file_path / path_url instead of local_file_path
  else if (
    attachment?.file_path &&
    !attachment.file_path.startsWith('http') &&
    !attachment.file_path.endsWith('/undefined')
  ) {
    uri = attachment.file_path;
    branch = 'file_path';
  }
  else if (
    attachment?.path_url &&
    !attachment.path_url.startsWith('http') &&
    !attachment.path_url.endsWith('/undefined')
  ) {
    uri = attachment.path_url;
    branch = 'path_url';
  }

  // Original fallback (mapped field name) — skip if pointing to a stale iOS container UUID
  else if (attachment?.original_file_path && !isStaleLocalPath(attachment.original_file_path)) {
    uri = attachment.original_file_path;
    branch = 'original_file_path';
  }

  // Raw DB original fallback — Media Center uses raw DB rows where column is original_path_url
  else if (attachment?.original_path_url) {
    uri = attachment.original_path_url;
    branch = 'original_path_url';
  }

  // Remote SAS fallback — file_path is a SAS URL when the local original_file_path was stale
  // (http file_path is intentionally skipped earlier to prefer local paths, but here all local
  // options have been exhausted so we use it as a last resort over showing a placeholder)
  else if (attachment?.file_path?.startsWith?.('http')) {
    uri = attachment.file_path;
    branch = 'file_path_sas';
  }

  if (!uri) {
    return fileTypeMapping[fileType];
  }

  return toCachedSource(uri);
};





