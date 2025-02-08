import {Alert} from 'react-native';
import {ReadFilesFromLocalStorage} from '../../services/LocalDeviceStorage';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import db from '../../sqlDatabase/SqliteMainDb';
import Strings from '../../utils/Strings';
import {notesTagsTypes} from '../../utils/constants';
import {insertAttachmentIfNeeded} from './WorkflowsRepository';

const selectAttachmentByWoWfId =
  'SELECT count(*) FROM attachment WHERE reference_type = ? AND reference_id = ? AND filename = ?';

const insertAttachments =
  'INSERT INTO attachment(file_name, file_type, work_order_id, path_url, original_path_url, reference_id, reference_type) VALUES (?,?,?,?,?,?,?)';

const selectAttachmentByWoId =
  'SELECT * FROM attachment WHERE work_order_id = ? AND reference_type = ? AND  reference_id = ?';

const getAttachmentByWoId = 'SELECT * FROM attachment WHERE work_order_id = ?';

const countstar = 'count(*)';

const insertattachmentlistFn = async (
  item,
  inpObj,
  pathUrl,
  original_path_url,
  conpanyId,
) => {
  try {
    const success = await insertAttachmentIfNeeded(inpObj);
    if (success) {
      // The attachment was inserted successfully or already existed
      // Now you can proceed with your logic here
      // For example, you can continue with inserting into other tables or performing other operations
    } else {
      // The attachment already existed and was not inserted again
      console.info(
        'The attachment already existed and was not inserted again:',
        inpObj,
      );
    }
  } catch (error) {
    // Handle any errors that occur during attachment insertion
    console.error('Error inserting attachment:', error);
    throw error;
  }
};

export const insertOrUpdateAttachment = async (
  attachment,
  handleAttachmentTable,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        // First, check if the record exists using the id
        tx.executeSql(
          `SELECT * FROM attachment WHERE id = ?`,
          [attachment?.id],
          (_, resultSet) => {
            if (resultSet.rows.length > 0) {
              // If the record exists, update it
              tx.executeSql(
                `
                  UPDATE attachment
                  SET work_order_id = ?, 
                      path_url = ?, 
                      original_path_url = ?, 
                      type = ?, 
                      file_name = ?, 
                      file_type = ?, 
                      created_by = ?, 
                      modified_by = ?, 
                      created_date = ?, 
                      modified_date = ?, 
                      reference_type = ?, 
                      reference_id = ?, 
                      uuid_id = ?
                  WHERE id = ?
                `,
                [
                  attachment?.work_order_id,
                  attachment?.file_path,
                  attachment?.original_file_path,
                  attachment?.file_type,
                  attachment?.filename,
                  attachment?.file_type,
                  attachment?.created_by,
                  attachment?.modified_by,
                  attachment?.created_date,
                  attachment?.modified_date,
                  attachment?.reference_type,
                  attachment?.reference_id,
                  attachment?.uuid_uuid,
                  attachment?.id, // Only update where id matches
                ],
                (_, resultSetUpdate) => {
                  if (resultSetUpdate.rowsAffected > 0) {
                    resolve('updated');
                    handleAttachmentTable();
                  } else {
                    resolve(false);
                  }
                },
                (_, errorUpdate) => reject(errorUpdate),
              );
            } else {
              // If the record doesn't exist, insert it
              tx.executeSql(
                `
                  INSERT INTO attachment 
                  (id,work_order_id, path_url, original_path_url, type, file_name, file_type,reference_type, reference_id, uuid_id)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `,
                [
                  attachment?.uuid_uuid,
                  attachment?.work_order_id,
                  attachment?.file_path,
                  attachment?.original_file_path,
                  attachment?.file_type,
                  attachment?.filename,
                  attachment?.file_type,
                  attachment?.reference_type,
                  attachment?.reference_id,
                  attachment?.uuid_uuid,
                ],
                (_, resultSetInsert) => {
                  if (resultSetInsert.rowsAffected > 0) {
                    resolve('inserted');
                  } else {
                    resolve(false);
                  }
                },
                (_, errorInsert) => reject(errorInsert),
              );
            }
          },
          (_, errorSelect) => reject(errorSelect),
        );
      },
      error => reject(error),
      () => {},
    );
  });
};

