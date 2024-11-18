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

// export const localdbMultiplePdfs = async () => {
//   try {
//     const allPdfs = await getMultiplePdfs();
//     console.log(allPdfs, 'linettttt');
//     // const allCustomers = await getCustomersOnlineAsync();
//     // const totalCustomers = allCustomers?.data[0].objects;

//     allPdfs?.forEach(item => {
//       db.transaction(tx => {
//         tx.executeSql(
//           `INSERT INTO master_form (sponsor_id INTEGER,master_form_id INTEGER,name character varying(30),pdf_mapping_fields json)
//            VALUES (?, ?, ?, ?)
//            ON CONFLICT(customer_id) DO UPDATE SET
//              sponsor_id = excluded.sponsor_id,
//              name = excluded.name,
//              pdf_mapping_fields = excluded.pdf_mapping_fields,
//            `,
//           [1, item.name, item.country, item.pdf_mapping_fields],
//           (_tx, results) => {
//             console.log(results, 'lisdfh');
//           },
//           (tx, error) => {
//             // Handle error
//             console.error('Error inserting or updating customer:', error);
//             return false; // Rollback the current transaction only
//           },
//         );
//       });
//     });
//   } catch (error) {
//     // Handle errors from getCustomersOnlineAsync
//     console.error('Error fetching customers:', error);
//   }
// };
// export const localdbMultiplePdfs = async () => {
//   try {
//     const allPdfs = await getMultiplePdfs();
//     console.log(allPdfs, 'linettttt');

//     allPdfs?.forEach(item => {
//       console.log(item, 'lineItem');
//       db.transaction(tx => {
//         tx.executeSql(
//           `INSERT INTO master_form (sponsor_id, master_form_id, name, pdf_mapping_fields)
//              VALUES (?, ?, ?, ?)
//              ON CONFLICT(master_form_id) DO UPDATE SET
//                sponsor_id = excluded.sponsor_id,
//                name = excluded.name,
//                pdf_mapping_fields = excluded.pdf_mapping_fields;`,
//           [
//             1,
//             item.pdfData.master_form_id,
//             item.pdfData.data.name,
//             item.pdfData.data.pdf_mapping_fields,
//           ], // Ensure you're passing the correct values
//           (_tx, results) => {
//             console.log(results, 'Insert or update successful');
//             Alert.alert('insert success');
//           },
//           (tx, error) => {
//             // Handle error
//             console.error('Error inserting or updating master_form:', error);
//             return false; // Rollback the current transaction only
//           },
//         );
//       });
//     });
//   } catch (error) {
//     // Handle errors from getMultiplePdfs
//     console.error('Error fetching PDFs:', error);
//   }
// };

export const localdbMultiplePdfs = async () => {
  try {
    const allPdfs = await getMultiplePdfs();
    console.log(allPdfs, 'linettttt');

    allPdfs?.forEach(async item => {
      console.log(item, 'lineItem');

      // Destructure and check values to ensure they exist
      const masterFormId = item?.master_form_id;
      const pdfName = item?.pdfData?.data?.name;
      const pdfMappingFields = JSON.stringify(
        item?.pdfData?.data?.pdf_mapping_fields,
      );
      const pdf = item?.pdfData?.data?.pdf;
      const Original_path_url = await processmultiplePdfs(pdfName, pdf);
      console.log(Original_path_url, 'line1097');
      // dataArray = pdfMappingFields.map(obj => {
      //   const {coordinates, ...rest} = obj; // Destructure and exclude 'coordinates'
      //   return rest; // Return the object without 'coordinates'
      // });
      // console.log(dataArray, 'hgfgf');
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
                    console.log(results, 'Update successful');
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
                    console.log('Insert successful with ID:', insertedId);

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
                          console.log(
                            'Parsed pdf_mapping_fields:',
                            pdfMappingFields,
                          );
                          console.log('line154s', insertedObject);
                          // Alert.alert(
                          //   'Insert successful',
                          //   `Inserted Object: ${JSON.stringify(
                          //     insertedObject,
                          //   )}`,
                          // );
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
                    return false; // Rollback the current transaction only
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
  // Example usage: Add tasks to the global queue
  console.log(filename, content, 'filenamesdkhcontent');
  try {
    const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
      'original_' + filename,
      content,
    );
    console.log(localfileattachmentsoriginal, 'localdevice');
    return localfileattachmentsoriginal;
    // Write the file to external storage, if not already exists
  } catch (error) {
    console.error(
      'downloadAttachmentsAsync::res',
      'Error downloading attachment:',
      error,
    );
  }
};
