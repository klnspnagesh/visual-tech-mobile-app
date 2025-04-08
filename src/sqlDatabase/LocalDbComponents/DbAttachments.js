import {ReadFilesFromLocalStorage} from '../../services/LocalDeviceStorage';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import db from '../../sqlDatabase/SqliteMainDb';
import {
  ACCEPT,
  APIMETHODS,
  CONTENT_TYPE,
  notesTagsTypes,
  TOKEN,
} from '../../utils/constants';
import {insertAttachmentIfNeeded} from './WorkflowsRepository';
import RNFetchBlob from 'rn-fetch-blob';
import {addTransactionInUUID} from '../../services/uuidOperations';
import {insertTransactionFun, UpdateTransactionFun} from './CommonTransaction';
import Environment from '../../config/Environment';

const selectAttachmentByWoWfId =
  'SELECT count(*) FROM attachment WHERE reference_type = ? AND reference_id = ? AND filename = ?';

const insertAttachments =
  'INSERT INTO attachment(file_name, file_type, work_order_id, path_url, original_path_url, reference_id, reference_type) VALUES (?,?,?,?,?,?,?)';

const selectAttachmentByWoId =
  'SELECT * FROM attachment WHERE work_order_id = ? AND reference_type = ? AND  reference_id = ?';

const selectAttachmentByfileName =
  'SELECT * FROM attachment WHERE work_order_id = ? AND reference_type = ? AND  reference_id = ? AND  file_name= ?';
const selectAttachmentByfileNameforCustomer =
  'SELECT * FROM attachment WHERE  reference_type = ? AND  reference_id = ? AND  file_name= ?';
