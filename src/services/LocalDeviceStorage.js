import ReactNativeBlobUtil from 'react-native-blob-util';
import RNFS from 'react-native-fs';
import {Platform} from 'react-native';
import {getUserFromStorageAsync} from './LocalStorage';
import {rehomeIosPath, sniffImageMime} from '../utils/MediaUri';
import {NINE_PACK_LOGO} from '../components/atoms/NinePackLogo';
import {NINE_PACK_LOGO_SVG_STRING} from '../components/atoms/NinePackLogoSvgString';

// const DEFAULT_PARTS_LOGO = require('../assets/Images/nlogo.png');

// The company logo is written once at login (PostLoginSync.storeLogo) and its
// absolute path is kept in app storage (store/appStorage.js). On iOS that path names the app's
// data-container UUID, which changes on every install/update (and simulator
// rebuild), so the stored path can point at a folder that no longer exists.
// Try the stored path, its iOS re-homed form, then the current default
// location, and return the first that exists — or null.
export const getCompanyLogoPath = async () => {
  try {
    const stored = await getUserFromStorageAsync('companyLogo');
    const baseDir =
      Platform.OS === 'android'
        ? RNFS.ExternalDirectoryPath
        : RNFS.DocumentDirectoryPath;
    const candidates = [];
    if (typeof stored === 'string' && stored.length > 0) {
      const raw = stored.replace(/^file:\/\//, '');
      candidates.push(raw, rehomeIosPath(raw));
    }
    candidates.push(`${baseDir}/ninepack/CompanyLogo.jpg`);
    for (const path of candidates) {
      if (path && (await RNFS.exists(path))) return path;
    }
  } catch (error) {
    console.warn('getCompanyLogoPath failed:', error);
  }
  return null;
};

const IMAGE_MIME_EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/bmp': 'bmp',
};

// file:// URI of a copy of the company logo in the cache directory, named by
// the logo file's size and mtime: a new tenant's logo gets a new name (and so
// a fresh image-cache entry), while the same logo keeps reusing one copy. The
// cache directory is wiped at logout. Null if the copy can't be made.
const companyLogoCopyUri = async (path, mime) => {
  let copyPath = null;
  try {
    const {size, mtime} = await RNFS.stat(path);
    const stamp = new Date(mtime).getTime() || 0;
    const ext = IMAGE_MIME_EXTENSIONS[mime] || 'jpg';
    copyPath = `${RNFS.CachesDirectoryPath}/CompanyLogo_${size}_${stamp}.${ext}`;
    if (!(await RNFS.exists(copyPath))) {
      // Logout unlinks the whole cache directory, so make sure it's back.
      await RNFS.mkdir(RNFS.CachesDirectoryPath);
      // Copy under a temporary name and rename it into place, so a screen
      // asking at the same moment never gets a half-written copy.
      const tempPath = `${copyPath}.${Date.now()}${Math.random().toString(36).slice(2, 8)}.tmp`;
      try {
        await RNFS.copyFile(path, tempPath);
        await RNFS.moveFile(tempPath, copyPath);
      } finally {
        await RNFS.unlink(tempPath).catch(() => {});
      }
    }
    return `file://${copyPath}`;
  } catch (error) {
    // Another screen made the same copy first (iOS won't move onto an
    // existing file): that copy is complete, so use it.
    if (copyPath && (await RNFS.exists(copyPath).catch(() => false))) {
      return `file://${copyPath}`;
    }
    console.warn('companyLogoCopyUri failed:', error);
    return null;
  }
};

// Image source for the parts placeholder logo: the downloaded company logo,
// or NINE_PACK_LOGO when there isn't one on this device (renderers draw
// <NinePackLogo> for it). The logo is
// often an SVG (saved under a .jpg name), which <Image> can't decode, so an
// SVG comes back as a data URI that PartImage renders with react-native-svg.
export const getCompanyLogoSource = async () => {
  const path = await getCompanyLogoPath();
  // if (!path) return DEFAULT_PARTS_LOGO;
  if (!path) return NINE_PACK_LOGO;
  try {
    const base64 = await RNFS.readFile(path, 'base64');
    // Every logo is saved at the same path, so a file:// source is served from
    // the image cache and a new tenant's logo would show the previous one's.
    // An SVG goes out as a data URI (keyed by its content); any other image as
    // a copy named after the file's size and mtime, so lists of cards share one
    // cached decode instead of each decoding the inline base64.
    const mime = sniffImageMime(base64);
    if (mime === 'image/svg+xml') {
      return {uri: `data:${mime};base64,${base64}`};
    }
    if (mime) {
      const copyUri = await companyLogoCopyUri(path, mime);
      if (copyUri) return {uri: copyUri};
      return {uri: `data:${mime};base64,${base64}`};
    }
  } catch (error) {
    console.warn('getCompanyLogoSource failed:', error);
  }
  return {uri: `file://${path}`};
};

