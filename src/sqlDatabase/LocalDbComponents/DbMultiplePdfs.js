import {Alert} from 'react-native';
import {
  downloadAttachmentsAsync,
  getMultiplePdfs,
} from '../../services/AuthService';
import {getCustomersOnlineAsync} from '../../services/CustomerService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import db from '../SqliteMainDb';
import {insertAttachment} from './DbAttachments';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';

export const localdbMultiplePdfs = async () => {
  try {
    const allPdfs = await getMultiplePdfs();
    console.log(allPdfs, 'linetesr');
    allPdfs?.forEach(async item => {
      // Destructure and check values to ensure they exist
      const masterFormId = item?.master_form_id;
      const pdfName = item?.pdfData?.data?.name;
      const pdfMappingFields = JSON.stringify(
        item?.pdfData?.data?.pdf_mapping_fields,
      );
      const pdf = item?.pdfData?.data?.pdf;
      const Original_path_url = await processmultiplePdfs(pdfName, pdf);

      // dataArray = pdfMappingFields.map(obj => {
      //   const {coordinates, ...rest} = obj; // Destructure and exclude 'coordinates'
      //   return rest; // Return the object without 'coordinates'
      // });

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
                   SET sponsor_id = ?, name = ?, pdf_mapping_fields = ? ,original_path_url = ?
                   WHERE master_form_id = ?`,
                  [
                    1,
                    pdfName,
                    pdfMappingFields,
                    Original_path_url,
                    masterFormId,
                  ],
                  (_tx, results) => {
                    // Alert.alert('Update successful');
                  },
                  (tx, error) => {
                    console.error('Error updating master_form:', error);
                    return false; // Rollback the current transaction only
                  },
                );
              } else {
                // Record does not exist, perform an insert
                tx.executeSql(
                  `INSERT INTO master_form (sponsor_id, master_form_id, name, pdf_mapping_fields, original_path_url) 
                   VALUES (?, ?, ?, ?, ?)`,
                  [
                    1,
                    masterFormId,
                    pdfName,
                    pdfMappingFields,
                    Original_path_url,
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
                          console.error('Inserted object not found');
                        }
                      },
                      (tx, error) => {
                        console.error('Error fetching inserted object:', error);
                      },
                    );
                  },
                  (tx, error) => {
                    console.error('Error inserting into master_form:', error);
                    return false;
                  },
                );
              }
            },
            (tx, error) => {
              console.error('Error checking master_form existence:', error);
              return false;
            },
          );
        });
      } else {
        console.warn('Missing data in item:', {
          masterFormId,
          pdfName,
          pdfMappingFields,
        });
      }
    });
  } catch (error) {
    console.error('Error fetching PDFs:', error);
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
    console.error(
      'downloadAttachmentsAsync::res',
      'Error downloading attachment:',
      error,
    );
  }
};
