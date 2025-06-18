import {storeLocalDeviceAttachments} from '../services/LocalDeviceStorage';
import {insertAttachment} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import socketInsertBulkObjects from '../sqlDatabase/SocketDBComponents/SocketDownloadDb';
import db from '../sqlDatabase/SqliteMainDb';
import { PREFERENCES } from '../utils/constants';
import Strings from '../utils/Strings';

export const SocketChangesFunction = async (data, saveFlagForSocketRender) => {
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
    await saveFlagForSocketRender({
      flag: true,
      data: data,
    });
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

const upsertDivision = (data_object, preference_type,) => {
  const columnMap = {
    workorder: PREFERENCES.WorkOrder,
    equipment: PREFERENCES.Equipment,
    customer: PREFERENCES.Customer,
    contact: PREFERENCES.Contact,
  };
  
  const columnName = columnMap[preference_type?.toLowerCase()];
  const division_id = data_object?.division_id;
  const preference_data = data_object[columnName];
  if (!columnName) {
    console.warn(`Unknown preference_type: ${preference_type}`);
    return Promise.resolve(null);
  }


  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE division SET ${columnName} = ? WHERE division_id = ?`,
        [JSON.stringify(preference_data), division_id],
        (_, result) => {
          console.log(result,'result');
          resolve(result)},
        (_, error) => {
          console.error(`[updateDivisionPreference] SQL error updating ${columnName}:`, error);
          reject(error);
        }
      );
    });
  });
};
