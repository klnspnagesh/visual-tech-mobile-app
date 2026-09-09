import { UpdateTransactionTransactionUploader } from '../../services/DbInteractor';
import { addTransactionInUUID } from '../../services/uuidOperations';
import {tableName, transactionType, transactionTypePriority} from '../../utils/constants';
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

export const hasAlphabets = (value) => /[a-zA-Z]/.test(String(value));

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

export const pruneTechnicianCodesInPendingTransactions = async (clientId, remainingTechCodes) => {
  if (!clientId) return;
  const remainingSet = new Set(remainingTechCodes.map(c => String(c)));

  const rows = await new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT transaction_id, transaction_data FROM Transactions WHERE client_id = ? AND server_sync = 0',
        [clientId],
        (_, { rows: r }) => {
          const data = [];
          for (let i = 0; i < r.length; i++) data.push(r.item(i));
          resolve(data);
        },
        (_, error) => reject(error),
      );
    });
  });

  for (const row of rows) {
    let parsed;
    try {
      parsed = JSON.parse(row.transaction_data);
    } catch (_) {
      continue;
    }
    if (!Array.isArray(parsed?.technician_code)) continue;
    const filtered = parsed.technician_code.filter(c => remainingSet.has(String(c)));
    if (filtered.length === parsed.technician_code.length) continue;
    await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE Transactions SET transaction_data = ? WHERE transaction_id = ?',
          [JSON.stringify({ ...parsed, technician_code: filtered }), row.transaction_id],
          () => resolve(),
          (_, error) => reject(error),
        );
      });
    });
  }
};


export const deleteSupersededStepCompleteTransactions = async (workorderStepId, excludeClientId) => {
  if (workorderStepId == null) { return; }
  const targetId = String(workorderStepId);

  const rows = await new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT transaction_id, client_id, transaction_data FROM Transactions WHERE server_sync = 0 AND table_name IN (?, ?)',
        [tableName.step_complete, tableName.automation_step_complete],
        (_, { rows: r }) => resolve(r.raw()),
        (_, error) => reject(error),
      );
    });
  });

  const staleTransactionIds = rows
    .filter(row => row.client_id !== excludeClientId)
    .filter(row => {
      try {

        const json = JSON.parse(row.transaction_data);
        const stepId = json?.workorder_step_id ?? json?.wostepId;
        return String(stepId) === targetId;
      } catch {
        return false;
      }
    })
    .map(row => row.transaction_id);

  if (staleTransactionIds.length === 0) { return; }

  await Promise.all(staleTransactionIds.map(transactionId => new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'DELETE FROM Transactions WHERE transaction_id = ?',
        [transactionId],
        () => resolve(),
        (_, error) => reject(error),
      );
    });
  })));
};

export const updateWorkOrderWorkflowNoteAndEquipTransactionIfDeleted = async (
  work_order_workflow_id,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name IN (?, ?)`,
        [tableName.work_order_workflow_note, tableName.update_workorder_workflow_equipment],
        async (_, { rows }) => {
          const data = rows.raw();
          for (let transData of data) {
            let clientId = transData?.client_id;
            if (transData?.transaction_data) {
              let json;
              try {
                json = JSON.parse(transData?.transaction_data);
              } catch (error) {
                continue; // Skip this iteration
              }
              if (json?.woWorkflowId == work_order_workflow_id || json?.work_order_woworkflowid == work_order_workflow_id) {
                await UpdateTransactionTransactionUploader(clientId);
              }
            }
          }
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
