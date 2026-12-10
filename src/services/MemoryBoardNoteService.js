import {APIMETHODS, tableName, transactionType} from '../utils/constants';
import db from '../sqlDatabase/SqliteMainDb';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import {addTransactionInUUID} from './uuidOperations';
import {
  insertTransactionFromObject,
  priorityValc,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import {UpdateTransactionFun} from './DbInteractor';
import {uploadTransactions} from './TransactionUploader';
import Environment from '../config/Environment';
import { ninePackApi } from './ApiClient';
import Strings from '../utils/Strings';
import {MathTruncHandler} from '../components/MathTruncHandler';
import { useLoginDetailsStore } from '../store/globalStore';

export const addMemoryBoardNoteAsync = async (InpObj, uuidNo, permanent_uuid) => {
  const network = await InternetConnectionCheck();
  const action_type = InpObj?.recent_view_id === 0 ? 'Add' : 'Edit';
  const hasRecentViewId = Boolean(InpObj?.recent_view_id);
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const activeUuid = hasRecentViewId ? permanent_uuid : uuidNo
  try {
    let response = {};
    InpObj = {
      ...InpObj,
      uuid: activeUuid,
      device_local_db_id : 2,
      action : APIMETHODS.POST,
      };
    const requestPath = `/customer/recent/view`;
    const requestUrl = Environment.ninePackUrl + requestPath;
    const transaction_object = {
      table_name: tableName?.memory_board_note,
      transaction_type: action_type,
      server_sync: false,
      // client_id: (!isConnected && Boolean(noteID_exit)) ? noteId_url : uuid,
      client_id: activeUuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(InpObj),
      priority: priorityValc(action_type),
    }
    if (network) {
      try {

        const apiResponse = await ninePackApi.post(requestPath, InpObj);

        const resJson = apiResponse.data;
        if (resJson?.success) {
          await insertTransactionFromObject({
            ...transaction_object,
            server_transaction_id: resJson?.data?.mobileTranslog?.transaction_id,
            server_sync: true,
            server_id: resJson?.data?.recentview?.recent_view_id
          }, resJson?.data?.uuidResponse, network);
        } else {
          await insertTransactionFromObject(transaction_object, null, network);
        }
        response = resJson;
      } catch (error) {
        // A non-2xx response (or a network failure) must still queue the
        // note locally, same as a falsy `success` above - axios throwing
        // here (unlike the old fetch-based response.ok check) must not
        // skip that safety net, or the note is silently lost.
        await insertTransactionFromObject(transaction_object, null, network);
        response = error?.response?.data ?? { success: false };
      }
    } else {
      await insertTransactionFromObject(transaction_object, null, network);
    }

    return new Promise(async (resolve, reject) => {
      let maxRecentViewId = response?.data?.recentview?.recent_view_id
        ? response?.data?.recentview?.recent_view_id
        : 0;
      const user_id =useLoginDetailsStore.getState()?.[Strings.USER_ID];
      db.transaction(tx => {
        tx.executeSql(
          'SELECT MAX(recent_view_id) AS maxRecentViewId FROM recent_view',
          [],
          (_tx, result) => {
            maxRecentViewId = response?.data?.recentview?.recent_view_id
              ? response?.data?.recentview?.recent_view_id
              : result?.rows?.item(0)?.maxRecentViewId
              ? result?.rows?.item(0)?.maxRecentViewId
              : 0;

            let newRecentViewId = 0;
            if (network) {
              newRecentViewId = maxRecentViewId;
            } else {
              newRecentViewId =
                InpObj?.recent_view_id !== 0 ? InpObj?.recent_view_id : uuidNo;
            }

            const offlineData = {
              ...InpObj,
              modified_date: new Date().toISOString(),
              recent_view_id: newRecentViewId,
            };

            db.transaction(txInsert => {
              if (InpObj.recent_view_id === 0) {
                // Insert the record. OR REPLACE: the socket upsert for this
                // note can land before the API call returns, so a plain INSERT
                // would hit the recent_view_id key and reject a saved note.
                txInsert.executeSql(
                  'INSERT OR REPLACE INTO recent_view (recent_view_id, created_date, modified_date, view_type, reference_type, reference_id, resolve, note, work_order_id , uuid_id, user_id, sponsor_id) VALUES (?, ?, ?, ?, ?, ?, ? , ?, ?,?,?,?)',
                  [
                    offlineData.recent_view_id,
                    response?.data?.recentview?.created_date,
                    response?.data?.recentview?.modified_date || offlineData?.modified_date,
                    offlineData.view_type,
                    offlineData.reference_type,
                    offlineData.reference_id,
                    offlineData.resolve,
                    offlineData.note,
                    offlineData.work_order_id,
                    uuidNo,
                    String(user_id),
                    loggedInSponsor,                    
                  ],
                  (ttxx, result) => {
                    
                    resolve({
                      success: true,
                      data: {...offlineData, success: true},
                    });
                  },
                  (txInsert, error) => {
                    reject(error);
                  },
                );
              } else {
                // Update the record
                txInsert.executeSql(
                  'UPDATE recent_view SET view_type = ? , created_date=?, modified_date=?, reference_type = ?, reference_id = ?, resolve = ?, note = ?, work_order_id = ?, user_id = ? , sponsor_id = ? WHERE recent_view_id = ?',
                  [
                    offlineData.view_type,
                    response?.data?.recentview?.created_date,
                    response?.data?.recentview?.modified_date || offlineData?.modified_date,
                    offlineData.reference_type,
                    offlineData.reference_id,
                    offlineData.resolve,
                    offlineData.note,
                    offlineData.work_order_id,
                    String(user_id),
                    loggedInSponsor,
                    offlineData.recent_view_id,
                  ],
                  (ttxx, result) => {
                    resolve({
                      success: true,
                      data: {...offlineData, success: true},
                    });
                  },
                  (txInsert, error) => {
                    reject(error);
                  },
                );
              }
            });
          },
          (_tx, error) => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const deleteMemoryBoardNoteAsync = async (
  woId,
  recViewId,
  isConnected,
  uuidNo,
) => {
  try {
    const isConnected = await InternetConnectionCheck();
    const requestPath =
      `/customer/delete/recent/view/${MathTruncHandler(recViewId)}/${MathTruncHandler(woId)}/${uuidNo}`;
    const requestUrl = Environment.ninePackUrl + requestPath;
    const actionType = transactionType.TYPE_DELETE
    const transactionData = {Memory_Board_Note_Delete: `Delete${recViewId}`}
    const transaction_object = {
      table_name: tableName?.mb_delete,
      transaction_type: actionType,
      server_sync: false,
      client_id: uuidNo,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(transactionData),
      priority: priorityValc(actionType),
    }
    if (isConnected) {
      const response = await ninePackApi.delete(requestPath)
        .then(resp => resp.data)
        .then(async resJson => {
          if (resJson.success) {
            await insertTransactionFromObject({
              ...transaction_object,
              server_sync: true,
              server_transaction_id: resJson?.data?.transLog?.transaction_id,
              transaction_data: JSON.stringify(resJson)
            }, resJson?.data?.uuid, isConnected);
          } else {
            insertTransactionFromObject(transaction_object, null, isConnected);
          }
          return resJson;
        })
        .catch(async _err => {
          await insertTransactionFromObject(transaction_object, null, isConnected);
        });

      return response;
    } else {
      insertTransactionFromObject(transaction_object, null, isConnected);
      return {}
    }
  } catch (error) {
    throw error;
  }
};

export const UpdateTransactionsForDelete = clientId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE Transactions 
         SET server_sync = 1, transaction_data = ?  
         WHERE client_id = ? 
         AND (transaction_type = 'Add' OR transaction_type = 'Edit')`, // Added condition
        [JSON.stringify('DELETED FROM THE LIST'), clientId], // Pass parameters
        (tx, {rowsAffected}) => {
          if (rowsAffected > 0) {
            resolve(rowsAffected)
            // uploadTransactions()
            //   .then(() => resolve(rowsAffected))
            //   .catch(error => {
            //     reject(error);
            //   });
          } else {
            resolve(0);
          }
        },
        (tx, error) => {
          reject(error);
        },
      );
    });
  });
};

export const upDateRecentViewAfterAsyn = async (
  transID,
  data,
  clientId,
  type,
) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        if (data?.recent_view_id != null && String(data.recent_view_id) !== String(clientId)) {
          tx.executeSql(
            'DELETE FROM recent_view WHERE recent_view_id = ? AND EXISTS (SELECT 1 FROM recent_view WHERE recent_view_id = ?)',
            [data.recent_view_id, clientId],
          );
        }
        tx.executeSql(
          'UPDATE recent_view SET view_type = ?, reference_type = ?, reference_id = ?, resolve = ?, note = ?, work_order_id = ?, recent_view_id   = ? WHERE recent_view_id = ?',
          [
            data?.view_type,
            data?.reference_type,
            data?.reference_id,
            data?.resolve,
            data?.note,
            data?.work_order_id,
            data?.recent_view_id,
            clientId,
          ],
          (_, result) => {
            if (result.rowsAffected > 0) {
              resolve({success: true, data: {...data, success: true}});
            } else {
              reject(new Error('No rows were updated in recent_view'));
            }
          },
          (_, error) => {
            reject(error);
            return true; // Rollback transaction
          },
        );
      });
    } catch (error) {
      reject(error);
    }
  });
};

export const InsertUpDateRecentViewAfterAsyn = async (data, recent_view_id) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM recent_view WHERE recent_view_id = ?',
          [Number(recent_view_id)],
          (_, result) => {
            if (result.rows.length > 0) {
              // If recent_view_id exists, update it
              tx.executeSql(
                'UPDATE recent_view SET view_type = ?, reference_type = ?, reference_id = ?, resolve = ?, note = ?, work_order_id = ? WHERE recent_view_id = ?',
                [
                  data?.view_type,
                  data?.reference_type,
                  data?.reference_id,
                  data?.resolve,
                  data?.note,
                  data?.work_order_id,
                  recent_view_id,
                ],
                (_, updateResult) => {
                  if (updateResult.rowsAffected > 0) {
                    resolve({success: true, data: {...data, success: true}});
                  } else {
                    reject(new Error('No rows were updated in recent_view'));
                  }
                },
                (_, error) => {
                  reject(error);
                  return true; // Rollback transaction
                },
              );
            } else {
              // If recent_view_id does not exist, insert new record
              tx.executeSql(
                'INSERT INTO recent_view (view_type, created_date, modified_date, reference_type, reference_id, resolve, note, work_order_id) VALUES (?, ?, ?, ?, ?, ?)',
                [
                  data?.view_type,
                  date?.created_date,
                  data?.modified_date,
                  data?.reference_type,
                  data?.reference_id,
                  data?.resolve,
                  data?.note,
                  data?.work_order_id,
                ],
                (_, insertResult) => {
                  if (insertResult.rowsAffected > 0) {
                    resolve({success: true, data: {...data, success: true}});
                  } else {
                    reject(new Error('Failed to insert into recent_view'));
                  }
                },
                (_, error) => {
                  reject(error);
                  return true; // Rollback transaction
                },
              );
            }
          },
          (_, error) => {
            reject(error);
            return true; // Rollback transaction
          },
        );
      });
    } catch (error) {
      reject(error);
    }
  });
};
