import db from '../SqliteMainDb';

export const insertnotestoDb = async item => {
  console.log(item, 'line4notesarray');
  const insertionPromises = item.notes.map(it => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            'INSERT INTO notes(wrk_ord_nbr,date_created,owner,content,title) VALUES (?,?,?,?,?)',
            [item.id, it.date_created, it.owner, it.content, it.title],
            (tx, results) => {
              console.log(results, 'line1333');
              // Instead of resolving individual rows here, resolve with the 'it' object
              resolve(it);
            },
            error => {
              console.log('Error inserting notes', error);
              reject(error); // Reject the promise in case of an error
            },
          );
        });
      } catch (error) {
        console.log(error);
        reject(error); // Reject the promise in case of an error
      }
    });
  });

  try {
    const allNotesData = await Promise.all(insertionPromises);
    // 'allNotesData' now contains an array of 'it' objects, representing the inserted notes

    // You can process 'allNotesData' here if needed
    console.log(allNotesData, 'line42');
    return allNotesData; // Return the array of inserted notes
  } catch (error) {
    // Handle errors here if necessary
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
            console.log(results, 'line53');
            let NotesArray = [];
            for (let i = 0; i < results.rows.length; i++) {
              NotesArray.push(results.rows.item(i));
            }
            console.log(NotesArray, 'line60notes');

            // NotesArray.push(results);

            // console.log(NotesArray, 'line59');
            // // Instead of resolving individual rows here, resolve with the 'it' object
            resolve(NotesArray);
          },
          error => {
            console.log('Error inserting notes', error);
            reject(error); // Reject the promise in case of an error
          },
        );
      });
    } catch (error) {
      console.log(error);
      reject(error); // Reject the promise in case of an error
    }
  });
};
