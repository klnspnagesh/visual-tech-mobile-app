import {ReadFilesFromLocalStorage} from '../../services/LocalDeviceStorage';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import db from '../../sqlDatabase/SqliteMainDb';
import Strings from '../../utils/Strings';
import {notesTagsTypes, referenceType} from '../../utils/constants';

const selectAttachmentByWoWfId =
  'SELECT count(*) FROM attachment WHERE reference_type = ? AND reference_id = ? AND filename = ?';

const insertAttachments =
  'INSERT INTO attachment(filename, file_type, work_order_id, path_url, original_path_url, reference_id, reference_type) VALUES (?,?,?,?,?,?,?)';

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
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          selectAttachmentByWoWfId,
          [referenceType.WORK_FLOW, inpObj?.workorder_step, inpObj?.filename],
          (txselect, results) => {
            const count = results.rows.item(0)[countstar];
            if (count === 0) {
              txselect.executeSql(
                insertAttachments,
                [
                  inpObj.filename,
                  inpObj.file_type,
                  inpObj.workorder,
                  pathUrl,
                  original_path_url,
                  item?.workorder_step_id
                    ? item?.workorder_step_id
                    : inpObj?.workorder_step,
                  referenceType.WORK_FLOW,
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
  console.log(
    'getAttachmentDetailsgetAttachmentDetails',
    work_order_id,

    work_order_step_id,
  );
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        tx.executeSql(
          selectAttachmentByWoId,
          [work_order_id, notesTagsTypes.work_flow_step, work_order_step_id],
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
  console.log(
    'insertAttachmentinsertAttachment',
    attachmentData,
    path_url,
    original_path_url,
  );
  if (
    attachmentData.work_order_id.length > 0 &&
    attachmentData.filename.length > 0
  ) {
    return;
  }

  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

  const selectQuery = `SELECT COUNT(*) AS count FROM attachment WHERE work_order_id = ? AND filename = ?;`;

  const selectValues = [attachmentData.workorder_id, attachmentData.filename];

  db.transaction(tx => {
    tx.executeSql(
      selectQuery,
      selectValues,
      (tx, results) => {
        const {count} = results.rows.item(0);
        console.log('Morecountcheck', count);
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
          work_order_id,
          created_by,
          modified_by,
          created_date,
          modified_date,
          reference_id,
          reference_type
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`;

        const values = [
          path_url,
          original_path_url,
          attachmentData?.type,
          attachmentData?.filename,
          attachmentData?.file_type,
          attachmentData?.work_order_id,
          attachmentData?.created_by,
          attachmentData?.modified_by,
          attachmentData?.created_date,
          attachmentData?.modified_date,
          attachmentData?.reference_id,
          attachmentData?.reference_type,
        ];

        tx.executeSql(
          insertQuery,
          values,
          (tx, results) => {
            console.log('resultsresultsresultsresultsresults', results);
          },
          error => {
            console.log('resultsresultsresultsresultsresults error', error);
          },
        );
      },
      error => {},
    );
  });
};

export default insertattachmentlistFn;
