import RNFetchBlob from 'rn-fetch-blob';
import RNFS from 'react-native-fs';

export const storeLocalDeviceAttachments = async (
  fileName,
  base64ImageData,
) => {
  console.log(fileName, base64ImageData, 'storeLocalDeviceAttachments');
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
    await stream.write(base64ImageData, 'base64');
    await stream.close();
    console.log(`Image stored at ${filePath}`);
    return filePath;
    // Now, read the file in base64
    // const files = await RNFetchBlob.fs.ls(folderPath);
    // console.log('List of files and subfolders:', files);

    // // You can iterate through the list and read the contents of each file if needed
    // const localDbAttachmentsArr = [];

    // for (const file of files) {
    //   const filePathh = `${folderPath}/${file}`;
    //   const fileContents = await RNFetchBlob.fs.readFile(filePathh, 'base64');
    //   console.log(`Read file contents of ${file} in base64:`, fileContents);
    //   localDbAttachmentsArr.push(fileContents);
    // }

    // console.log(localDbAttachmentsArr, 'localDbAttachmentsArr');
  } catch (error) {
    console.error('Error:', error);
  }
};

export const ReadFilesFromLocalStorage = async filepath => {
  // const folderName = 'ninepack';

  // // Get the external storage directory (you can change the location as needed)
  // const externalDir = RNFS.ExternalDirectoryPath;
  // const folderPath = `${externalDir}/${folderName}`;
  // const filePath = `${folderPath}/${fileName}`;

  try {
    // Check if the folder exists; if not, create it

    // const files = await RNFetchBlob.fs.ls(folderPath);
    // console.log('List of files and subfolders:', files);

    // // You can iterate through the list and read the contents of each file if needed
    // const localDbAttachmentsArr = [];

    // for (const file of files) {
    const filePathh = filepath;
    const fileContents = await RNFetchBlob.fs.readFile(filePathh, 'base64');
    console.log(`Read file contents of in base64:`, fileContents);
    return fileContents;
    // }
  } catch (error) {
    console.error('Error:', error);
  }
};

// Function to store local device attachments
// export const storeLocalDeviceAttachments = async (fileName, base64ImageData) => {
//   console.log(fileName, base64ImageData, 'storeLocalDeviceAttachments');
//   const folderName = 'ninepack';

//   // Get the external storage directory (you can change the location as needed)
//   const externalDir = RNFS.ExternalDirectoryPath;
//   const folderPath = `${externalDir}/${folderName}`;
//   const filePath = `${folderPath}/${fileName}`;

//   // Check if the folder exists; if not, create it
//   RNFS.mkdir(folderPath)
//     .then(() => {
//       // Write the base64 image data to the file
//       RNFetchBlob.fs
//         .writeStream(filePath, 'base64')
//         .then(stream => {
//           stream.write(base64ImageData, 'base64');
//           return stream.close();
//         })
//         .then(() => {
//           console.log(`Image stored at ${filePath}`);

//           // Now, read the file in base64
//           RNFetchBlob.fs
//             .ls(folderPath)
//             .then(files => {
//               console.log('List of files and subfolders:', files);

//               // You can iterate through the list and read the contents of each file if needed
//               for (const file of files) {
//                 const filePath = `${folderPath}/${file}`;
//                 RNFetchBlob.fs
//                   .readFile(filePath, 'base64')
//                   .then(fileContents => {
//                     console.log(
//                       `Read file contents of ${file} in base64:`,
//                       fileContents,
//                     );
//                     let localDbAttachmentsArr =
//                       localDbAttachmentsArr.push(fileContents);
//                     console.log(localDbAttachmentsArr, 'localDbAttachmentsArr');
//                   })
//                   .catch(error => {
//                     console.error(
//                       `Error reading file ${file} in base64:`,
//                       error,
//                     );
//                   });
//               }
//             })
//             .catch(error => {
//               console.error('Error listing folder contents:', error);
//             });
//         })
//         .catch(error => {
//           console.error('Error writing image:', error);
//         });
//     })
//     .catch(error => {
//       console.error('Error creating folder:', error);
//     });
// };
