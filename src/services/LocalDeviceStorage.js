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
