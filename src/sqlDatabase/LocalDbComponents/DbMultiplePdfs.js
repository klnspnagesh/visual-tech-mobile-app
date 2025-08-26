import {
  getMultiplePdfs,
} from '../../services/AuthService';
import db from '../SqliteMainDb';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';

export const localdbMultiplePdfs = async () => {
  try {
    const allPdfs = await getMultiplePdfs();
console.log(allPdfs,'allPdfs');
    allPdfs?.forEach(async item => {
      // Destructure and check values to ensure they exist
      const masterFormId = item?.master_form_id;
      const pdfName = item?.pdfData?.data?.name;
      const wflowId = item?.pdfData?.data?.workflow_id;
      const pdfMappingFields = JSON.stringify(
        item?.pdfData?.data?.pdf_mapping_fields,
      );
      const pdf = item?.pdfData?.data?.pdf;
      const Original_path_url = await processmultiplePdfs(pdfName, pdf);
 
      if (masterFormId) {
        db.transaction(tx => {
          // Check if record already exists
          tx.executeSql(
            `SELECT COUNT(*) AS count FROM master_form WHERE master_form_id = ?`,
            [masterFormId],
            (_tx, result) => {
              const count = result.rows.item(0).count;
 
              if (count > 0) {
                // Record exists, perform an update
                tx.executeSql(
                  `UPDATE master_form
                   SET sponsor_id = ?, name = ?, pdf_mapping_fields = ? ,original_path_url = ? ,workflow_id = ?
                   WHERE master_form_id = ?`,
                  [
                    1,
                    pdfName,
                    pdfMappingFields,
                    Original_path_url,
                    wflowId,
                    masterFormId,
                  ],
                  (_tx, results) => {
                  },
                  (tx, error) => {
                    return false; // Rollback the current transaction only
                  },
                );
              } else {
                // Record does not exist, perform an insert
                tx.executeSql(
                  `INSERT INTO master_form (sponsor_id, master_form_id, name, pdf_mapping_fields, original_path_url, workflow_id)
                   VALUES (?, ?, ?, ?, ?, ?)`,
                  [
                    1,
                    masterFormId,
                    pdfName,
                    pdfMappingFields,
                    Original_path_url,
                    wflowId,
                  ],
                  (_tx, results) => {
                    const insertedId = results.insertId; // Get the inserted row's ID
 
                    // Retrieve the full inserted row by querying the database
                    _tx.executeSql(
                      `SELECT * FROM master_form WHERE master_form_id = ?`,
                      [masterFormId],
                      (_tx, result) => {
                        if (result.rows.length > 0) {
                          const insertedObject = result.rows.item(0); // Get the first row (should be the inserted row)
                          const pdfMappingFields = JSON.parse(
                            insertedObject.pdf_mapping_fields,
                          );
                        } else {
                        }
                      },
                      (tx, error) => {
                      },
                    );
                  },
                  (tx, error) => {
                    return false;
                  },
                );
              }
            },
            (tx, error) => {
              return false;
            },
          );
        });
      } else {
      }
    });
  } catch (error) {
  }
};
 

const processmultiplePdfs = async (filename, content) => {
  try {
    const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
      'original_' + filename,
      content,
    );
    return localfileattachmentsoriginal;
  } catch (error) {
  }
};
