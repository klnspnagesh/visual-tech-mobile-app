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

export const addTransactionInUUID = (uuid,refType) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          'INSERT INTO uuid (uuid_id, reference_type) VALUES (?, ?)',
          [uuid,refType],
          (_, results) => {
            console.log('added trancation in uuid',uuid);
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
export const UpdateTransactionInUUID = (res) => { // res should be server UUID Data
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          'UPDATE uuid SET (sponsor_id,uuid_uuid, created_date, modified_date, created_by, modified_by,  reference_id, reference_type,interface_number,interface_sub_number,transaction_id) VALUES (?, ?)',
          // [res.UUIDObj.sponserId,res.UUIDObj.uuid_uuid, ...], // TO DO: hardcode some default values
          (_, results) => {
            // console.log('added trancation in uuid',uuid);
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
