import {ToastAndroid} from 'react-native';
import {storeLocalDeviceAttachments} from '../services/LocalDeviceStorage';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {insertAttachment} from '../sqlDatabase/LocalDbComponents/DbAttachments';

import Toast from 'react-native-toast-message';

export const SocketChangesFunction = async data => {
  console.log(data, 'line099');
  Toast.show({
    type: 'success',
    text1: 'New data available. Refresh the app.',
    // duration: 5000,
    // text2: 'This is some something 👋',
  });
  //   console.log(data, 'socketchanges');
  let tableData = [];
  tableData.push(data);
  if (data.tableName !== 'attachment') {
    const socketData = await insertOrReplaceBulkObjects(tableData);
    console.log(socketData, 'line0777777');
    if (socketData === true) {
      Toast.show({
        type: 'success',
        text1: 'New data available. Refresh the app.',

        // text2: 'This is some something 👋',
      });
      // Toast.showWithGravity(
      //   'New data available. Refresh the app.',
      //   Toast.LONG,
      //   Toast.TOP,
      // );
    }
  } else {
    let attachments = data.objects;
    for (const attachment of attachments) {
      //   for (const operation of attachment) {
      // Perform operations on each attachment
      // For example:
      // const result = await performOperation(operation, attachment);
      const localfileattachmentsthumbnail = await storeLocalDeviceAttachments(
        attachment.filename,
        attachment.thumbnail_content,
      );
      const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
        'original_' + attachment.filename,
        attachment.content,
      );

      const attachmentsUpload = await insertAttachment(
        attachment,
        localfileattachmentsthumbnail,
        localfileattachmentsoriginal,
      );
      //   }
      // Write the file to external storage, if not already exists
    }
  }
};
