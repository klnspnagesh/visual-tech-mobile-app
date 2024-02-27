import {ReadFilesFromLocalStorage} from '../../services/LocalDeviceStorage';
import db from '../../sqlDatabase/SqliteMainDb';

const insertattachmentlistFn = async (
  item,
  inpObj,
  pathUrl,
  original_path_url,
  conpanyId,
) => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT count(*) FROM attachment WHERE workorder_workflow_id = ? AND workorder_step_id = ? AND filename = ?',
          [
            inpObj?.workorder_workflow,
            inpObj?.workorder_step,
            inpObj?.filename,
          ],
          (txselect, results) => {
            const count = results.rows.item(0)['count(*)'];
            if (count === 0) {
              txselect.executeSql(
                'INSERT INTO attachment(filename, file_type, workorder_id, customer_id, company_id, technician_id, equipment_id, path_url, original_path_url, workorder_step_id, workorder_workflow_id, sponsor_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
                [
                  inpObj.filename,
                  inpObj.file_type,
                  inpObj.workorder,
                  inpObj.customer,
                  conpanyId,
                  inpObj.technician,
                  inpObj.equipment,
                  pathUrl,
                  original_path_url,
                  item?.workorder_step_id
                    ? item?.workorder_step_id
                    : inpObj?.workorder_step,
                  item?.work_order_workflow_id
                    ? item?.work_order_workflow_id
                    : inpObj?.workorder_workflow,
                  1,
                ],
                (txinsert, insertresults) => {
                  if (insertresults.rowsAffected > 0) {
                    resolve({success: true});
                  } else {
                    reject({success: false});
                  }
                },
                error => {
                  reject(error);
                },
              );
            } else {
              resolve({success: true});
            }
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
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
          'SELECT * FROM attachment WHERE workorder_id = ? AND workorder_workflow_id = ? AND  workorder_step_id = ?',
          [work_order_id, work_order_workflow_id, work_order_step_id],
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


export const getWorkOrderAttachments = async (
  work_order_id,
) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        tx.executeSql(
          'SELECT * FROM attachment WHERE workorder_id = ?',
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
export default insertattachmentlistFn;
