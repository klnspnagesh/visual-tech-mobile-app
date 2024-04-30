import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import db from '../SqliteMainDb';
import {insertTransactionFun} from './CommonTransaction';

export const insertnotestoDb = async item => {
  const network = await InternetConnectionCheck();

  const insertionPromises = item.map(it => {
    console.log(item, 'dbnotessss');
    return new Promise((resolve, reject) => {
      try {
        // "CREATE TABLE IF NOT EXISTS note(id INT primary key,work_order_id INT,type VARCHAR(200),notes text,created_by INT,modified_by INT,created_date TEXT,modified_date TEXT,title VARCHAR(20),reference_type INT,reference_id INT,transaction_id INT,uuid_id VARCHAR(200));",
        db.transaction(tx => {
          tx.executeSql(
            'INSERT INTO note(id,work_order_id,type,notes,title,reference_type,reference_id,transaction_id,uuid_id) VALUES (?,?,?,?,?,?,?,?,?)',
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
              console.log(results, 'noteresults');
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
          'UPDATE note SET notes=? WHERE id=?',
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
          'SELECT  * FROM note WHERE reference_type= 40 AND reference_id  = ?',
          [work_order_workflow_id],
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
