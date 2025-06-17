import {storeLocalDeviceAttachments} from '../services/LocalDeviceStorage';
import { getUserFromStorageAsync } from '../services/LocalStorage';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {insertAttachment} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import db from '../sqlDatabase/SqliteMainDb';
import { PREFERENCES } from '../utils/constants';
import Strings from '../utils/Strings';

export const SocketChangesFunction = async data => {
  let tableData = [];
  
console.log(data,'testong>>>>>>>>>')
  if (data && data.tableName !== 'attachment') {

    if (data.tableName === 'division') {
       const storedDivisionId = Number(await getUserFromStorageAsync(Strings.DIVISION_ID));
  const incomingDivisionId = Number(data?.objects[0]?.division_id);
        if(storedDivisionId === incomingDivisionId){
          try {
            const result = await upsertDivision(
              data.objects[0],
              data?.preference_type,
            );
            console.log('Division upserted:', result);
            return result;
          } catch (err) {
            console.error('Error upserting division:', err);
          }
        }
    } else {
      const socketData = await insertOrReplaceBulkObjects(data);
      console.log(socketData, 'socketData')
      return socketData;
    }
  } else {
    let attachments = data?.objects ? data?.objects : [];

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
    return true;
  }
};

export const SocketDataDeleteFunction = async (data, saveFlagForSocketRender) => {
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
        async(_, result) => { await saveFlagForSocketRender({ flag: true, data });},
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