// The 9 Pack logo as a file:// URI, for the image viewer (WoListImageScreen),
// which needs a real file to show, download and share. <NinePackLogo> is a
// component, so its markup is written to the cache directory; rewritten each
// time so it never lags behind NINE_PACK_LOGO_SVG_STRING.
export const getNinePackLogoFileUri = async () => {
  const path = `${RNFS.CachesDirectoryPath}/9PackLogo.svg`;
  try {
    await RNFS.writeFile(path, NINE_PACK_LOGO_SVG_STRING, 'utf8');
    return `file://${path}`;
  } catch (error) {
    console.warn('getNinePackLogoFileUri failed:', error);
    return null;
  }
};

export const storeLocalDeviceAttachments = async (
  fileName,
  base64ImageData,
) => {
  const folderName = 'ninepack';

  // Use correct base directory per platform
  const baseDir =
    Platform.OS === 'android'
      ? RNFS.ExternalDirectoryPath
      : RNFS.DocumentDirectoryPath;

  const folderPath = `${baseDir}/${folderName}`;
  const filePath = `${folderPath}/${fileName}`;
 
  try {
    // Make sure the folder exists
    await RNFS.mkdir(folderPath);

    // If a file exists and is a signature/pdf, delete it first
    const fileExists = await RNFS.exists(filePath);
    if (fileExists && (filePath.includes('signature') || filePath.includes('.pdf'))) {
      await RNFS.unlink(filePath);
    }

    // Write the base64 data to file
    if (base64ImageData) {
      await RNFS.writeFile(filePath, base64ImageData, 'base64');
    }
    return filePath;
  } catch (error) {
    console.error('Error saving signature:', error);
    throw error;
  }
};
 
// Two attachments on different work orders (or a work order + its customer) can
// legitimately share the same file_name — plain-filename keys collided and one
// attachment's cached bytes silently stood in for another's. attachment_id is
// unique per physical file, so it's included in the key whenever the caller has
// it (matching the same convention queueAttachmentsForDownload/AttachmentServices
// already use for the same reason). Callers that don't pass one keep the old,
// collision-prone behavior rather than breaking outright.
const cacheKeyFor = (attachmentId, fileName) =>
  attachmentId && (typeof attachmentId === 'string' || typeof attachmentId === 'number')
    ? `${attachmentId}_${fileName}`
    : fileName;

export const clearAttachmentCache = async (fileName, attachmentId = null) => {
  if (!fileName) return;
  const baseDir = Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath;
  const ninepackDir = `${baseDir}/ninepack`;
  const key = cacheKeyFor(attachmentId, fileName);
  await RNFS.unlink(`${ninepackDir}/${key}`).catch(() => {});
  await RNFS.unlink(`${ninepackDir}/thumb_${key}`).catch(() => {});
};

// forceRefresh: an existing file at this path means "already cached" for a
// brand-new attachment, but the path doesn't change when only an existing
// attachment's content is edited — without this, a pull-to-refresh after
// someone else's edit would see the stale file and never re-fetch it.
export const downloadThumbnailAttachmentToCache = async (thumbSasUrl, fileName, attachmentId = null, forceRefresh = false) => {
  const baseDir =
    Platform.OS === 'android'
      ? RNFS.ExternalDirectoryPath
      : RNFS.DocumentDirectoryPath;
  const folderPath = `${baseDir}/ninepack`;
  await RNFS.mkdir(folderPath);
  const filePath = `${folderPath}/${cacheKeyFor(attachmentId, fileName)}`;
  const exists = !forceRefresh && await RNFS.exists(filePath);
  if (!exists) {
    // Encode literal spaces so iOS NSURLSession doesn't reject the URL
    const safeUrl = thumbSasUrl.replace(/ /g, '%20');
    await RNFS.downloadFile({ fromUrl: safeUrl, toFile: filePath }).promise;
  }
  return filePath;
};

const DOWNLOAD_TIMEOUTS = {
  connectionTimeout: 30000,
  readTimeout: 60000,
  backgroundTimeout: 30 * 60 * 1000,
};
const MAX_DOWNLOAD_RESUMES = 3;

// A cached file is reused only if it's non-empty and, for PDFs, ends with the
// %%EOF trailer — an interrupted download or an HTTP error body (e.g. an
// expired SAS link) saved at the final path would otherwise be reused forever.
const isUsableCachedFile = async filePath => {
  try {
    const size = Number((await RNFS.stat(filePath)).size);
    if (!(size > 0)) return false;
    if (!/\.pdf$/i.test(filePath)) return true;
    const tailLength = Math.min(size, 1024);
    const tail = await RNFS.read(filePath, tailLength, size - tailLength, 'ascii');
    return tail.includes('%%EOF');
  } catch {
    return false;
  }
};

/**
 * Downloads `fromUrl` to `toFile` and settles on every path.
 *
 * On iOS, when a download times out or loses the connection and the server
 * supports range requests, RNFS only fires its `resumable` callback and never
 * settles the promise — without a handler the caller waits forever. Resume a
 * few times, then fail.
 */
