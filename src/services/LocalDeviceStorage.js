import ReactNativeBlobUtil from 'react-native-blob-util';
import RNFS from 'react-native-fs';
import {Platform} from 'react-native';
import {getUserFromStorageAsync} from './LocalStorage';
import {rehomeIosPath, sniffImageMime} from '../utils/MediaUri';

const DEFAULT_PARTS_LOGO = require('../assets/Images/nlogo.png');

// The company logo is written once at login (PostLoginSync.storeLogo) and its
// absolute path is kept in AsyncStorage. On iOS that path names the app's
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

// Image source for the parts placeholder logo: the downloaded company logo,
// or the bundled nlogo.png when there isn't one on this device. The logo is
// often an SVG (saved under a .jpg name), which <Image> can't decode, so an
// SVG comes back as a data URI that PartImage renders with react-native-svg.
export const getCompanyLogoSource = async () => {
  const path = await getCompanyLogoPath();
  if (!path) return DEFAULT_PARTS_LOGO;
  try {
    const base64 = await RNFS.readFile(path, 'base64');
    if (sniffImageMime(base64) === 'image/svg+xml') {
      return {uri: `data:image/svg+xml;base64,${base64}`};
    }
  } catch (error) {
    console.warn('getCompanyLogoSource failed:', error);
  }
  return {uri: `file://${path}`};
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
 
export const downloadThumbnailAttachmentToCache = async (thumbSasUrl, fileName) => {
  const baseDir =
    Platform.OS === 'android'
      ? RNFS.ExternalDirectoryPath
      : RNFS.DocumentDirectoryPath;
  const folderPath = `${baseDir}/ninepack`;
  await RNFS.mkdir(folderPath);
  const filePath = `${folderPath}/${fileName}`;
  const exists = await RNFS.exists(filePath);
  if (!exists) {
    // Encode literal spaces so iOS NSURLSession doesn't reject the URL
    const safeUrl = thumbSasUrl.replace(/ /g, '%20');
    await RNFS.downloadFile({ fromUrl: safeUrl, toFile: filePath }).promise;
  }
  return filePath;
};

// RNFS defaults (5s connect, 15s read) abort large files on slow hosts or
// patchy mobile data — a 38 MB manual takes minutes and any 15s stall killed
// it. readTimeout is an idle timeout (no bytes for that long), not a total cap.
const DOWNLOAD_TIMEOUTS = {
  connectionTimeout: 30000,
  readTimeout: 60000,
  backgroundTimeout: 30 * 60 * 1000,
};
const MAX_DOWNLOAD_RESUMES = 3;

// A cached file is reused only if it's non-empty and, for PDFs, ends with the
// %%EOF trailer — an interrupted Android download used to leave a truncated
// file at the final path that every later open then reused.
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
 * settles the promise — without a handler the caller waited forever. Resume a
 * few times, then fail. Cancelling via `stopDownload` takes the same iOS path,
 * so a cancelled job rejects instead of resuming.
 *
 * @returns {{ jobId: number, cancel: () => void, promise: Promise<object> }}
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
    // iOS only emits progress once begin has recorded the status code.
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

/**
 * Downloads a file into the app's ninepack folder (or reuses a valid cached
 * copy) and resolves with its local path. Downloads to a temporary file and
 * only moves it into place after a 2xx response with data, so a failed or
 * partial download never masquerades as the cached file.
 *
 * @param {string} sasUrl
 * @param {string} fileName
 * @param {{ onProgress?: (p: { bytesWritten: number, contentLength: number }) => void,
 *           onStart?: (job: { cancel: () => void }) => void }} [options]
 */
export const downloadAttachmentToCache = async (sasUrl, fileName, { onProgress, onStart } = {}) => {
  const baseDir =
    Platform.OS === 'android'
      ? RNFS.ExternalDirectoryPath
      : RNFS.DocumentDirectoryPath;
  const folderPath = `${baseDir}/ninepack`;
  await RNFS.mkdir(folderPath);
  const filePath = `${folderPath}/${fileName}`;
  if (await RNFS.exists(filePath)) {
    if (await isUsableCachedFile(filePath)) return filePath;
    await RNFS.unlink(filePath).catch(() => {});
  }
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
    await RNFS.moveFile(tempPath, filePath);
  } catch (error) {
    await RNFS.unlink(tempPath).catch(() => {});
    throw error;
  }
  return filePath;
};

export const downloadMasterForms = async (sasUrl, fileName) => {
  const baseDir =
    Platform.OS === 'android'
      ? RNFS.ExternalDirectoryPath
      : RNFS.DocumentDirectoryPath;
  const folderPath = `${baseDir}/ninepack`;
  await RNFS.mkdir(folderPath);
  const filePath = `${folderPath}/${fileName}`;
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
