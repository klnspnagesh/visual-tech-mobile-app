import {Alert} from 'react-native';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';

import db from '../SqliteMainDb';
import {insertTransactionFun} from './CommonTransaction';

export const insertnotestoDb = async (item, identifier, customerId) => {
  const insertionPromises = item.map(it => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            'INSERT INTO note (note_id,work_order_id,type,notes,title,reference_type,reference_id,created_by,created_date,modified_by,modified_date,uuid_id,transaction_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [
              it.id,
              it.workorder_id,
              it.type,
              it.notes,
              it.title,
              identifier ? 10 : it.reference_type,
              identifier ? customerId : it.reference_id,
              it.created_by || '',
              it.created_date || '',
              it.modified_by || '',
              it.modified_date || '',
              it.uuid_id,
              it.transaction_id,
            ],
            async (txinsert, results) => {
              if (results.rowsAffected > 0) {
                // await insertTransactionFun(
                //   'note',
                //   'add',
                //   it.note_id,
                //   true,
                //   it.note_id,
                //   JSON.stringify(it),
                // );
                console.log('note added in db notes successfully');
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


export const insertOrUpdateNotesToDb = async (item, identifier, customerId) => {
  const insertionOrUpdatePromises = item.map(it => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          // First, check if the note_id exists
          tx.executeSql(
            'SELECT note_id FROM note WHERE note_id = ?',
            [it.note_id],
            (txselect, selectResults) => {
              if (selectResults.rows.length > 0) {
                // note_id exists, perform an update
                tx.executeSql(
                  'UPDATE note SET note_id = ? ,  work_order_id = ?, type = ?, notes = ?, title = ?, reference_type = ?, reference_id = ?, created_by = ?, created_date = ?, modified_by = ?, modified_date = ?, uuid_id = ?, transaction_id = ? WHERE note_id = ?',
                  [
                    it.note_id,
                    it.workorder_id,
                    it.type,
                    it.notes,
                    it.title,
                    identifier ? 10 : it.reference_type,
                    identifier ? customerId : it.reference_id,
                    it.created_by || '',
                    it.created_date || '',
                    it.modified_by || '',
                    it.modified_date || '',
                    it.uuid_id,
                    it.transaction_id,
                    it.note_id,
                  ],
                  (txupdate, updateResults) => {
                    if (updateResults.rowsAffected > 0) {
                      console.log('note updated in db notes successfully');
                    }
                    resolve(it);
                  },
                  error => {
                    reject(error);
                  },
                );
              } else {
                // note_id does not exist, perform an insert
                tx.executeSql(
                  'INSERT INTO note (note_id, work_order_id, type, notes, title, reference_type, reference_id, created_by, created_date, modified_by, modified_date, uuid_id, transaction_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                  [
                    it.note_id,
                    it.workorder_id,
                    it.type,
                    it.notes,
                    it.title,
                    identifier ? 10 : it.reference_type,
                    identifier ? customerId : it.reference_id,
                    it.created_by || '',
                    it.created_date || '',
                    it.modified_by || '',
                    it.modified_date || '',
                    it.uuid_id,
                    it.transaction_id,
                  ],
                  (txinsert, insertResults) => {
                    if (insertResults.rowsAffected > 0) {
                      console.log('note added in db notes successfully');
                    }
                    resolve(it);
                  },
                  error => {
                    reject(error);
                  },
                );
              }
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
    const allNotesData = await Promise.all(insertionOrUpdatePromises);
    return allNotesData;
  } catch (error) {
    return Promise.reject(error);
  }
};


export const insertOrUpdateNotesToDbTransactionUploader = async (item, identifier, customerId) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        // First, check if the note_id exists
        tx.executeSql(
          'SELECT note_id FROM note WHERE note_id = ?',
          [item.note_id],
          (txselect, selectResults) => {
            if (selectResults.rows.length > 0) {
              // note_id exists, perform an update
              tx.executeSql(
                'UPDATE note SET note_id = ?, work_order_id = ?, type = ?, notes = ?, title = ?, reference_type = ?, reference_id = ?, created_by = ?, created_date = ?, modified_by = ?, modified_date = ?, uuid_id = ?, transaction_id = ? WHERE note_id = ?',
                [
                  item.note_id,
                  item.workorder_id,
                  item.type,
                  item.notes,
                  item.title,
                  identifier ? 10 : item.reference_type,
                  identifier ? customerId : item.reference_id,
                  item.created_by || '',
                  item.created_date || '',
                  item.modified_by || '',
                  item.modified_date || '',
                  item.uuid_id,
                  item.transaction_id,
                  item.note_id,
                ],
                (txupdate, updateResults) => {
                  if (updateResults.rowsAffected > 0) {
                    console.log('Note updated in db notes successfully');
                  }
                  resolve(item);
                },
                error => {
                  reject(error);
                }
              );
            } else {
              // note_id does not exist, perform an insert
              tx.executeSql(
                'INSERT INTO note (note_id, work_order_id, type, notes, title, reference_type, reference_id, created_by, created_date, modified_by, modified_date, uuid_id, transaction_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                  item.note_id,
                  item.workorder_id,
                  item.type,
                  item.notes,
                  item.title,
                  identifier ? 10 : item.reference_type,
                  identifier ? customerId : item.reference_id,
                  item.created_by || '',
                  item.created_date || '',
                  item.modified_by || '',
                  item.modified_date || '',
                  item.uuid_id,
                  item.transaction_id,
                ],
                (txinsert, insertResults) => {
                  if (insertResults.rowsAffected > 0) {
                    console.log('Note added in db notes successfully');
                  }
                  resolve(item);
                },
                error => {
                  reject(error);
                }
              );
            }
          },
          error => {
            reject(error);
          }
        );
      });
    } catch (error) {
      reject(error);
    }
  });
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
            data?.note_id,
            data?.work_order_id,
            data?.type,
            data?.notes,
            data?.title,
            data?.reference_type,
            data?.reference_id,
            data?.created_date,
            data?.transaction_id,
            data?.uuid_id,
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
