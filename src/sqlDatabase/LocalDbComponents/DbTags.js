import {notesTagsTypes} from '../../utils/constants';
import db from '../SqliteMainDb';

export const inserttaglistFn = async item => {
  const tagArray = [];
  await Promise.all(
    item.map(async it => {
      try {
        // "CREATE TABLE IF NOT EXISTS tag(sponsor_id INT,work_order_id INT,tag_data VARCHAR(250),created_by INT, modified_by INT,created_date TEXT,modified_date TEXT,color VARCHAR(20),tag_id INT PRIMARY KEY,reference_type INT,reference_id INT,edit_allowed INT,uuid_id VARCHAR(200));",
        await new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'INSERT INTO tag(work_order_id,tag_data,color,tag_id,created_by,modified_by,created_date,modified_date,sponsor_id,reference_type,reference_id,edit_allowed,uuid_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
              [
                it.work_order_id,
                it.tag_data,
                it.color,
                it.tag_id,
                it.created_by,
                it.modified_by,
                it.created_date,
                it.modified_date,
                it.sponsor_id,
                it.workorder_workflow_id ? 50 : 100, //refType should send
                it.workorder_workflow_id
                  ? it.workorder_workflow_id
                  : it.work_order_id,
                0,
                0,
              ],
              (txinsert, results) => {
                if (results && results.insertId) {
                  resolve(it);
                } else {
                  const error = new Error('Tag insertion failed');

                  reject(error);
                }
              },
              error => {
                reject(error);
              },
            );
          });
        });
      } catch (error) {}
    }),
  );

  return tagArray;
};

// export const gettagDetails = async (work_order_id, WoWfId) => {
//   return new Promise((resolve, reject) => {
//     db.transaction(tx => {
//       tx.executeSql(
//         'SELECT * FROM tag WHERE work_order_id = ? AND reference_id = ? AND reference_type=50',
//         [work_order_id, WoWfId],
//         (_, results) => {
//           let tagsArray = [];
//           for (let i = 0; i < results.rows.length; i++) {
//             tagsArray.push(results.rows.item(i));
//           }
//           resolve(tagsArray);
//         },
//         (_, error) => {
//           reject(error);
//         },
//       );
//     });
//   });
// };

