import { addTransactionInUUID } from '../../services/uuidOperations';
import {transactionType, transactionTypePriority} from '../../utils/constants';
import db from '../SqliteMainDb';

export const getTransactionIdFun = async clientId => {
  
  try {
    const data = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT transaction_id FROM Transactions WHERE client_id = ?',
          [clientId],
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

    return data;
  } catch (error) {
    console.error('Error in getTransactionIdFun:', error);
    throw error;
  }
};



export const insertTransactionFun = async (
  tablename,
  type,
  indexId,
  serversync,
  clientId,
  requestUri,
  transaction_data,
  exchangeId,
) => {
  const priorityValc = typeData => {
    switch (typeData) {
      case 'Add':
        return transactionTypePriority.Add;
      case 'Edit':
        return transactionTypePriority.Edit;
      case 'Delete':
        return transactionTypePriority.Delete;
      case 'Put':
        return transactionTypePriority.Put;
      default:
        return null;
    }
  };

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'INSERT INTO Transactions (table_name, transaction_type, index_id, server_sync, client_id, request_uri, transaction_data, priority, exchangeId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          tablename,
          type,
          indexId,
          serversync,
          clientId,
          requestUri,
          JSON.stringify(transaction_data), //json.stringify stringified once
          priorityValc(type),
          exchangeId,
        ],
        (tx, results) => {
          const insertId = results.insertId;

          if (!insertId) {
            reject(new Error('Insert succeeded but no insertId returned'));
            return;
          }

          // NOW fetch the full row:
          db.transaction(tx2 => {
            tx2.executeSql(
              'SELECT * FROM Transactions WHERE transaction_id = ?',
              [insertId],
              (tx2, selectResults) => {
                if (selectResults.rows.length > 0) {
                  const row = selectResults.rows.item(0);
                  // Fix double-stringified data (just in case)
                  try {
                    let parsed = JSON.parse(row.transaction_data);

                    // If still a string, parse again
                    if (typeof parsed === 'string') {
                      parsed = JSON.parse(parsed);
                    }
                    row.transaction_data = parsed;
                  } catch (_) {}
                  resolve(row); // ✅ return the full row
                } else {
                  reject(new Error('Inserted row not found'));
                }
              },
              error => {
                reject(error);
              },
            );
          });
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

// Update Columns sponsor_id,uuid_uuid, created_date, modified_date, created_by, modified_by,  reference_id, reference_type,interface_number,interface_sub_number,transaction_id
// Based Server UUID Data received
export const UpdateTransactionFun = (
  serversync,
  severId,
  clientId,
  transData,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET index_id=?, server_sync=?, server_id=? , transaction_data = ? WHERE client_id = ?',
          [severId, serversync, severId, transData, clientId],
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

export const UpdateReqBodyInTransaction = (transaction_id, transData) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET transaction_data = ? WHERE transaction_id = ?',
          [transData, transaction_id],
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

export const checkForExistedTransaction = (client_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx2 => {
      tx2.executeSql(
        'SELECT * FROM Transactions WHERE client_id = ? AND server_sync = ?',
        [client_id,0],
        (tx2, selectResults) => {
          if (selectResults.rows.length > 0) {
            let row = selectResults.rows.item(0);
            // Fix double-stringified data (just in case)
            if(typeof row?.transaction_data === 'string'){
              row = JSON.parse(row?.transaction_data);
            }
            resolve(row); // ✅ return the full row
          }else{
            resolve(null);
          }
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const UpdateReqBodyInTransactionBasedOnClientId = (client_id, transData) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET transaction_data = ? WHERE client_id = ?',
          [transData, client_id],
          (_, updateResult) => {
            if (updateResult.rowsAffected === 0) {
              reject(new Error('No transaction found for the given client_id'));
              return;
            }
             resolve(updateResult);
          },
          (_, error) => {
            console.error('Transactions Update error:', error);
            reject(error);
          },
        );
      },
      error => {
        console.error('Transaction error:', error);
        reject(error);
      },
    );
  });
};

export const priorityValc = typeData => {
    switch (typeData) {
      case transactionType?.TYPE_ADD:
        return transactionTypePriority.Add;
      case transactionType?.TYPE_EDIT:
        return transactionTypePriority.Edit;
      case transactionType?.TYPE_DELETE:
        return transactionTypePriority.Delete;
      case transactionType?.TYPE_PUT:
        return transactionTypePriority.Put;
      default:
        return null;
    }
  };

export const insertTransactionFromObject = async (dataObj, uuidData, network) => {
  // if(!network && dataObj?.transaction_type === transactionType?.TYPE_EDIT){
  //   const existing = await checkForExistedTransactionWithClientId(dataObj?.client_id);
  //   if(existing){
  //     UpdateReqBodyInTransactionBasedOnClientId(dataObj?.client_id, dataObj?.transaction_data);
  //     return existing?.transaction_id;
  //   }
  // }
  const columns = Object.keys(dataObj);
  const values = Object.values(dataObj);
  const placeholders = columns.map(() => '?').join(', ');

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO Transactions (${columns.join(', ')}) VALUES (${placeholders})`,
        values,
        (_, transactionResult) => {
          const transactionId = transactionResult.insertId;

          if (!transactionId) {
            reject(new Error('Transaction insert failed — no insertId returned'));
            return;
          }

          const resolvedUuidData = uuidData
            ?? (dataObj.transaction_data
              ? (() => {
                  try {
                    const parsed = JSON.parse(dataObj?.transaction_data);
                    return typeof parsed === 'string' ? JSON.parse(parsed) : parsed;
                  } catch (_) { return null; }
                })()
              : null);

          if (resolvedUuidData) {
            addTransactionInUUID(
              { ...resolvedUuidData, transaction_id: transactionId },
              dataObj.client_id,
            );
          }

          resolve(transactionId);
        },
        (_, error) => reject(error),
      );
    });
  });
};

export const checkForExistedTransactionWithClientId = (client_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx2 => {
      tx2.executeSql(
        'SELECT * FROM Transactions WHERE client_id = ? AND server_sync = ?',
        [client_id,0],
        (tx2, selectResults) => {
          if (selectResults.rows.length > 0) {
            let row = selectResults.rows.item(0);
            resolve(row);
          }else{
            resolve(null);
          }
        },
        error => {
          reject(error);
        },
      );
    });
  });
};



export const insertTransactionAndInsertUuid = async (
  primary_obj,
  clientId,
  tablename,
  type,
  indexId,
  serversync,
  requestUri,
  exchangeId,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        // ── Step 1: Insert into Transactions ──────────────────────────────
        tx.executeSql(
          `INSERT INTO Transactions (
            table_name, transaction_type, index_id, server_sync,
            client_id, request_uri, transaction_data, priority, exchangeId
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            tablename,
            type,
            indexId,
            serversync,
            clientId,
            requestUri,
            JSON.stringify(primary_obj),
            priorityValc(type),
            exchangeId,
          ],
          (_, transactionResult) => {
            const transactionId = transactionResult.insertId;

            if (!transactionId) {
              reject(new Error('Transaction insert failed — no insertId returned'));
              return;
            }

            addTransactionInUUID(
              { ...primary_obj, transaction_id: transactionId },
              clientId,
            );
            resolve(transactionId);
          },
          (_, error) => reject(error),
        );
      },
      error => reject(error),
    );
  });
};
