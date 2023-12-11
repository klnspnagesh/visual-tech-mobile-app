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
          'SELECT * FROM attachment where  workorder_workflow_id = ? AND workorder_step_id = ?',
          [item.work_order_workflow_id, item.workorder_step_id],
          (tx, results) => {
            // if (results.rows.length === 0) {
            tx.executeSql(
              'INSERT INTO attachment(filename, file_type, workorder_id, customer_id, company_id, technician_id,equipment_id,path_url,original_path_url,workorder_step_id,workorder_workflow_id,sponsor_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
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
                item.workorder_step_id,
                item.work_order_workflow_id,
                1,
              ],
              (tx, results) => {
                tx.executeSql(
                  'SELECT * FROM attachment WHERE workorder_id = ? AND workorder_workflow_id = ? AND  workorder_step_id = ?',
                  [
                    inpObj.workorder,
                    item.work_order_workflow_id,
                    item.workorder_step_id,
                  ],
                  function (_tx, res) {
                    for (let i = 0; i < res.rows.length; i++) {
                      // attachmentArray.push(res.rows.item(i));
                    }
                    resolve(res.rows.item(0)); // Resolve this inner promise after inserting and selecting the attachment
                  },
                );
              },
              error => {
                reject(error);
              },
            );
            // }
          },
        );
      });
    });
  } catch (error) {
  }
  // Resolve the outer promise with the combined attachmentArray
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
          async (tx, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
      
                const content_type_compressed = await ReadFilesFromLocalStorage(
                  results.rows.item(i).path_url,
                );
                const content_type_original = await ReadFilesFromLocalStorage(
                  results.rows.item(i).original_path_url,
                );
     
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

            // NotesArray.push(results);

            // // Instead of resolving individual rows here, resolve with the 'it' object
            resolve(attachmentArray);
          },
          error => {
            reject(error); // Reject the promise in case of an error
          },
        );
      });
    } catch (error) {
      reject(error); // Reject the promise in case of an error
    }
  });
};
export default insertattachmentlistFn;
