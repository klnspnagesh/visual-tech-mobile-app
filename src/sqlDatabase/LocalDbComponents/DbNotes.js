import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';

import db from '../SqliteMainDb';
import {insertTransactionFun} from './CommonTransaction';

export const insertnotestoDb = async (item, identifier, customerId) => {
  const insertionPromises = item.map(it => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            'INSERT INTO note (note_id,work_order_id,type,notes,title,reference_type,reference_id,created_date,uuid_id,transaction_id) VALUES (?,?,?,?,?,?,?,?,?,?)',
            [
              it?.id || 0,
              it?.workorder_id || 0,
              it?.type || '',
              it?.notes || '',
              it?.title || '',
              identifier ? 10 : it?.reference_type || 0,
              identifier ? customerId : it?.reference_id || 0,
              it?.created_date || '',
              it?.uuid_id || '',
              it?.transId,
            ],
            async (txinsert, results) => {
              // if (results.rowsAffected > 0) {
              //   await insertTransactionFun(
              //     'note',
              //     'add',
              //     it.id,
              //     network ? true : false,
              //     it.id,
              //     JSON.stringify(it),
              //   );
              // }
              resolve(it);
            },
            error => {
              reject(error);
            },
          );
        });
      } catch (error) {
        reject(error);
      }
    });
  });

  try {
    const allNotesData = await Promise.all(insertionPromises);
    return allNotesData;
  } catch (error) {
    return Promise.reject(error);
  }
};

export const upDateNotes = async item => {
  const network = await InternetConnectionCheck();

  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE note SET notes=? WHERE note_id=?',
          [item[0].notes, item[0].id],
          async (_, results) => {
            if (results.rowsAffected > 0) {
              // Rows were updated
              await insertTransactionFun(
                'note',
                'update',
                item[0].id,
                network ? true : false,
                item[0].id,
                JSON.stringify(item[0]),
              );

              resolve(item);
            } else {
              // No rows were updated
              reject(new Error('No rows were updated'));
            }
          },
          (_, error) => {
            reject(error);
            return true; // Returning true here to rollback the transaction
          },
        );
      });
    } catch (error) {
      reject(error);
    }
  });
};


export const upDateNotesAfterAsyn = async (transID,data,serverID,type) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE note SET note_id = ?, work_order_id = ?, type = ?, notes = ? , title = ? , reference_type = ? , reference_id = ? , created_date = ? , transaction_id = ? , uuid_id = ?  WHERE transaction_id=?',
          [
            data?.data?.note_id,
            data?.data?.work_order_id,
            data?.data?.type,
            data?.data?.notes,
            data?.data?.title,
            data?.data?.reference_type,
            data?.data?.reference_id,
            data?.data?.created_date,
            data?.data?.transaction_id,
            data?.data?.uuid_id,
            transID,
          ],
          async (_, results) => {
            if (results.rowsAffected > 0) {
              console.warn(results)
              resolve(data);
            } else {
              // No rows were updated
              reject(new Error('No rows were updated'));
            }
          },
          (_, error) => {
            reject(error);
            return true; // Returning true here to rollback the transaction
          },
        );
      });
    } catch (error) {
      reject(error);
    }
  });
};

export const getnotesDetails = async (
  work_order_id,
  work_order_workflow_id,
  work_order_step_id,
) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM note WHERE reference_id = ?',
          [work_order_step_id],
          (tx, results) => {
            let NotesArray = [];
            for (let i = 0; i < results.rows.length; i++) {
              NotesArray.push(results.rows.item(i));
            }

            const NotesObj = {workorder_workflow_step_notes: NotesArray};
            resolve(NotesObj); // Assuming resolve and reject are available in the scope
          },
          (tx, error) => {
            // Corrected parameter name from error to error
            console.error('Error executing SQL query:', error);
            reject(error);
          },
        );
      });
    } catch (error) {
      console.error('Error in getnotesDetails:', error);
      reject(error);
    }
  });
};
