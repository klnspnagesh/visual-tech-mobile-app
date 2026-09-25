import db from '../sqlDatabase/SqliteMainDb';
import DeviceInfo from 'react-native-device-info';

export const generateUUID = async () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const deviceId = await DeviceInfo.getUniqueId();
  return `${deviceId}${day}${month}${year}${hours}${minutes}${seconds}`;
};

export const addTransactionInUUID = (items, uuid) => {
  const item = {
    ...items,
    created_date: new Date().toISOString(),
  };

  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `INSERT INTO uuid (
            sponsor_id ,
            uuid_id,
            created_date,
            modified_date,
            created_by,
            modified_by,
            reference_id,
            reference_type,
            interface_number,
            interface_sub_number,
            transaction_id,
            uuid_uuid
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item?.sponsor_id || 0,
            uuid || '0',
            item?.created_date || '',
            item?.modified_date || '',
            item?.created_by || '',
            item?.modified_by || '',
            item?.reference_id || 0,
            item?.reference_type || 0,
            item?.interface_number || 0,
            item?.interface_sub_number || 0,
            item?.transaction_id || 0,
            '0',
          ],
          (_, results) => {
            resolve(results);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
    );
  });
};

// Update Columns sponsor_id,uuid_uuid, created_date, modified_date, created_by, modified_by,  reference_id, reference_type,interface_number,interface_sub_number,transaction_id
// Based Server UUID Data received
export const UpdateTransactionIdInUUID = (transId, clientUUID) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE uuid SET transaction_id = ? WHERE uuid_id = ?',
          [
            transId, // Client-TransactionId // item?.mobileTranslog?.transaction_id,
            clientUUID,
          ],
          (_, results) => {
            resolve(results);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
    );
  });
};

// Update Columns sponsor_id,uuid_uuid, created_date, modified_date, created_by, modified_by,  reference_id, reference_type,interface_number,interface_sub_number,transaction_id
// Based Server UUID Data received
export const UpdateTransactionInUUID = (item, transId, clientUUID) => {
  // uuidResponse may be an object, a one-element array, or absent (e.g. the
  // add-workflow response carries none). The old ternary indexed into undefined
  // in that last case and threw, aborting the rest of the transaction handler.
  const rawUuidResponse = item?.uuidResponse;
  const uuidResponse = Array.isArray(rawUuidResponse) ? rawUuidResponse[0] : rawUuidResponse;
  if (!uuidResponse) {
    // Nothing from the server to copy — just link the client transaction id.
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            'UPDATE uuid SET transaction_id = ? WHERE uuid_id = ?',
            [transId, clientUUID],
            (_, results) => resolve(results),
            (_, error) => reject(error),
          );
        },
        error => reject(error),
      );
    });
  }
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE uuid SET uuid_uuid = ? ,sponsor_id = ?, modified_date = ?, modified_by = ?, reference_id = ?, reference_type = ?, interface_number = ?, interface_sub_number = ?, transaction_id = ? WHERE uuid_id = ?',
          [
            uuidResponse?.uuid_id, // updated server side uuid
            uuidResponse?.sponsor_id,
            uuidResponse?.modified_date,
            uuidResponse?.modified_by,
            uuidResponse?.reference_id,
            uuidResponse?.reference_type,
            uuidResponse?.interface_number,
            uuidResponse?.interface_sub_number,
            transId, // Client-TransactionId // item?.mobileTranslog?.transaction_id,
            clientUUID,
          ],
          (_, results) => {
            resolve(results);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
    );
  });
};

export const UpdateTransactionInUUIDForWOEquipment = (item, transId, clientUUID) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE uuid SET uuid_uuid = ? ,sponsor_id = ?, modified_date = ?, modified_by = ?, reference_id = ?, reference_type = ?, interface_number = ?, interface_sub_number = ?, transaction_id = ? WHERE uuid_id = ?',
          [
            item[0]?.uuid_id, // updated server side uuid
            item[0]?.sponsor_id,
            item[0]?.modified_date,
            item[0]?.modified_by,
            item[0]?.reference_id,
            item[0]?.reference_type,
            item[0]?.interface_number,
            item[0]?.interface_sub_number,
            transId, // Client-TransactionId // item?.mobileTranslog?.transaction_id,
            clientUUID,
          ],
          (_, results) => {
            resolve(results);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
    );
  });
};
