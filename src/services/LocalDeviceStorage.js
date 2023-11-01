import RNFetchBlob from 'rn-fetch-blob';
import RNFS from 'react-native-fs';

// Function to store local device attachments
export const storeLocalDeviceAttachments = (fileName, base64ImageData) => {
  const folderName = 'ninepack';

  // Get the external storage directory (you can change the location as needed)
  const externalDir = RNFS.ExternalDirectoryPath;
  const folderPath = `${externalDir}/${folderName}`;
  const filePath = `${folderPath}/${fileName}`;

  // Check if the folder exists; if not, create it
  RNFS.mkdir(folderPath)
    .then(() => {
      // Write the base64 image data to the file
      RNFetchBlob.fs.writeStream(filePath, 'base64')
        .then((stream) => {
          stream.write(base64ImageData, 'base64');
          return stream.close();
        })
        .then(() => {
          console.log(`Image stored at ${filePath}`);

          // Now, read the file in base64
          RNFetchBlob.fs.readFile(filePath, 'base64')
            .then((fileContents) => {
              console.log('Read file contents in base64:', fileContents);
            })
            .catch((error) => {
              console.error('Error reading file in base64:', error);
            });
        })
        .catch((error) => {
          console.error('Error writing image:', error);
        });
    })
    .catch((error) => {
      console.error('Error creating folder:', error);
    });
};
