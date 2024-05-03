import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {notesTagsTypes} from '../../utils/constants';
import db from '../SqliteMainDb';
import {insertTransactionFun} from './CommonTransaction';

export const insertnotestoDb = async item => {
  console.log(item, 'dbItem');
  const network = await InternetConnectionCheck();

  const insertionPromises = item.map(it => {
    console.log(item, 'dbnoteitem');
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            'INSERT INTO note(note_id,work_order_id,type,notes,title,reference_type,reference_id,transaction_id,uuid_id) VALUES (?,?,?,?,?,?,?,?,?)',
            [
              it.id,
              it.workorder_id,
              it.type,
              it.notes,
              it.title,
              it.reference_type,
              it.reference_id,
              it.transaction_id,
              '',
            ],
            async (txinsert, results) => {
              console.log(results, 'line28');
              if (results.rowsAffected > 0) {
                await insertTransactionFun(
                  'note',
                  'add',
                  it.id,
                  network ? true : false,
                  it.id,
                  JSON.stringify(it),
                );
              }
              console.log(it, 'final');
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
  console.log(item, 'line58update');
  const network = await InternetConnectionCheck();

  return new Promise((resolve, reject) => {
    console.log(item, 'entered');
    try {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE note SET notes=? WHERE note_id=?',
          [item[0].notes, item[0].id],
          async (_, results) => {
            console.log(results, 'lineresults');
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
              console.log(results, 'updateresults');
              resolve(results);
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
  console.log(work_order_step_id, work_order_id, 'notesdetails');
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM note WHERE reference_id = ?',
          [work_order_step_id],
          (tx, results) => {
            console.log(results, 'notesresultsfinal');
            let NotesArray = [];
            for (let i = 0; i < results.rows.length; i++) {
              NotesArray.push(results.rows.item(i));
            }
            console.log(NotesArray, 'linenotesarray');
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
