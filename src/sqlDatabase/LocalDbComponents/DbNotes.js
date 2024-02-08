import db from '../SqliteMainDb';

export const insertnotestoDb = async item => {
  console.log(item, 'line04');
  const insertionPromises = item.map(it => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            'INSERT INTO notes(id,wrk_ord_nbr,date_created,technician_id,content,title,workorder_workflow_id,workorder_step_id,owner) VALUES (?,?,?,?,?,?,?,?,?)',
            [
              it.id,
              it.workorder_id,
              it.created_date,
              it.technician_id,
              it.notes,
              it.title,
              it.workorder_workflow_id,
              it.workorder_step_id,
              Number(it.technician_id), //owner
            ],
            (txinsert, results) => {
              console.log(it, 'line22');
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
  console.log(
    work_order_id,
    work_order_workflow_id,
    work_order_step_id,
    'line51',
  );
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT content, * FROM notes WHERE wrk_ord_nbr = ? AND workorder_workflow_id = ? AND  workorder_step_id = ?',
          [work_order_id, work_order_workflow_id, work_order_step_id],
          (txselect, results) => {
            let NotesArray = [];
            for (let i = 0; i < results.rows.length; i++) {
              NotesArray.push(results.rows.item(i));
            }
            console.log(NotesArray, 'line608');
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
