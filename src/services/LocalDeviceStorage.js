import RNFetchBlob from 'rn-fetch-blob';
import RNFS from 'react-native-fs';

export const storeLocalDeviceAttachments = async (
  fileName,
  base64ImageData,
) => {
  console.log(base64ImageData, 'line9base64data');
  const folderName = 'ninepack';

  // Get the external storage directory (you can change the location as needed)
  const externalDir = RNFS.ExternalDirectoryPath;
  const folderPath = `${externalDir}/${folderName}`;
  const filePath = `${folderPath}/${fileName}`;

  try {
    // Check if the folder exists; if not, create it
    await RNFS.mkdir(folderPath);

    // Write the base64 image data to the file
    const stream = await RNFetchBlob.fs.writeStream(filePath, 'base64');
    console.log(stream, base64ImageData, 'stream');
    await stream.write(base64ImageData, 'base64');
    await stream.close();
    return filePath;
  } catch (error) {
    console.error('Error:', error);
  }
};

export const ReadFilesFromLocalStorage = async filepath => {
  try {
    const filePathh = filepath;
    const fileContents = await RNFetchBlob.fs.readFile(filePathh, 'base64');
    return fileContents;
  } catch (error) {
    console.error('Error:', error);
  }
};
