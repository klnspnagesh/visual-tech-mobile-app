import {ToastAndroid} from 'react-native';
import {storeLocalDeviceAttachments} from '../services/LocalDeviceStorage';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {insertAttachment} from '../sqlDatabase/LocalDbComponents/DbAttachments';

import Toast from 'react-native-toast-message';

export const SocketChangesFunction = async data => {
  let tableData = [];

  // tableData.push(data);
  // console.log(tableData, 'line111');
  if (data.tableName !== 'attachment') {
    const socketData = await insertOrReplaceBulkObjects(data);
    if (socketData === true) {
      Toast.show({
        type: 'success',
        text1: 'New data available. Refresh the app.',
        props: {style: {backgroundColor: 'green'}},
      });
    }
  } else {
    let attachments = data.objects;
    for (const attachment of attachments) {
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
    }
  }
};
