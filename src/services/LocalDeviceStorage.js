import ReactNativeBlobUtil from 'react-native-blob-util';
import RNFS from 'react-native-fs';
import {Platform} from 'react-native';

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
  attachmentId ? `${attachmentId}_${fileName}` : fileName;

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

export const downloadAttachmentToCache = async (sasUrl, fileName, attachmentId = null, forceRefresh = false) => {
  const baseDir =
    Platform.OS === 'android'
      ? RNFS.ExternalDirectoryPath
      : RNFS.DocumentDirectoryPath;
  const folderPath = `${baseDir}/ninepack`;
  await RNFS.mkdir(folderPath);
  const filePath = `${folderPath}/${cacheKeyFor(attachmentId, fileName)}`;
  const exists = !forceRefresh && await RNFS.exists(filePath);
  if (!exists) {
    const safeUrl = sasUrl.replace(/ /g, '%20');
    await RNFS.downloadFile({ fromUrl: safeUrl, toFile: filePath }).promise;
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