export const gettagDetails = async (work_order_id, WoWfId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM tag WHERE work_order_id = ? AND reference_id = ? AND reference_type= ?',
        [work_order_id, WoWfId, notesTagsTypes.work_order_work_flow],
        (_, results) => {
          let tagsArray = [];
          for (let i = 0; i < results.rows.length; i++) {
            tagsArray.push(results.rows.item(i));
          }

          resolve(tagsArray);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
export const getEquiptagDetails = async (work_order_id, eqpId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM tag WHERE reference_type=11 AND work_order_id = ? AND reference_id = ? ',
        [work_order_id, eqpId],
        (_, results) => {
          let tagsArray = [];
          for (let i = 0; i < results.rows.length; i++) {
            tagsArray.push(results.rows.item(i));
          }

          resolve(tagsArray);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

// export const getCusttagDetails = async customer_id => {
//   return new Promise((resolve, reject) => {
//     db.transaction(tx => {
//       tx.executeSql(
//         'SELECT tag.* FROM tag INNER JOIN work_order ON tag.work_order_id = work_order.work_order_id WHERE work_order.customer_id = ?',
//         [customer_id],
//         (_, results) => {
//           let tagsArray = [];
//           for (let i = 0; i < results.rows.length; i++) {
//             tagsArray.push(results.rows.item(i));
//           }
//           resolve(tagsArray);
//         },
//         (_, error) => {
//           reject(error);
//         },
//       );
//     });
//   });
// };

export const getCusttagDetails = async customer_id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM tag WHERE reference_id= ? AND reference_type=10',
        [customer_id],
        (_, results) => {
          let tagsArray = [];
          for (let i = 0; i < results.rows.length; i++) {
            tagsArray.push(results.rows.item(i));
          }

          resolve(tagsArray);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
export default inserttaglistFn;

export const createandUpdateTagFn = async (tagItem, uuid) => {
  return new Promise((resolve, reject) => {
    try {
      // Begin a transaction
      db.transaction(async tx => {
        // First, check if the tag already exists
        tx.executeSql(
          'SELECT * FROM tag WHERE tag_id = ?',
          [tagItem?.tag_id ? tagItem?.tag_id : uuid],
          async (tx, results) => {
            if (results.rows.length > 0) {
              // Update the existing tag
              tx.executeSql(
                'UPDATE tag SET sponsor_id = ?, work_order_id = ?, tag_data = ?, created_by = ?, modified_by = ?, created_date = ?, modified_date = ?, color = ?, reference_type = ?, reference_id = ?, edit_allowed = ?, uuid_id = ? WHERE tag_id = ?',
                [
                  tagItem.sponsor_id || 0,
                  tagItem.work_order_id || 0,
                  tagItem.tag_data ? tagItem.tag_data : tagItem.name,
                  tagItem.created_by || '',
                  tagItem.modified_by || '',
                  tagItem.created_date || '',
                  tagItem.modified_date || '',
                  tagItem.color || '',
                  tagItem.reference_type
                    ? tagItem.reference_type
                    : tagItem.referenceType || 0,
                  tagItem.reference_id
                    ? tagItem.reference_id
                    : tagItem.referenceId,
                  tagItem.edit_allowed || '',
                  tagItem.uuid_id ? tagItem.uuid_id : uuid,
                  tagItem.tag_id ? tagItem.tag_id : uuid,
                ],
                async (innertx, results) => {
                  if (results.rowsAffected > 0) {
                    // Resolve with the updated tag details
                    resolve(tagItem);
                  } else {
                    reject(new Error('Failed to update the tag'));
                  }
                },
                error => {
                  console.error('Error updating tag:', error);
                  reject(error);
                },
              );
            } else {
              // Insert a new tag if it doesn't exist
              tx.executeSql(
                'INSERT INTO tag (tag_id, sponsor_id, work_order_id, tag_data, created_by, modified_by, created_date, modified_date, color, reference_type, reference_id, edit_allowed, uuid_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                  tagItem.tag_id ? tagItem.tag_id : uuid,
                  tagItem.sponsor_id || 0,
                  tagItem.work_order_id || 0,
                  tagItem.tag_data ? tagItem.tag_data : tagItem.name,
                  tagItem.created_by || '',
                  tagItem.modified_by || '',
                  tagItem.created_date || '',
                  tagItem.modified_date || '',
                  tagItem.color || '',
                  tagItem.reference_type
                    ? tagItem.reference_type
                    : tagItem.referenceType,
                  tagItem.reference_id
                    ? tagItem.reference_id
                    : tagItem?.referenceId,
                  tagItem.edit_allowed || '',
                  tagItem.uuid_id ? tagItem.uuid_id : uuid,
                ],
                async (innertx, results) => {
                  if (results && results.insertId) {
                    innertx.executeSql(
                      'select * from tag',
                      [],
                      async (_tx, tes) => {
                        const dataObj = {
                          data: tes.rows.item(tes.rows.length - 1),
                          success: true,
                        };

                        resolve(dataObj);
                      },
                    );
                    // Resolve with the inserted item
                  } else {
                    reject(new Error('Failed to insert the tag'));
                  }
                },
                error => {
                  console.error('Error inserting tag:', error);
                  reject(error);
                },
              );
            }
          },
          error => {
            console.error('Error checking tag existence:', error);
            reject(error);
          },
        );
      });
    } catch (error) {
      console.error('Transaction error:', error);
      reject(error); // Rethrow the error to be caught by the caller
    }
  });
};

export const updateTagFnWithUUID = async (tagItem, uuid) => {
  return new Promise((resolve, reject) => {
    try {
      // Begin a transaction
      db.transaction(async tx => {
        // Update the existing tag
        tx.executeSql(
          'UPDATE tag SET tag_id = ? , sponsor_id = ?, work_order_id = ?, tag_data = ?, created_by = ?, modified_by = ?, created_date = ?, modified_date = ?, color = ?, reference_type = ?, reference_id = ?, edit_allowed = ?, uuid_id = ? WHERE tag_id = ?',
          [
            tagItem.tag_id,
            tagItem.sponsor_id || 0,
            tagItem.work_order_id || 0,
            tagItem.tag_data || '',
            tagItem.created_by || '',
            tagItem.modified_by || '',
            tagItem.created_date || '',
            tagItem.modified_date || '',
            tagItem.color || '',
            tagItem.reference_type || 0,
            tagItem.reference_id || 0,
            tagItem.edit_allowed || '',
            tagItem.uuid_id,
            uuid,
          ],
          async (innertx, results) => {
            if (results.rowsAffected > 0) {
              // Resolve with the updated tag details
              resolve(tagItem);
            } else {
              reject(
                new Error(
                  'Failed to update the tag: No tag found with the provided ID',
                ),
              );
            }
          },
          error => {
            console.error('Error updating tag:', error);
            reject(error);
          },
        );
      });
    } catch (error) {
      console.error('Transaction error:', error);
      reject(error); // Rethrow the error to be caught by the caller
    }
  });
};
