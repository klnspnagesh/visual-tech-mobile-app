import {ReadFilesFromLocalStorage} from '../../services/LocalDeviceStorage';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import db from '../../sqlDatabase/SqliteMainDb';
import Strings from '../../utils/Strings';

const selectAttachmentByWoWfId =
  'SELECT count(*) FROM attachment WHERE workorder_workflow_id = ? AND workorder_step_id = ? AND filename = ?';

const insertAttachments =
  'INSERT INTO attachment(filename, file_type, workorder_id, customer_id, company_id, technician_id, equipment_id, path_url, original_path_url, workorder_step_id, workorder_workflow_id, sponsor_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)';

const selectAttachmentByWoId =
  'SELECT * FROM attachment WHERE workorder_id = ? AND workorder_workflow_id = ? AND  workorder_step_id = ?';

const getAttachmentByWoId = 'SELECT * FROM attachment WHERE workorder_id = ?';

const countstar = 'count(*)';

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
          selectAttachmentByWoWfId,
          [
            inpObj?.workorder_workflow,
            inpObj?.workorder_step,
            inpObj?.filename,
          ],
          (txselect, results) => {
            const count = results.rows.item(0)[countstar];
            if (count === 0) {
              txselect.executeSql(
                insertAttachments,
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
          selectAttachmentByWoId,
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
  if (
    attachmentData.workorder_id.length > 0 &&
    attachmentData.filename.length > 0
  ) {
    return;
  }

  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

  const selectQuery = `SELECT COUNT(*) AS count FROM attachment WHERE workorder_id = ? AND filename = ?;`;

  const selectValues = [attachmentData.workorder_id, attachmentData.filename];

  db.transaction(tx => {
    tx.executeSql(
      selectQuery,
      selectValues,
      (tx, results) => {
        const {count} = results.rows.item(0);
        if (count > 0) {
          console.log(
            'An attachment with the same work order number and filename already exists.',
          );
          return;
        }

        const insertQuery = `INSERT INTO attachment (
          path_url,
          original_path_url,
          type,
          filename,
          file_type,
          workorder_id,
          customer_id,
          company_id,
          technician_id,
          equipment_id,
          created_by,
          modified_by,
          created_date,
          modified_date,
          thumbnail,
          workorder_step_id,
          workorder_workflow_id,
          workflow_id,
          workflow_step_id,
          sponsor_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`;

        const values = [
          path_url,
          original_path_url,
          attachmentData?.type,
          attachmentData?.filename,
          attachmentData?.file_type,
          attachmentData?.workorder_id,
          attachmentData?.customer_id,
          attachmentData?.company_id,
          attachmentData?.technician_id,
          attachmentData?.equipment_id,
          attachmentData?.created_by,
          attachmentData?.modified_by,
          attachmentData?.created_date,
          attachmentData?.modified_date,
          attachmentData?.thumbnail,
          attachmentData?.workorder_step_id,
          attachmentData?.workorder_workflow_id,
          attachmentData?.workflow_id || 0,
          attachmentData?.workflow_step_id || 0,
          sponsor_id,
        ];

        tx.executeSql(
          insertQuery,
          values,
          (tx, results) => {},
          error => {},
        );
      },
      error => {},
    );
  });
};

export default insertattachmentlistFn;
