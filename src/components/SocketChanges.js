import {storeLocalDeviceAttachments} from '../services/LocalDeviceStorage';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {insertAttachment} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import db from '../sqlDatabase/SqliteMainDb';
import NetInfo from '@react-native-community/netinfo';

export const SocketChangesFunction = async data => {
  const netState = await NetInfo.fetch();

  if (!netState.isConnected) {
    console.log('No internet connection');
    return false; // or handle offline case as required
  }

  if (data && data.tableName !== 'attachment') {
    const socketData = await insertOrReplaceBulkObjects(data);
    return socketData;
  } else {
    const attachments = data?.objects || [];

    for (const attachment of attachments) {
      const localfileattachmentsthumbnail = await storeLocalDeviceAttachments(
        attachment.filename,
        attachment.thumbnail_content,
      );
      const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
        'original_' + attachment.filename,
        attachment.content,
      );

      await insertAttachment(
        attachment,
        localfileattachmentsthumbnail,
        localfileattachmentsoriginal,
      );
    }
    return true;
  }
};

export const SocketDataDeleteFunction = async (
  data,
  saveFlagForSocketRender,
) => {
  const netState = await NetInfo.fetch();

  if (!netState.isConnected) {
    console.log('No internet connection');
    return false; // Handle this as needed (e.g., throw error, show alert, etc.)
  }

  const {tableName, objects} = data;
  if (!tableName || !Array.isArray(objects) || objects.length === 0) {
    return;
  }

  for (const obj of objects) {
    const conditionStrings = [];
    const values = [];

    for (const [key, value] of Object.entries(obj)) {
      conditionStrings.push(`${key} = ?`);
      values.push(value);
    }

    const conditions = conditionStrings.join(' AND ');

    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM ${tableName} WHERE ${conditions}`,
        values,
        async (_, result) => {
          await saveFlagForSocketRender({flag: true, data});
        },
        error => {
          console.error('Deletion error:', error);
        },
      );
    });
  }
};