const startDownload = (fromUrl, toFile, { onProgress } = {}) => {
  let resumes = 0;
  let cancelled = false;
  let rejectInterrupted;
  const interrupted = new Promise((_, reject) => {
    rejectInterrupted = reject;
  });
  const job = RNFS.downloadFile({
    fromUrl,
    toFile,
    ...DOWNLOAD_TIMEOUTS,
    progressInterval: 500,
    begin: () => {},
    progress: onProgress
      ? ({ bytesWritten, contentLength }) => onProgress({ bytesWritten, contentLength })
      : undefined,
    resumable: () => {
      if (cancelled) {
        rejectInterrupted(new Error('Download cancelled'));
      } else if (resumes < MAX_DOWNLOAD_RESUMES) {
        resumes += 1;
        RNFS.resumeDownload(job.jobId);
      } else {
        rejectInterrupted(new Error('Download interrupted'));
      }
    },
  });
  const promise = Promise.race([job.promise, interrupted]).catch(error => {
    throw cancelled ? Object.assign(new Error('Download cancelled'), { cancelled: true }) : error;
  });
  return {
    jobId: job.jobId,
    cancel: () => {
      cancelled = true;
      RNFS.stopDownload(job.jobId);
    },
    promise,
  };
};

// Downloads in flight, keyed by destination path. Callers asking for the same
// file share one download instead of racing on the same temporary file.
const inFlightDownloads = new Map();

const downloadToPath = async (sasUrl, filePath, forceRefresh = false, { onProgress, onStart } = {}) => {
  if (!forceRefresh && await RNFS.exists(filePath) && await isUsableCachedFile(filePath)) {
    return filePath;
  }
  // Download to a temporary file and only move it into place after a 2xx
  // response with data, so a failed or partial download never becomes the
  // cached file.
  const tempPath = `${filePath}.download`;
  await RNFS.unlink(tempPath).catch(() => {});
  const safeUrl = sasUrl.replace(/ /g, '%20');
  const job = startDownload(safeUrl, tempPath, { onProgress });
  onStart?.({ cancel: job.cancel });
  try {
    const { statusCode } = await job.promise;
    if (!(statusCode >= 200 && statusCode < 300)) {
      throw new Error(`Download failed (HTTP ${statusCode})`);
    }
    if (!(Number((await RNFS.stat(tempPath)).size) > 0)) {
      throw new Error('Download failed (empty file)');
    }
    await RNFS.unlink(filePath).catch(() => {});
    await RNFS.moveFile(tempPath, filePath);
  } catch (error) {
    await RNFS.unlink(tempPath).catch(() => {});
    throw error;
  }
  return filePath;
};

// A form or attachment name can hold a path separator (AI-generated forms like
// "Low Production/Freeze-up"); used as-is it points into a folder that doesn't
// exist and the download fails.
export const toLocalFileName = fileName => String(fileName ?? '').replace(/[/\\]/g, '_');

// Where downloadAttachmentToCache keeps `fileName`. A file saved here by other
// means (e.g. a manual fetched through a WebView) is reused by later calls.
export const attachmentCachePath = async (fileName, attachmentId = null) => {
  const baseDir =
    Platform.OS === 'android'
      ? RNFS.ExternalDirectoryPath
      : RNFS.DocumentDirectoryPath;
  const folderPath = `${baseDir}/ninepack`;
  await RNFS.mkdir(folderPath);
  return `${folderPath}/${cacheKeyFor(attachmentId, toLocalFileName(fileName))}`;
};

export const downloadAttachmentToCache = async (sasUrl, fileName, attachmentId = null, forceRefresh = false, callbacks = {}) => {
  const filePath = await attachmentCachePath(fileName, attachmentId);
  if (!inFlightDownloads.has(filePath)) {
    inFlightDownloads.set(
      filePath,
      downloadToPath(sasUrl, filePath, forceRefresh, callbacks).finally(() => inFlightDownloads.delete(filePath)),
    );
  }
  return inFlightDownloads.get(filePath);
};

export const downloadMasterForms = async (sasUrl, fileName) => {
  const baseDir =
    Platform.OS === 'android'
      ? RNFS.ExternalDirectoryPath
      : RNFS.DocumentDirectoryPath;
  const folderPath = `${baseDir}/ninepack`;
  await RNFS.mkdir(folderPath);
  const filePath = `${folderPath}/${toLocalFileName(fileName)}`;
  const safeUrl = sasUrl.replace(/ /g, '%20');
  await RNFS.downloadFile({ fromUrl: safeUrl, toFile: filePath }).promise;
  return filePath;
};

export const ReadFilesFromLocalStorage = async filepath => {
  try {

    let localPath = decodeURIComponent(filepath);
    localPath = filepath.startsWith('file://')
      ? filepath.replace('file://', '')
      : filepath;
    const fileContents = await ReactNativeBlobUtil.fs.readFile(localPath, 'base64');
    return fileContents;
  } catch (error) {
    console.error('Failed to read file:', error);
    return null;
  }
};
