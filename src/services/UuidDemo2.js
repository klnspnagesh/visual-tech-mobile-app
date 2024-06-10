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
  // UUID format: device id + dd-mm-yyyy + hr-min-sec
  return `${deviceId}${day}${month}${year}${hours}${minutes}${seconds}`;
};

export const addTransactionInUUID = (items) => {
  const item = {
    ...items,
    created_date:new Date().toISOString(),
  };
  console.log('#AddEquipmentCheckPointUUID',item);

  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          `INSERT INTO uuid (
            sponsor_id ,
            uuid_uuid,
            created_date,
            modified_date,
            created_by,
            modified_by,
            reference_id,
            reference_type,
            interface_number,
            interface_sub_number,
            transaction_id,
            uuid_id
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item?.sponsor_id || 0,
            item?.uuid_uuid || 0,
            item?.created_date || '',
            item?.modified_date || '',
            item?.created_by || '',
            item?.modified_by || '',
            item?.reference_id || 0,
            item?.reference_type || 0,
            item?.interface_number || 0 ,
            item?.interface_sub_number || 0,
            item?.transaction_id || 0,
            item?.uuid_id || '',
          ],
          (_, results) => {
            console.log('added trancation in uuid',results);
            console.log('#AddEquipmentCheckPoint',results);
            resolve(results);
          },
          (_, error) => {
            console.error('Insert error:', error);
            reject(error);
          }
        );
      },
      (error) => {
        console.error('Transaction error:', error);
        reject(error);
      }
    );
  });
};

// Update Columns sponsor_id,uuid_uuid, created_date, modified_date, created_by, modified_by,  reference_id, reference_type,interface_number,interface_sub_number,transaction_id
// Based Server UUID Data received
export const UpdateTransactionIdInUUID = (transId, clientUUID) => {
  console.log('#AddEquipmentCheckPointUUID2',transId,clientUUID);
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          'UPDATE uuid SET transaction_id = ? WHERE uuid_id = ?',
          [
            transId, // Client-TransactionId // item?.mobileTranslog?.transaction_id,
            clientUUID,
          ],
          (_, results) => {
            console.error('UUID Update Successfull:', results);
            console.log('#AddEquipmentCheckPoint',results);
            resolve(results);
          },
          (_, error) => {
            console.error('UUID Update error:', error);
            reject(error);
          }
        );
      },
      (error) => {
        console.error('Transaction error:', error);
        reject(error);
      }
    );
  });
};


// Update Columns sponsor_id,uuid_uuid, created_date, modified_date, created_by, modified_by,  reference_id, reference_type,interface_number,interface_sub_number,transaction_id
// Based Server UUID Data received
export const UpdateTransactionInUUID = (item, transId, clientUUID) => {
  console.log('#AddEquipmentCheckPointUUID2',item,transId,clientUUID);
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          'UPDATE uuid SET uuid_id = ? ,sponsor_id = ?, uuid_uuid = ?, modified_date = ?, modified_by = ?, reference_id = ?, reference_type = ?, interface_number = ?, interface_sub_number = ?, transaction_id = ? WHERE uuid_id = ?',
          [
            item?.uuidResponse?.uuid_id ,
            item?.uuidResponse?.sponsor_id ,
            item?.uuidResponse?.uuid_uuid ,
            item?.uuidResponse?.modified_date,
            item?.uuidResponse?.modified_by,
            item?.uuidResponse?.reference_id,
            item?.uuidResponse?.reference_type ,
            item?.uuidResponse?.interface_number,
            item?.uuidResponse?.interface_sub_number,
            transId, // Client-TransactionId // item?.mobileTranslog?.transaction_id,
            clientUUID,
          ],
          (_, results) => {
            console.error('UUID Update Successfull:', results);
            console.log('#AddEquipmentCheckPoint',results);
            resolve(results);
          },
          (_, error) => {
            console.error('UUID Update error:', error);
            reject(error);
          }
        );
      },
      (error) => {
        console.error('Transaction error:', error);
        reject(error);
      }
    );
  });
};

