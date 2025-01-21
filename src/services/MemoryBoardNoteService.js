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

// export const addMemoryBoardNoteAsync = async InpObj => {
//   console.log(InpObj, 'line983937837');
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

export const addMemoryBoardNoteAsync = async InpObj => {
  console.log(InpObj, 'linekasjdhasdas');
  const network = await InternetConnectionCheck();

  // addobj
  //   {
  //     "view_type": 10,
  //     "reference_type": 100,
  //     "reference_id": "3864",
  //     "resolve": 1,
  //     "note": "added",
  //     "work_order_id": "3864",
  //     "recent_view_id": 0
  // }

  //   editobj
  //   {
  //     "resolve": 1,asdasdsadasdasdsad
  //     "work_order_id": 3864,asdasdasdasdassad
  //     "reference_id": 3864,asdasdasdasdasdsad
  //     "note": "added",asdasdasdasdasdasdasdsad
  //     "reference_type": 100,asdasdsadsadsadasd
  //     "sponsor_id": null,
  //     "technician_code": null,
  //     "modified_by": null,
  //     "modified_date": null,
  //     "recent_view_id": 2415,adsadasdasdasdasd
  //     "uuid_id": null,
  //     "created_date": null,
  //     "view_type": 10,asdasdasdasdasd
  //     "created_by": null
  // }

  try {
    let response = {};
    if (network) {
      const token = await getUserFromStorageAsync(TOKEN);
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          'POST',
          DEV_NINEPACK_URL + `/customer/recent/view`,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${token}`,
          },
          JSON.stringify(InpObj),
        )
        .then(resp => resp.json())
        .then(resJson => {
          return resJson;
        })
        .catch(_err => {
          throw new Error('Error fetching data');
        });
      console.log(res, 'lineskdh47');
      response = res;
      console.log(response, 'line4999');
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
              newRecentViewId = maxRecentViewId + 1;
            }

            const offlineData = {
              ...InpObj,
              recent_view_id: newRecentViewId,
            };

            db.transaction(txInsert => {
              if (InpObj.recent_view_id === 0) {
                // Insert the record
                txInsert.executeSql(
                  'INSERT INTO recent_view (recent_view_id, view_type, reference_type, reference_id, resolve, note, work_order_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
                  [
                    offlineData.recent_view_id,
                    offlineData.view_type,
                    offlineData.reference_type,
                    offlineData.reference_id,
                    offlineData.resolve,
                    offlineData.note,
                    offlineData.work_order_id,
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
                  'UPDATE recent_view SET view_type = ?, reference_type = ?, reference_id = ?, resolve = ?, note = ?, work_order_id = ? WHERE recent_view_id = ?',
                  [
                    offlineData.view_type,
                    offlineData.reference_type,
                    offlineData.reference_id,
                    offlineData.resolve,
                    offlineData.note,
                    offlineData.work_order_id,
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

export const deleteMemoryBoardNoteAsync = async (woId, recViewId) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url =
      DEV_NINEPACK_URL +
      `/customer/delete/recent/view/${recViewId}?workorder=${woId}`;

    const response = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.DELETE, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return response;
  } catch (error) {
    throw error;
  }
};
