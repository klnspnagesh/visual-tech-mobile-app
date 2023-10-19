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
  console.log('entering into common');
  // let temp = [];

  console.log('testing');

  db.transaction(async tx => {
    // Create the "Transactions" table if it doesn't exist

    // Now, select data from the "Transactions" table
    await tx.executeSql('SELECT * from Transactions', [], (txn, res) => {
      console.log(res, 'res22');
      // for (let i = 0; i < res.rows.length; ++i) {
      //   temp.push(res.rows.item(i));
      // }
      // console.log(temp, 'common');
      // getApiData(temp);
    });
  });
}

const getApiData = async temp => {
  //  console.log(temp,"api call before")
  await temp.map((data, index) =>
    // console.log(data, 'itemsssssssss')
    promises.push(getDataFromTable(data, index)),
  );
  Promise.all(promises).then(() => {
    //When all promises are donde, this code is executed;
    console.log('yaaay!');
  });
};

export const getDataFromTable = async (data, index) => {
  if (data.table_name === 'Notes') {
    await db.transaction(txn => {
      txn.executeSql(
        'SELECT * FROM Notes WHERE id=?',
        [data.index_id],
        (txn, res) => {
          console.log(res.rows.item(0), data.index_id, 'if notes');
          let payload = res.rows.item(0);
          // let notes = payload.notes;
          // let date =  payload.created_date;
          // let title =  payload.title;

          addWONotesAsync(payload.notes, payload.created_date, payload.title)
            .then(jData => {
              if (jData?.data) {
                console.log(jData, 'if notes');
                let noteId = jData.data.id;
                UpdateTableTranscation(data, jData, noteId, payload, index);
              } else {
                console.log('else notes');
                addWONotesAsync(
                  payload.notes,
                  payload.created_date,
                  payload.title,
                )
                  .then(jData => {
                    if (jData?.data) {
                      console.log(jData, ' 2nd if notes');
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
                    console.log(err, 'error');
                  });
              }
            })
            .catch(err => {
              console.log(err, 'error');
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
                console.log(jdata, 'if attachments');
                let attachmentid = jdata.data.attachment.id;
                UpdateTableTranscation2(
                  data,
                  jdata,
                  attachmentid,
                  payload,
                  index,
                );
              } else {
                console.log('else attachments');
                attachmentApi(payload)
                  .then(jdata => {
                    if (jdata?.data) {
                      console.log(jdata, '2nd if notes');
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
                    console.log(err, 'error');
                  });
              }
            })
            .catch(err => {
              console.log(err, 'error');
            });
        },
      );
    });
  }
};

export const attachmentApi = async payload => {
  console.log(
    payload.file_type,
    payload.filename,
    payload.thumbnail,
    'attachment payload',
  );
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
        console.log(resJson, inputObj, 'attachment resjson');

        return resJson;
      })

      .catch(_err => {
        console.log(_err, 'catch clause');
      });

    return res;
  } catch (error) {
    console.log(error, 'catch2');
  }
};

export const addWONotesAsync = async (note, date, title) => {
  console.log(note, date, title, 'api payload data');
  let technician = '124';
  const inpObj = {
    content: note,
    title: title,
    technician: technician,
  };
  console.log(inpObj, 'inpobj <-------->');
  // const inpObj = {
  //   note: note,
  //   date_created: date,
  //   title: title,
  // }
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
        console.log(resJson, inpObj, 'notes resjson');

        return resJson;
      })

      .catch(_err => {
        console.log(_err, 'catch clause');
      });

    return res;
  } catch (error) {
    console.log(error, 'catch2');
  }
};

export const UpdateTableTranscation = async (
  data,
  jsondata,
  jsondataid,
  payload,
  index,
) => {
  console.log('entering into update table', data);
  // const [bool,setbool] = React.useState(false);
  console.log(payload.id, 'payload_id Notessss');
  console.log(jsondataid, 'server id');
  if (jsondata.success === true) {
    // console.log(jsondata, "json success")
    // console.log(db,"database")
    await db.transaction(tx => {
      tx.executeSql(
        'UPDATE Transactions set server_id=?, server_sync=? WHERE transaction_id=?',
        [jsondataid, true, data.transaction_id],
        (tx, results) => {
          // console.log('Results', results);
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
  console.log('entering into update table', data);
  // const [bool,setbool] = React.useState(false);
  console.log(payload.id, 'payload_id_attachments');
  console.log(jsondataid, 'server id');
  if (jsondata.success === true) {
    // console.log(jsondata, "json success")
    // console.log(db,"database")
    await db.transaction(async tx => {
      await tx.executeSql(
        'UPDATE Transactions set server_id=?, server_sync=? WHERE transaction_id=?',
        [jsondataid, true, data.transaction_id],
        (tx, results) => {
          // console.log('Results', results);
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

//  export const getProcesseData = () => {
//     console.log('getProcesseData')
//     db.transaction(tx => {
//       tx.executeSql(
//         'SELECT * FROM Transactions WHERE server_sync=?',
//         [1],
//         (tx, results) => {
//           // console.log(results, 'processed Data Count');
//           let temp = [];
//           for (let i = 0; i < results.rows.length; ++i) {
//             // console.log(results.rows.item(i),"processed data");
//              temp.push(results.rows.item(i));
//              return temp;
//           }
//           console.log(temp,"temppp")
//           // setuser_id(temp.id);
//           // setUserListItems(temp);
//         },
//       );
//     });
//   };
