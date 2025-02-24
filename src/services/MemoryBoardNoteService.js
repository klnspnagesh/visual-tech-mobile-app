import RNFetchBlob from 'rn-fetch-blob';
import React, {useEffect, useState} from 'react';
import {getUserFromStorageAsync} from './LocalStorage';
import {
  ACCEPT,
  APIMETHODS,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  TOKEN,
} from '../utils/constants';
import NetInfo from '@react-native-community/netinfo';
import db from '../sqlDatabase/SqliteMainDb';
import {Alert} from 'react-native';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import {addTransactionInUUID} from './uuidOperations';
import {
  getTransactionIdFun,
  insertTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import {UpdateTransactionFun} from './DbInteractor';
import {uploadTransactions} from './TransactionUploader';

// export const addMemoryBoardNoteAsync = async InpObj => {

//   const network = await InternetConnectionCheck();

//   try {
//     let response = {};
//     if (network) {
//       const token = await getUserFromStorageAsync(TOKEN);
//       const res = await RNFetchBlob.config({
//         trusty: true,
//       })

//         .fetch(
//           'POST',
//           DEV_NINEPACK_URL + `/customer/recent/view`,
//           {
//             'Content-Type': CONTENT_TYPE,
//             Accept: ACCEPT,
//             Authorization: `Bearer ${token}`,
//           },
//           JSON.stringify(InpObj),
//         )
//         .then(resp => resp.json())
//         .then(resJson => {
//           return resJson;
//         })
//         .catch(_err => {
//           throw new Error('Error fetching data');
//         });
//       response = res;
//     }
//     // if (!internetConnection) {

//     // Handle offline scenario
//     return new Promise((resolve, reject) => {
//       let maxRecentViewId = response?.data?.recent_view_id
//         ? response?.data?.recent_view_id
//         : 0;

//       // Get maximum recent_view_id from the local database
//       db.transaction(tx => {
//         tx.executeSql(
//           'SELECT MAX(recent_view_id) AS maxRecentViewId FROM recent_view',
//           [],
//           (_tx, result) => {
//             maxRecentViewId = response?.data?.recent_view_id
//               ? response?.data?.recent_view_id
//               : result?.rows?.item(0)?.maxRecentViewId
//               ? result?.rows?.item(0)?.maxRecentViewId
//               : 0; // Handle case where no rows are found

//             let newRecentViewId = 0;
//             if (network) {
//               newRecentViewId = maxRecentViewId;
//             } else {
//               newRecentViewId = maxRecentViewId + 1;
//             }

//             // Update InpObj with the new ID
//             const offlineData = {...InpObj, recent_view_id: newRecentViewId};

//             // Insert data into local database
//             db.transaction(txInsert => {
//               if (InpObj.recent_view_id === 0) {
//               txInsert.executeSql(
//                 'INSERT INTO recent_view (recent_view_id, view_type, reference_type, reference_id, resolve, note, work_order_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
//                 [
//                   offlineData.recent_view_id,
//                   offlineData.view_type,
//                   offlineData.reference_type,
//                   offlineData.reference_id,
//                   offlineData.resolve,
//                   offlineData.note,
//                   offlineData.work_order_id,
//                 ],
//                 (ttxx, result) => {
//                   try {
//                     ttxx.executeSql(
//                       'SELECT * FROM recent_view',
//                       [],
//                       (_tx, selectResults) => {
//                         try {
//                           // Get the rows from the selectResults
//                           let len = selectResults.rows.length;

//                           // Loop through each row and display the data
//                           for (let i = 0; i < len; i++) {
//                             let row = selectResults.rows.item(i);
//                           }
//                         } catch (error) {}
//                       },
//                       (tx, error) => {},
//                     );
//                   } catch (error) {
//                     console.error('Error executing SQL transaction: ', error);
//                   }

//                   resolve({
//                     success: true,
//                     data: {...offlineData, success: true},
//                   }); // Resolve promise with success status
//                 },
//                 (txInsert, error) => {
//                   reject(error); // Reject promise in case of error
//                 },
//               );
//             });
//           },
//           (_tx, error) => {
//             reject(error); // Reject promise if there's an error in fetching the max ID
//           },
//         );
//       });
//     });
//     // } else {
//   } catch (error) {
//     console.error('Error in addMemoryBoardNoteAsync:', error);
//     throw error;
//   }
// };

export const deleteNoteAsync = async (noteId, uuidNo) => {
  try {
    // Check for internet connection
    const requestUrl = DEV_NINEPACK_URL + `/technician/notes/${noteId}`;
    const isConnected = await InternetConnectionCheck(); // Replace checkInternetConnection with the approprisate function from your library

    await addTransactionInUUID('', uuidNo);
    await insertTransactionFun(
      'Notes Delete',
      'Delete',
      noteId,
      false,
      uuidNo,
      requestUrl,
      JSON.stringify({Notes: `Delete${noteId}`}),
      isConnected,
    );
    const transId = await getTransactionIdFun(uuidNo);

    if (isConnected) {
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      };

      await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(APIMETHODS.DELETE, requestUrl, headers)
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
            await UpdateTransactionFun(
              isConnected,
              noteId, // zero
              uuidNo, // Client-TransactionId
              JSON.stringify(resJson),
            );
          }
          return resJson;
        })
        .catch(_err => {});
    }
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM note WHERE note_id = ?',
          [noteId],

          async (innertx, results) => {
            if (results && results.rowsAffected > 0) {
              resolve(true);
            } else {
              resolve(false);
            }
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const addMemoryBoardNoteAsync = async (InpObj, uuidNo) => {
  const network = await InternetConnectionCheck();
  try {
    let response = {};
    const requestUrl = DEV_NINEPACK_URL + `/customer/recent/view`;
    await addTransactionInUUID('', uuidNo);

    await insertTransactionFun(
      'Memory Board Note',
      InpObj?.recent_view_id === 0 ? 'Add' : 'Edit',
      InpObj?.recent_view_id !== 0 ? InpObj?.recent_view_id : uuidNo,
      false,
      uuidNo,
      requestUrl,
      JSON.stringify(InpObj),
      network,
    );
    const transId = await getTransactionIdFun(uuidNo);
    if (network) {
      const token = await getUserFromStorageAsync(TOKEN);
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          'POST',
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${token}`,
          },
          JSON.stringify(InpObj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          console.log(resJson, 'lkjhgfd908765');
          if (resJson.success) {
            console.log(network, 'resJson.success999t');
            console.log(resJson?.data?.recent_view_id, 'resJson.success999t');
            console.log(uuidNo, 'resJson.success999t');
            console.log(network, 'resJson.success999t');
            await UpdateTransactionFun(
              transId[0]?.transaction_id,
              '', // zero''
              JSON.stringify(resJson?.data),
              resJson?.data?.recent_view_id,
            );
          }
          return resJson;
        })
        .catch(_err => {
          throw new Error('Error fetching data');
        });

      response = res;
    }

    return new Promise((resolve, reject) => {
      let maxRecentViewId = response?.data?.recent_view_id
        ? response?.data?.recent_view_id
        : 0;

      db.transaction(tx => {
        tx.executeSql(
          'SELECT MAX(recent_view_id) AS maxRecentViewId FROM recent_view',
          [],
          (_tx, result) => {
            maxRecentViewId = response?.data?.recent_view_id
              ? response?.data?.recent_view_id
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
              recent_view_id: newRecentViewId,
            };

            db.transaction(txInsert => {
              if (InpObj.recent_view_id === 0) {
                // Insert the record
                txInsert.executeSql(
                  'INSERT INTO recent_view (recent_view_id, view_type, reference_type, reference_id, resolve, note, work_order_id , uuid_id) VALUES (?, ?, ?, ?, ?, ?, ? , ?)',
                  [
                    offlineData.recent_view_id,
                    offlineData.view_type,
                    offlineData.reference_type,
                    offlineData.reference_id,
                    offlineData.resolve,
                    offlineData.note,
                    offlineData.work_order_id,
                    uuidNo,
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
                  'UPDATE recent_view SET view_type = ?, reference_type = ?, reference_id = ?, resolve = ?, note = ?, work_order_id = ? , uuid_id = ? WHERE recent_view_id = ?',
                  [
                    offlineData.view_type,
                    offlineData.reference_type,
                    offlineData.reference_id,
                    offlineData.resolve,
                    offlineData.note,
                    offlineData.work_order_id,
                    uuidNo,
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
    console.error('Error in addMemoryBoardNoteAsync:', error);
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
    const token = await getUserFromStorageAsync(TOKEN);
    const requestUrl =
      DEV_NINEPACK_URL +
      `/customer/delete/recent/view/${recViewId}?workorder=${Math.trunc(woId)}`;
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    await addTransactionInUUID('', uuidNo);

    await insertTransactionFun(
      'Memory Board Note Delete',
      'Delete',
      recViewId,
      false,
      uuidNo,
      requestUrl,
      JSON.stringify({Memory_Board_Note_Delete: `Delete${recViewId}`}),
      isConnected,
    );

    const transId = await getTransactionIdFun(uuidNo);

    const response = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.DELETE, requestUrl, headers)
      .then(resp => resp.json())
      .then(async resJson => {
        console.log(resJson);
        if (resJson.success) {
          await UpdateTransactionFun(
            transId[0]?.transaction_id,
            '', // zero''
            JSON.stringify(resJson?.data),
            recViewId,
          );
        }
        return resJson;
      })
      .catch(_err => {});

    return response;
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
         WHERE index_id = ? 
         AND (transaction_type = 'Add' OR transaction_type = 'Edit')`, // Added condition
        [JSON.stringify('DELETED FROM THE LIST'), clientId], // Pass parameters
        (tx, {rowsAffected}) => {
          // Fix: Correct callback signature
          if (rowsAffected > 0) {
            uploadTransactions()
              .then(() => resolve(rowsAffected))
              .catch(error => {
                console.error('Error uploading transactions:', error);
                reject(error);
              });
          } else {
            resolve(0);
          }
        },
        (tx, error) => {
          console.error('Error updating records:', error.message);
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
  console.log(data, 'upDateRecentViewAfterAsyn999t');
  console.log(clientId, 'upDateRecentViewAfterAsyn999t');
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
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
          [recent_view_id],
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
                'INSERT INTO recent_view (view_type, reference_type, reference_id, resolve, note, work_order_id) VALUES (?, ?, ?, ?, ?, ?)',
                [
                  data?.view_type,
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
