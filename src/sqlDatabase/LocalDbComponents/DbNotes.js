import db from '../SqliteMainDb';

const insertnotestoDb = async item => {
  console.log(item, 'line4notesarray');
  const insertionPromises = item.notes.map(it => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            'INSERT INTO notes(wrk_ord_nbr,date_created,owner,content,title) VALUES (?,?,?,?,?)',
            [item.id, it.date_created, it.owner, it.content, it.title],
            (tx, results) => {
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

export default insertnotestoDb;
