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

export const downloadAttachmentToCache = async (sasUrl, fileName) => {
  const baseDir =
    Platform.OS === 'android'
      ? RNFS.ExternalDirectoryPath
      : RNFS.DocumentDirectoryPath;
  const folderPath = `${baseDir}/ninepack`;
  await RNFS.mkdir(folderPath);
  const filePath = `${folderPath}/${fileName}`;
  const exists = await RNFS.exists(filePath);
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