export const updateAttachment = async (
  attachment,
  uuid_id,
  handleAttachmentTable,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        // Update the record where id matches
        tx.executeSql(
          `
            UPDATE attachment
            SET work_order_id = ?,   
                file_name = ?, 
                file_type = ?, 
                reference_type = ?, 
                reference_id = ?, 
                id = ?
            WHERE id = ?
          `,
          [
            attachment?.work_order_id,
            attachment?.filename,
            attachment?.file_type,
            attachment?.reference_type,
            attachment?.reference_id,
            attachment?.attachment_id,
            uuid_id,
            // Only update where id matches
          ],
          async (_, resultSetUpdate) => {
            if (resultSetUpdate.rowsAffected > 0) {
              resolve('updated');
              await handleAttachmentTable();
            } else {
              resolve('no record updated');
            }
          },
          (_, errorUpdate) => reject(errorUpdate),
        );
      },
      error => reject(error),
      () => {},
    );
  });
};

export const getAttachmentDetails = async (
  work_order_id,
  work_order_workflow_id,
  work_order_step_id,
) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        tx.executeSql(
          selectAttachmentByWoId,
          [work_order_id, notesTagsTypes.work_order_step, work_order_step_id],
          async (txsel, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                const content_type_compressed = await ReadFilesFromLocalStorage(
                  results.rows.item(i).path_url,
                );
                const content_type_original = await ReadFilesFromLocalStorage(
                  results.rows.item(i).original_path_url,
                );
                if (results.rows.item(i).path_url !== null) {
                  attachmentArray.push({
                    file_path: results.rows.item(i).path_url,
                    original_file_path: results.rows.item(i).original_path_url,
                    attachment_name: results.rows.item(i).filename,
                    file_type: results.rows.item(i).file_type,
                    thumbnail: `data:${
                      results.rows.item(i).file_type
                    };base64,${content_type_compressed}`,
                    thumbnail_original: `data:${
                      results.rows.item(i).file_type
                    };base64,${content_type_original}`,
                  });
                }
              }
            }

            resolve(attachmentArray);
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

export const getWorkOrderAttachments = async work_order_id => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        tx.executeSql(
          getAttachmentByWoId,
          [work_order_id],
          async (txsel, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                const content_type_compressed = await ReadFilesFromLocalStorage(
                  results.rows.item(i).path_url,
                );
                const content_type_original = await ReadFilesFromLocalStorage(
                  results.rows.item(i).original_path_url,
                );
                if (results.rows.item(i).path_url !== null) {
                  attachmentArray.push({
                    file_path: results.rows.item(i).path_url,
                    original_file_path: results.rows.item(i).original_path_url,
                    attachment_name: results.rows.item(i).filename,
                    file_type: results.rows.item(i).file_type,
                    thumbnail: `data:${
                      results.rows.item(i).file_type
                    };base64,${content_type_compressed}`,
                    thumbnail_original: `data:${
                      results.rows.item(i).file_type
                    };base64,${content_type_original}`,
                  });
                }
              }
            }

            resolve(attachmentArray);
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

export const insertAttachment = async (
  attachmentData,
  path_url,
  original_path_url,
) => {
  try {
    const selectQuery =
      'SELECT COUNT(*) AS count FROM attachment WHERE work_order_id = ? AND file_name = ?;';
    const selectValues = [
      attachmentData.work_order_id,
      attachmentData.filename,
    ];

    db.transaction(
      tx => {
        tx.executeSql(
          selectQuery,
          selectValues,
          (tx, results) => {
            if (results.rows.length > 0) {
              const count = results.rows.item(0).count;

              if (count > 0) {
                console.warn('Attachment already exists, skipping insertion.');
                return;
              }
            }

            const insertQuery = `
              INSERT INTO attachment (
              id,
                path_url,
                original_path_url,
                type,
                file_name,
                file_type,
                work_order_id,
                reference_id,
                reference_type
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?,?);
            `;

            const values = [
              attachmentData?.attachment_id,
              path_url,
              original_path_url,
              attachmentData?.file_type,
              attachmentData?.filename,
              attachmentData?.file_type,
              attachmentData?.work_order_id,
              attachmentData?.reference_id,
              attachmentData?.reference_type,
            ];

            tx.executeSql(
              insertQuery,
              values,
              () => {
                console.log(
                  'Attachment inserted successfully:',
                  attachmentData.filename,
                );
              },
              error => {
                console.error('Error inserting attachment:', error);
              },
            );
          },
          error => {
            console.error('Error checking existing attachment:', error);
          },
        );
      },
      txError => {
        console.error('Transaction error:', txError);
      },
    );
  } catch (error) {
    console.error('Unexpected error in insertAttachment:', error);
  }
};

export default insertattachmentlistFn;
