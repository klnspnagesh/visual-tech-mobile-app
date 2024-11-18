import RNFetchBlob from 'rn-fetch-blob';
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

export const storeLocalDeviceAttachments = async (
  fileName,
  base64ImageData,
) => {
  const folderName = 'ninepack';

  // Get the external storage directory (you can change the location as needed)
  const isAndroid = Platform.OS === 'android';
  const baseDir = isAndroid ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath;
  // const externalDir = RNFS.ExternalDirectoryPath;
  const folderPath = `${baseDir}/${folderName}`;
  const filePath = `${folderPath}/${fileName}`;

  try {
    // Check if the folder exists; if not, create it
    await RNFS.mkdir(folderPath);

    // Check if the file exists
    const fileExists = await RNFS.exists(filePath);

    if (!fileExists) {
      // Write the base64 image data to the file
      const stream = await RNFetchBlob.fs.writeStream(filePath, 'base64');
      await stream.write(base64ImageData, 'base64');
      await stream.close();
    }

    return filePath;
  } catch (error) {
    // Handle errors

    throw error;
  }
};

export const ReadFilesFromLocalStorage = async filepath => {
  console.log(filepath, 'pathurl');
  try {
    const filePathh = filepath;
    const fileContents = await RNFetchBlob.fs.readFile(filePathh, 'base64');
    console.log(fileContents, 'line4222');
    return fileContents;
  } catch (error) {}
};
