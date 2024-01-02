import db from '../SqliteMainDb';

export const insertnotestoDb = async item => {
  const insertionPromises = item.map(it => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            'INSERT INTO notes(id,wrk_ord_nbr,date_created,technician_id,content,title,workorder_workflow_id,workorder_step_id) VALUES (?,?,?,?,?,?,?,?)',
            [
              it.id,
              it.workorder_id,
              it.created_date,
              it.technician_id,
              it.notes,
              it.title,
              it.workorder_workflow_id,
              it.workorder_step_id,
            ],
            (tx, results) => {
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

export const getnotesDetails = async (
  work_order_id,
  work_order_workflow_id,
  work_order_step_id,
) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        const NotesArray = [];
        tx.executeSql(
          'SELECT content, * FROM notes WHERE wrk_ord_nbr = ? AND workorder_workflow_id = ? AND  workorder_step_id = ?',
          [work_order_id, work_order_workflow_id, work_order_step_id],
          (tx, results) => {
            let NotesArray = [];
            for (let i = 0; i < results.rows.length; i++) {
              NotesArray.push(results.rows.item(i));
            }
            resolve(NotesArray);
          },
          error => {
            reject(error); // Reject the promise in case of an error
          },
        );
      });
    } catch (error) {
      reject(error); // Reject the promise in case of an error
    }
  });
};
