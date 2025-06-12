import {storeLocalDeviceAttachments} from '../services/LocalDeviceStorage';
import {insertAttachment} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import socketInsertBulkObjects from '../sqlDatabase/SocketDBComponents/SocketDownloadDb';
import db from '../sqlDatabase/SqliteMainDb';

export const SocketChangesFunction = async (data, saveFlagForSocketRender) => {
  let tableData = [];

  if (Array.isArray(data) && data[0].tableName !== 'attachment') {
    const socketData = await socketInsertBulkObjects(
      data,
      saveFlagForSocketRender,
    );
    return socketData;
  } else {
    let attachments = data[0]?.objects ? data[0]?.objects : [];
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
    data[0]?.tableName !== 'work_order_equipment' &&
      (await saveFlagForSocketRender({
        flag: true,
        data: data,
      }));
    return true;
  }
};

export const SocketDataDeleteFunction = async (
  data,
  saveFlagForSocketRender,
) => {
  const {tableName, objects} = data;
  if (!tableName || !Array.isArray(objects) || objects.length === 0) {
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
        async (_, result) => {
          if (result.rowsAffected > 0) {
            await saveFlagForSocketRender({flag: true, data});
          }
        },
        error => {},
      );
    });
  }
};
