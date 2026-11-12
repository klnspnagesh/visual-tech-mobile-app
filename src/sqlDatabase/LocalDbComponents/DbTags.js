import {MathTruncHandler} from '../../components/MathTruncHandler';
import { useLoginDetailsStore } from '../../store/globalStore';
import {notesTagsTypes} from '../../utils/constants';
import Strings from '../../utils/Strings';
import db from '../SqliteMainDb';
import {workflowReferenceTypes} from '../../screens/workflow/WorkflowParent';

export const inserttaglistFn = async item => {
  const tagArray = [];
  await Promise.all(
    item.map(async it => {
      try {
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

export const gettagDetails = async (WoWfId) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM tag WHERE reference_id = ? AND reference_type = ? AND sponsor_id = ?',
          [
            MathTruncHandler(WoWfId),
            workflowReferenceTypes().workflow,
            MathTruncHandler(loggedInSponsor),
          ],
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
  } catch (error) {
    throw error;
  }
};

export const getEquiptagDetails = async (work_order_id, eqpId, pageName) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      let query = 'SELECT * FROM tag WHERE reference_type=11 AND reference_id = ?';
      let params = [eqpId];

      if (pageName?.toLowerCase().includes('workflow') || pageName?.toLowerCase().includes('workorder')) {
        query += ' AND work_order_id = ?';
        params.push(work_order_id);
      }

      tx.executeSql(
        query,
        params,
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
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  return new Promise((resolve, reject) => {
    try {
      // Begin a transaction
      db.transaction(async tx => {
        // First, check if the tag already exists
        tx.executeSql(
          'SELECT * FROM tag WHERE tag_id = ?',
          [tagItem?.tag_id || uuid],
          async (tx, results) => {
            if (results.rows.length > 0) {
              // Update the existing tag
              tx.executeSql(
                'UPDATE tag SET sponsor_id = ?, work_order_id = ?, tag_data = ?, created_by = ?, modified_by = ?, created_date = ?, modified_date = ?, color = ?, reference_type = ?, reference_id = ?, edit_allowed = ?, uuid_id = ? WHERE tag_id = ?',
                [
                  loggedInSponsor || 0,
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
                  reject(error);
                },
              );
            } else {
              // Insert a new tag if it doesn't exist
              tx.executeSql(
                'INSERT INTO tag (tag_id, sponsor_id, work_order_id, tag_data, created_by, modified_by, created_date, modified_date, color, reference_type, reference_id, edit_allowed, uuid_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                  tagItem.tag_id ? tagItem.tag_id : uuid,
                  loggedInSponsor || 0,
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
      reject(error); // Rethrow the error to be caught by the caller
    }
  });
};

export const updateTagFnWithUUID = async (tagItem, uuid) => {
  return new Promise((resolve, reject) => {
    try {
      // Begin a transaction
      db.transaction(async tx => {
        if (tagItem?.tag_id != null && String(tagItem.tag_id) !== String(uuid)) {
          tx.executeSql(
            'DELETE FROM tag WHERE tag_id = ? AND EXISTS (SELECT 1 FROM tag WHERE tag_id = ?)',
            [tagItem.tag_id, uuid],
          );
        }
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
            reject(error);
          },
        );
      });
    } catch (error) {
      reject(error); // Rethrow the error to be caught by the caller
    }
  });
};
