import React, {useContext, useEffect} from 'react';
import {openDatabase} from 'react-native-sqlite-storage';
// import BackgroundFetch from 'react-native-background-fetch';
import RNFetchBlob from 'rn-fetch-blob';
// import Context from './Context';
// import getTtableTransactionData from './Ttable';
// import Ttable from './Ttable';
// import { useRoute } from '@react-navigation/native';
import db from '../sqlDatabase/SqliteMainDb';
// var db = openDatabase({name: 'UserDatabase.db'});

const promises = [];

export async function getTransactionData() {
  // let temp = [];

  db.transaction(async tx => {
    // Create the "Transactions" table if it doesn't exist

    // Now, select data from the "Transactions" table
    await tx.executeSql('SELECT * from Transactions', [], (txn, res) => {

    });
  });
}

const getApiData = async temp => {
  await temp.map((data, index) =>
    promises.push(getDataFromTable(data, index)),
  );
  Promise.all(promises).then(() => {
    //When all promises are donde, this code is executed;
  });
};

export const getDataFromTable = async (data, index) => {
  if (data.table_name === 'Notes') {
    await db.transaction(txn => {
      txn.executeSql(
        'SELECT * FROM Notes WHERE id=?',
        [data.index_id],
        (txn, res) => {
          let payload = res.rows.item(0);

          addWONotesAsync(payload.notes, payload.created_date, payload.title)
            .then(jData => {
              if (jData?.data) {
                let noteId = jData.data.id;
                UpdateTableTranscation(data, jData, noteId, payload, index);
              } else {
                addWONotesAsync(
                  payload.notes,
                  payload.created_date,
                  payload.title,
                )
                  .then(jData => {
                    if (jData?.data) {
                      let noteId = jData.data.id;
                      UpdateTableTranscation(
                        data,
                        jData,
                        noteId,
                        payload,
                        index,
                      );
                    }
                  })
                  .catch(err => {
                  });
              }
            })
            .catch(err => {
            });
        },
      );
    });
  } else if (data.table_name === 'Attachments') {
    await db.transaction(txn => {
      txn.executeSql(
        'SELECT * FROM Attachments WHERE id=?',
        [data.index_id],
        (txn, res) => {
          let payload = res.rows.item(0);
          attachmentApi(payload)
            .then(jdata => {
              if (jdata?.data) {
                let attachmentid = jdata.data.attachment.id;
                UpdateTableTranscation2(
                  data,
                  jdata,
                  attachmentid,
                  payload,
                  index,
                );
              } else {
                attachmentApi(payload)
                  .then(jdata => {
                    if (jdata?.data) {
                      let attachmentid = jdata.data.attachment.id;
                      UpdateTableTranscation2(
                        data,
                        jdata,
                        attachmentid,
                        payload,
                        index,
                      );
                    }
                  })
                  .catch(err => {
                  });
              }
            })
            .catch(err => {
            });
        },
      );
    });
  }
};

export const attachmentApi = async payload => {
  const inputObj = {
    file_type: payload.file_type,
    filename: payload.filename,
    content: payload.thumbnail,
    technician: 124,
    customer: 105,
    workorder: 1701,
    equipment: 0,
    workorder_workflow: 0,
    workorder_step: 0,
  };

  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })

      .fetch(
        'POST',
        `https://dev-api.9packsoftware.com/attachment`,

        {
          'Content-Type': 'application/json',

          Accept: 'application/json',

          Authorization: `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0ZWNoY29kZSI6IjEyNCIsInBhc3N3b3JkIjoiMTI0IiwiY29tcGFueV9jb2RlIjoiMTAwMSIsInNwb25zb3IiOjEsImlhdCI6MTY5MjE4NDU3OCwiZXhwIjoxNjkyMjcwOTc4fQ.HrorIOz1UgLMLUYwmWwONeI3HOFkVZxzWJNJZTEMsts`,
        },

        JSON.stringify(inputObj),
      )

      .then(resp => resp.json())

      .then(resJson => {
        return resJson;
      })

      .catch(_err => {
      });

    return res;
  } catch (error) {
  }
};

export const addWONotesAsync = async (note, date, title) => {
  let technician = '124';
  const inpObj = {
    content: note,
    title: title,
    technician: technician,
  };
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })

      .fetch(
        'POST',
        `https://dev-api.9packsoftware.com/notes?workorder=1701&workorder_workflow=0&workorder_step=0&technician=${technician}`,

        {
          'Content-Type': 'application/json',

          Accept: 'application/json',

          Authorization: `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0ZWNoY29kZSI6IjEyNCIsInBhc3N3b3JkIjoiMTI0IiwiY29tcGFueV9jb2RlIjoiMTAwMSIsInNwb25zb3IiOjEsImlhdCI6MTY5MjE4NDU3OCwiZXhwIjoxNjkyMjcwOTc4fQ.HrorIOz1UgLMLUYwmWwONeI3HOFkVZxzWJNJZTEMsts`,
        },

        JSON.stringify(inpObj),
      )

      .then(resp => resp.json())

      .then(resJson => {

        return resJson;
      })

      .catch(_err => {
      });

    return res;
  } catch (error) {
  }
};

export const UpdateTableTranscation = async (
  data,
  jsondata,
  jsondataid,
  payload,
  index,
) => {
  if (jsondata.success === true) {
    await db.transaction(tx => {
      tx.executeSql(
        'UPDATE Transactions set server_id=?, server_sync=? WHERE transaction_id=?',
        [jsondataid, true, data.transaction_id],
        (tx, results) => {
          if (results.rowsAffected > 0) {
            alert('updated');

            // navigation.navigate('myTabs',{screen:'Transaction'})
            // if(promises.length === index+1){
            //   // getTtableTransactionData()
            //   alert('Records Updated Successfully...');
            //   navigation.navigate('myTabs',{screen:'Processed Data'})
            //   // getTtableData()
            //   // getProcesseData()

            // }
          } else alert('Error');
        },
      );
    });
  } else {
    alert('nothing excuting');
  }
};

export const UpdateTableTranscation2 = async (
  data,
  jsondata,
  jsondataid,
  payload,
  index,
) => {
  if (jsondata.success === true) {
    await db.transaction(async tx => {
      await tx.executeSql(
        'UPDATE Transactions set server_id=?, server_sync=? WHERE transaction_id=?',
        [jsondataid, true, data.transaction_id],
        (tx, results) => {
          if (results.rowsAffected > 0) {
            alert('updated');
          } else alert('Error');
        },
      );
    });
  } else {
    alert('nothing excuting');
  }
};
