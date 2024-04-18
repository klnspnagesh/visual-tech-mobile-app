import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import db from '../SqliteMainDb';
import {insertTransactionFun} from './CommonTransaction';

export const insertnotestoDb = async item => {
  console.log(item, 'line06dbnotes');
  const network = await InternetConnectionCheck();

  const insertionPromises = item.map(it => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            'INSERT INTO notes(id,workorder_id,customer_id,created_date,technician_id,notes,title,workorder_workflow_id,workorder_step_id) VALUES (?,?,?,?,?,?,?,?,?)',
            [
              it.id,
              it.workorder_id,
              it.customer_id,
              it.created_date,
              it.technician_id,
              it.notes,
              it.title,
              it.workorder_workflow_id,
              it.workorder_step_id,
              // Number(it.technician_id), //owner
            ],
            async (txinsert, results) => {
              console.log(results, 'line28');
              if (results.rowsAffected > 0) {
                await insertTransactionFun(
                  'notes',
                  'add',
                  it.id,
                  network ? true : false,
                  it.id,
                  JSON.stringify(it),
                );
              }
              console.log(it, 'line39');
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
          'UPDATE notes SET notes=? WHERE id=?',
          [item[0].notes, item[0].id],
          async (_, results) => {
            if (results.rowsAffected > 0) {
              // Rows were updated
              await insertTransactionFun(
                'notes',
                'update',
                item[0].id,
                network ? true : false,
                item[0].id,
                JSON.stringify(item[0]),
              );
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
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT  * FROM notes WHERE workorder_id = ? AND workorder_workflow_id = ? AND  workorder_step_id = ?',
          [work_order_id, work_order_workflow_id, work_order_step_id],
          (txselect, results) => {
            let NotesArray = [];
            for (let i = 0; i < results.rows.length; i++) {
              NotesArray.push(results.rows.item(i));
            }

            const NotesObj = {workorder_workflow_step_notes: NotesArray};
            resolve(NotesObj);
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
};
