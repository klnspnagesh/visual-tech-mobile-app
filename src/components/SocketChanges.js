import {Alert, ToastAndroid} from 'react-native';
import {storeLocalDeviceAttachments} from '../services/LocalDeviceStorage';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {insertAttachment} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import db from '../sqlDatabase/SqliteMainDb';
 
// import Toast from 'react-native-toast-message';
 
export const SocketChangesFunction = async data => {
  let tableData = [];
 
  // tableData.push(data);
  console.log(data, 'datadatadata>>>');
  if (data && data[0].tableName !== 'attachment') {
    console.log(data, 'datainneerrr>>');
    const socketData = await insertOrReplaceBulkObjects(data);
    if (socketData === true) {
      // Toast.show({
      //   type: 'success',
      //   text1: 'New data available. Refresh the app.',
      //   props: {style: {backgroundColor: 'green'}},
      // });
    }
  } else {
    let attachments = data?.length > 0 ? data[0].objects : [];
    console.log(attachments, 'socketattachment');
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
 
export const SocketDataDeleteFunction = async data => {
  console.log(data, 'Received data for deletion');
 
  const {tableName, objects} = data;
 
  if (!tableName || !Array.isArray(objects) || objects.length === 0) {
    console.error('Invalid tableName or objects array');
    return;
  }
 
  // Iterate through each object in the objects array
  for (const obj of objects) {
    const conditionStrings = [];
    const values = [];
 
    // Build dynamic conditions for each column in the object
    for (const [key, value] of Object.entries(obj)) {
      conditionStrings.push(`${key} = ?`);
      values.push(value);
    }
 
    // Construct the DELETE query dynamically with conditions
    const conditions = conditionStrings.join(' AND ');
 
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM ${tableName} WHERE ${conditions}`,
        values,
        (_, result) => {
          console.log(`Deleted record from ${tableName} where ${conditions}`);
        },
        error => {
          console.error(
            `Error deleting record from ${tableName} where ${conditions}:`,
            error,
          );
        },
      );
    });
  }
};
 