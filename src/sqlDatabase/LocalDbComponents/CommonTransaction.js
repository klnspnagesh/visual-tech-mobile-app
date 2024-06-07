import db from '../SqliteMainDb';


export const getTransactionIdFun = (
  severId
) => {
  return await new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT transaction_id FROM Transactions WHERE server_id = ?',
        [severId],
        (tx2, results) => {
          const count = results.rows.item(0).count;
          resolve(count);
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const insertTransactionFun = (
  tablename,
  type,
  indexId,
  serversync,
  severId,
  transaction_data,
) => {
  db.transaction(tx => {
    tx.executeSql(
      'INSERT INTO Transactions(table_name, transaction_type, index_id, server_sync, server_id, transaction_data) VALUES (?, ?, ?, ?, ?, ?)',
      [tablename, type, indexId, serversync, severId, transaction_data],
      (tx, results) => {
     console.log('#AddEquipmentCheckPoint','#Transactions',results);
      },
      error => {},
    );
  });
};


// Update Columns sponsor_id,uuid_uuid, created_date, modified_date, created_by, modified_by,  reference_id, reference_type,interface_number,interface_sub_number,transaction_id
// Based Server UUID Data received
export const UpdateTransactionFun = (
  serversync,
  severId,
  transId) => {
  console.log('#AddEquipmentCheckPoint', serversync, severId, clientUUID);
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          'UPDATE Transactions SET index_id=?, server_sync=?, server_id=? WHERE transaction_id = ?',
          [severId, serversync, severId, transId],
          (_, results) => {
            console.error('Transactions Update Successfull:', results);
            console.log('#AddEquipmentCheckPoint',results);
            resolve(results);
          },
          (_, error) => {
            console.error('Transactions Update error:', error);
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