const getAttachmentByWoId = `SELECT * FROM attachment WHERE work_order_id = ? AND reference_type != (${notesTagsTypes.customer})`;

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
    }
  } catch (error) {
    // Handle any errors that occur during attachment insertion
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
          (_, resultSetById) => {
            // Check if a record exists with the same reference_id and file_name
            tx.executeSql(
              `SELECT * FROM attachment WHERE reference_id = ? AND file_name = ?`,
              [attachment?.reference_id, attachment?.filename],
              (_, resultSetByRefAndName) => {
                if (resultSetByRefAndName.rows.length > 0) {
                  resolve(false); // Record with the same reference_id and file_name exists, skip
                  return;
                }

                if (resultSetById.rows.length > 0) {
                  // If the record exists (by ID), update it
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
                  // If the record doesn't exist (by ID), insert it
                  tx.executeSql(
                    `
                      INSERT INTO attachment 
                      (id, work_order_id, path_url, original_path_url, type, file_name, file_type, reference_type, reference_id, uuid_id)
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
              (_, errorRefAndName) => reject(errorRefAndName),
            );
          },
          (_, errorById) => reject(errorById),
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
                    attachment_name: results.rows.item(i).file_name,
                    file_type: results.rows.item(i).file_type,
                    reference_type: results.rows.item(i).reference_type,
                    reference_id: results.rows.item(i).reference_id,
                    thumbnail: `data:${
                      results.rows.item(i).file_type
                    };base64,${content_type_compressed}`,
                    thumbnail_original: `data:${
                      results.rows.item(i).file_type
                    };base64,${content_type_original}`,
                    attachment_id: results.rows.item(i).id,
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
export const getAttachmentDetailsByFilename = async (
  work_order_id,
  work_order_workflow_id,
  work_order_step_id,
  file_name,
) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        tx.executeSql(
          selectAttachmentByfileName,
          [
            work_order_id,
            notesTagsTypes.work_order_step,
            work_order_step_id,
            file_name,
          ],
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
                    attachment_name: results.rows.item(i).file_name,
                    file_type: results.rows.item(i).file_type,
                    reference_type: results.rows.item(i).reference_type,
                    reference_id: results.rows.item(i).reference_id,
                    thumbnail: `data:${
                      results.rows.item(i).file_type
                    };base64,${content_type_compressed}`,
                    thumbnail_original: `data:${
                      results.rows.item(i).file_type
                    };base64,${content_type_original}`,
                    attachment_id: results.rows.item(i).id,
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

export const getAttachmentDetailsByFilenameForCustomer = async (
  reference_type,
  reference_id,
  file_name,
) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        tx.executeSql(
          selectAttachmentByfileNameforCustomer,
          [reference_type, reference_id, file_name],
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
                    attachment_name: results?.rows?.item(0)?.filename,
                    attachment_type: results?.rows?.item(0)?.file_type,
                    company_id: results?.rows?.item(0)?.sponsor_id,
                    customer_id: results?.rows?.item(0)?.reference_id,
                    equipment_id: results?.rows?.item(0)?.equipment_id,
                    file_type: results?.rows?.item(0)?.file_type,
                    id: results?.rows?.item(0)?.id,
                    technician_id: results?.rows?.item(0)?.technician_id,
                    file_path: results?.rows?.item(0)?.path_url,
                    original_file_path:
                      results?.rows?.item(0)?.original_path_url,
                    workorder_id: results?.rows?.item(0)?.work_order_id,
                    workorder_step_id:
                      results?.rows?.item(0)?.workorder_step_id,
                    workorder_workflow_id:
                      results?.rows?.item(0)?.workorder_workflow_id,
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
                    attachment_name: results.rows.item(i).file_name,
                    file_type: results.rows.item(i).file_type,
                    attachment_id: results.rows.item(i).id,
                    reference_type: results.rows.item(i).reference_type,
                    reference_id: results.rows.item(i).reference_id,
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
              () => {},
              error => {},
            );
          },
          error => {},
        );
      },
      txError => {},
    );
  } catch (error) {}
};

export const DeleteAttachmnetById = async (isConnected, uuidNo, attachId) => {
  try {
    const requestUrl =
      Environment.ninePackUrl + `/attachment/attachment/${attachId}/delete`;
    await addTransactionInUUID('', uuidNo);
    await insertTransactionFun(
      'Attachment Delete',
      'Delete',
      attachId,
      false,
      uuidNo,
      requestUrl,
      JSON.stringify({Attachment: `Delete${attachId}`}),
      isConnected,
    );
    if (isConnected) {
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      };
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(APIMETHODS.DELETE, requestUrl, headers)
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
            await UpdateTransactionFun(
              isConnected,
              attachId,
              uuidNo,
              JSON.stringify(resJson),
            );
          }
          return resJson;
        })
        .catch(_err => {
          throw new Error('Failed to delete Attachment online');
        });

      return res;
    }
  } catch (error) {
    return {success: false, error: error.message};
  }
};
export const getAttachmentId = (
  reference_type,
  reference_id,
  attachment_name,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM attachment
          WHERE reference_type = ? 
          AND reference_id = ?
          AND file_name = ?`,
        [reference_type, reference_id, attachment_name],
        async (innertx, results) => {
          resolve(results.rows.item(0));
        },
        error => ({}),
      );
    });
  });
};

export const DeleteAttachmentFromDb = (
  attachId,
  reference_type,
  reference_id,
  attachment_name,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM attachment
          WHERE id = ? 
          AND reference_type = ? 
          AND reference_id = ?
          AND file_name = ?`,
        [attachId, reference_type, reference_id, attachment_name],
        async (innertx, results) => {
          if (results && results.rowsAffected > 0) {
            resolve(true);
          } else {
            resolve(false);
          }
        },
        error => ({}),
      );
    });
  });
};

export const checkWorkOrderAttachmentExists = async (
  reference_id,
  filename,
) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        const query = `SELECT COUNT(*) as count FROM attachment WHERE reference_id = ? AND file_name = ?`;

        tx.executeSql(
          query,
          [reference_id, filename],
          (txsel, results) => {
            const count = results.rows.item(0).count;
            resolve(count > 0); // Returns true if attachment exists, false otherwise
          },
          error => reject(error),
        );
      });
    } catch (error) {
      reject(error);
    }
  });
};

export default insertattachmentlistFn;
