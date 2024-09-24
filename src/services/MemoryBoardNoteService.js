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

export const addMemoryBoardNoteAsync = async InpObj => {
  const network = await InternetConnectionCheck();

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
      response = res;
    }
    // if (!internetConnection) {

    // Handle offline scenario
    return new Promise((resolve, reject) => {
      let maxRecentViewId = response?.data?.message?.recent_view_id
        ? response?.data?.message?.recent_view_id
        : 0;

      // Get maximum recent_view_id from the local database
      db.transaction(tx => {
        tx.executeSql(
          'SELECT MAX(recent_view_id) AS maxRecentViewId FROM recent_view',
          [],
          (_tx, result) => {
            maxRecentViewId = response?.data?.message?.recent_view_id
              ? response?.data?.message?.recent_view_id
              : result?.rows?.item(0)?.maxRecentViewId
              ? result?.rows?.item(0)?.maxRecentViewId
              : 0; // Handle case where no rows are found

            let newRecentViewId = 0;
            if (network) {
              newRecentViewId = maxRecentViewId;
            } else {
              newRecentViewId = maxRecentViewId + 1;
            }

            // Update InpObj with the new ID
            const offlineData = {...InpObj, recent_view_id: newRecentViewId};

            // Insert data into local database
            db.transaction(txInsert => {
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
                  try {
                    ttxx.executeSql(
                      'SELECT * FROM recent_view',
                      [],
                      (_tx, selectResults) => {
                        try {
                          // Get the rows from the selectResults
                          let len = selectResults.rows.length;

                          // Loop through each row and display the data
                          for (let i = 0; i < len; i++) {
                            let row = selectResults.rows.item(i);
                            console.log(`Rodsfhw ${i}: `, row);

                            // You can access individual columns like this
                            console.log(`Column data: ${row.column_name}`); // Replace 'column_name' with the actual column name from the table
                          }
                        } catch (error) {
                          console.error(
                            'Error processing selectResults: ',
                            error,
                          );
                        }
                      },
                      (tx, error) => {
                        console.error(
                          'Error executing SELECT statement: ',
                          error,
                        );
                      },
                    );
                  } catch (error) {
                    console.error('Error executing SQL transaction: ', error);
                  }

                  resolve({
                    success: true,
                    data: {...offlineData, success: true},
                  }); // Resolve promise with success status
                },
                (txInsert, error) => {
                  reject(error); // Reject promise in case of error
                },
              );
            });
          },
          (_tx, error) => {
            reject(error); // Reject promise if there's an error in fetching the max ID
          },
        );
      });
    });
    // } else {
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
