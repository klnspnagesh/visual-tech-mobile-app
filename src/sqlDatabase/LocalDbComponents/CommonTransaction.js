import db from '../SqliteMainDb';


export const getTransactionIdFun = (
  severId
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT transaction_id FROM Transactions WHERE server_id = ?'
         ,
        [severId],
        (_, { rows }) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
          return true;
        }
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
  requestUri,
  transaction_data
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'INSERT INTO Transactions(table_name, transaction_type, index_id, server_sync, server_id, request_uri, transaction_data) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [tablename, type, indexId, serversync, severId, requestUri, transaction_data],
        (tx, results) => {
          console.log('#AddEquipmentCheckPoint', '#Transactions', results);
          resolve(results); // Resolve the promise with the results
        },
        error => {
          console.error('Error inserting transaction:', error);
          reject(error); // Reject the promise with the error
        }
      );
    });
  });
};



// Update Columns sponsor_id,uuid_uuid, created_date, modified_date, created_by, modified_by,  reference_id, reference_type,interface_number,interface_sub_number,transaction_id
// Based Server UUID Data received
export const UpdateTransactionFun = (
  serversync,
  severId,
  transId,
  transData
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          'UPDATE Transactions SET index_id=?, server_sync=?, server_id=? , transaction_data = ? WHERE transaction_id = ?',
          [severId, serversync, severId,transData ,transId],
          (_, results) => {
            console.error('Transactions Update Successfull:', results);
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
