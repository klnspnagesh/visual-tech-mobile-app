
import React from 'react';
import RNFS from 'react-native-fs';
import FileViewer from 'react-native-file-viewer';
import { normalizeAttachmentId, mergeAttachmentPair, isLocalFilePath } from '../../utils/attachmentIdentity';
import { Image, Platform } from 'react-native';
import FastImage from '@d11/react-native-fast-image';
import { getFileCategory } from "../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils";
import { FILEPREVIEW, PDF, PDFCOMVIEW, PICK_MEDIA, SIGNATURE, SMALLAUDIO, SMALLIMAGE, SMALLVIDEO } from "../../utils/constants";
import { getAttachmentSasUrlByPathUrl, localAttachmentPath } from "../../services/AttachmentServices";
import { SubNavigation } from "../../navigation/SubNavigation";
import Colors from '../../utils/Colors';
import { alignProps } from '../../utils/Values';
import Strings from '../../utils/Strings';
import InternetConnectionCheck from './InternetConnectionCheck';

const FAST_RESIZE_MODE = {
  cover: FastImage.resizeMode.cover,
  contain: FastImage.resizeMode.contain,
  stretch: FastImage.resizeMode.stretch,
  center: FastImage.resizeMode.center,
};

// Renders an attachment thumbnail/grid image. Remote (http/https) sources go
// through FastImage — its native cache (SDWebImage/Glide) loads and decodes
// remote images far faster than the core Image component, which is what made
// a freshly-synced attachment's first render slow. Local file:// sources keep
// the plain Image component: FastImage's `cache`/priority controls are
// network-only and blank a file:// image on iOS, and local reads are already
// fast without it.
export const AttachmentImage = ({ source, style, resizeMode = 'cover', ...rest }) => {
  const uri = source?.uri;
  const isRemote = typeof uri === 'string' && (uri.startsWith('http://') || uri.startsWith('https://'));

  if (isRemote) {
    return (
      <FastImage
        source={{
          uri,
          priority: FastImage.priority.high,
          cache: FastImage.cacheControl.immutable,
        }}
        style={style}
        resizeMode={FAST_RESIZE_MODE[resizeMode] ?? FastImage.resizeMode.cover}
        {...rest}
      />
    );
  }

  return <Image source={source} style={style} resizeMode={resizeMode} {...rest} />;
};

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
    return uri ? { uri: rebuildIosContainerPath(uri) } : undefined;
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

  for (const candidate of [item?.original_file_path, item?.path_url, item?.local_file_path].map(rebuildIosContainerPath)) {
    if (isLocalFilePath(candidate) && await localFileExists(candidate)) {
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

// iOS moves the app's Data container to a new UUID path across launches/updates,
// so any ABSOLUTE path we persisted (e.g. …/Application/<old-UUID>/Documents/
// ninepack/x.jpg) is stale on the next launch — even though the file still lives
// under the CURRENT container's Documents dir. Rebuild the Documents-relative
// tail onto the live DocumentDirectoryPath so the file resolves again. Remote
// URLs, data URIs and Android paths (stable) are returned untouched.
const _IOS_DOCS_MARKER = '/Documents/';
export const rebuildIosContainerPath = path => {
  if (Platform.OS !== 'ios' || !path) return path;
  if (path.startsWith('http') || path.startsWith('data:')) return path;

  const hasScheme = path.startsWith('file://');
  const bare = hasScheme ? path.slice('file://'.length) : path;

  const idx = bare.indexOf(_IOS_DOCS_MARKER);
  if (idx === -1) return path;

  const rel = bare.slice(idx + _IOS_DOCS_MARKER.length);
  const rebuilt = `${_docDirPrefix}/${rel}`;
  if (rebuilt === bare) return path; // already pointing at the current container

  return hasScheme ? `file://${rebuilt}` : rebuilt;
};

const imageSourceCache = new Map();

// Encode URI-structural chars that break local file:// path resolution.
// A literal '#' is the fragment separator, so a filename like
// "TARGET STORE #1437_...jpg" makes both iOS and Android truncate the path to
// ".../TARGET STORE " → ENOENT / blank image. Spaces need encoding too (a bare
// space makes iOS URLWithString: return nil). Remote URLs are already encoded by
// the server (e.g. the '#' arrives as '%231437'), so this is for LOCAL paths only.
const encodeLocalUriChars = uri => uri.replace(/ /g, '%20').replace(/#/g, '%23');

const normalizeUri = uri => {
  if (!uri) return null;

  // Remap stale iOS container paths onto the live Documents dir before anything else
  uri = rebuildIosContainerPath(uri);

  if (
    uri.startsWith('http://') ||
    uri.startsWith('https://') ||
    uri.startsWith('data:')
  ) {
    // Remote/data URI — only spaces need fixing; the server already encoded the rest.
    return uri.replace(/ /g, '%20');
  }

  // Local path (with or without file:// scheme) — encode spaces AND '#'.
  const withScheme = uri.startsWith('file://') ? uri : `file://${uri}`;
  return encodeLocalUriChars(withScheme);
};

// iOS only honors the <Image> `source.cache` control and a `?query` cache-buster
// on its NETWORK image pipeline. Applying either to a file:// URI makes
// NSURLSession fail to resolve the path and <Image> renders a blank/white frame
// — this is why edited attachments went blank on iOS while Android (which ignores
// both) kept working. Remote images are cache-busted by changing the URI key;
// local files are always read fresh from disk, so they need neither.
export const buildCacheBustedUri = (uri, cacheKey) => {
  if (!uri) return uri;
  // Remap stale iOS container paths onto the live Documents dir first
  const remapped = rebuildIosContainerPath(uri);
  if (remapped.startsWith('http://') || remapped.startsWith('https://')) {
    const safe = remapped.replace(/ /g, '%20');
    if (!cacheKey) return safe;
    return `${safe}${safe.includes('?') ? '&' : '?'}t=${cacheKey}`;
  }
  // Local file:// path — encode spaces AND '#' from the REAL path first (a literal
  // '#' inside the actual filename truncates the path early → ENOENT / blank image).
  const encoded = encodeLocalUriChars(remapped);
  if (!cacheKey) return encoded;
  // ninepack now caches an edited attachment's file back into the exact SAME path
  // (the filename must never change — see [[feedback_ninepack_filename_stability]]),
  // so an already-mounted <Image> showing this exact photo when the edit lands has
  // no signal to reload. A '#fragment' does NOT fix this — confirmed on-device that
  // Android's native image cache (Fresco) still serves the pre-edit bitmap even after
  // a full app restart, because a fragment is defined by the URL spec as not part of
  // the resource identity, so Fresco's cache key ignores it. A '?query', unlike a
  // fragment, IS treated as identifying a different resource by Fresco (and is the
  // standard fix for this exact "local file cache never invalidates" issue) — but
  // this codebase has a separately-confirmed iOS bug where a '?query' on a file://
  // URI blanks the image (NSURLSession). So: query-bust on Android only, where it's
  // verified to work. iOS gets a '#fragment' instead: RCTImageCache keys on the
  // full URL string (fragment included) while the file loader reads only the path,
  // so the fragment forces a reload without blanking the image — verified on device
  // (re-editing the same attachment otherwise kept showing the previous edit).
  if (Platform.OS === 'android') {
    return `${encoded}${encoded.includes('?') ? '&' : '?'}v=${cacheKey}`;
  }
  return `${encoded}#v=${cacheKey}`;
};

// Build an <Image> source for a (possibly edited) attachment. For edited remote
// images we bust the cache via the URI key + `cache: 'reload'`; for edited local
// files buildCacheBustedUri appends a harmless '#' fragment instead (no `cache`/
// `?query` control — those blank a file:// image on iOS) — needed now that an
// edited attachment's ninepack file gets overwritten in place rather than
// downloaded to a fresh path (see buildCacheBustedUri).
export const buildEditedImageSource = (imageSource, editTime) => {
  if (!editTime || !imageSource?.uri) return imageSource;
  const { uri } = imageSource;
  if (uri.startsWith('http://') || uri.startsWith('https://')) {
    return { ...imageSource, uri: buildCacheBustedUri(uri, editTime), cache: 'reload' };
  }
  return { ...imageSource, uri: buildCacheBustedUri(uri, editTime) };
};

const SERVER_THUMBNAIL_FILE_TYPES = [PICK_MEDIA.VIDEO, PICK_MEDIA.PDF];

const pathKey = p => String(p).split('?')[0].replace(/^file:\/\//, '');

const getServerThumbnailUrl = attachment => {
  const thumb = attachment?.thumbnail_url;
  if (!thumb || typeof thumb !== 'string') return null;
  if (thumb.endsWith('/undefined')) return null;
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

  // Original fallback (mapped field name). A stale iOS container path is no longer
  // skipped — normalizeUri() rebuilds it onto the live Documents dir.
  else if (attachment?.original_file_path) {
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

// originalWoDownLoadAttachments keeps the REMOTE thumbnail_url in the DB on
// purpose (iOS edit refresh, see its comment), so offline a photo tile only
// loads if FastImage cached it while online. A card first shown offline (e.g.
// the user stayed on the Dashboard until the signal dropped) never was, so
// fall back to the downloaded original. local_file_path is skipped: it carries
// a '?v=' cache-buster, and a '?query' on a file:// URI blanks it on iOS.
const LOCAL_IMAGE_FALLBACK_FIELDS = ['original_file_path', 'original_path_url', 'file_path', 'path_url'];

export const resolveLocalImageFallback = attachment => {
  const path = LOCAL_IMAGE_FALLBACK_FIELDS
    .map(field => attachment?.[field])
    .find(p => isLocalFilePath(p) && !p.endsWith('/undefined'));
  return path ? toCachedSource(path) : null;
};





