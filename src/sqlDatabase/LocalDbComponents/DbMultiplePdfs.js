import {
  getMultiplePdfs,
} from '../../services/AuthService';
import db from '../SqliteMainDb';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import Strings from '../../utils/Strings';

export const localdbMultiplePdfs = async (flagValue) => {
  //here flag=0 means all master form pdf will download, flag=1 means scheduled master form pdf will download, and flag=2 means all master form pdf will download apart from scheduled master form pdf's
  try {
    const allPdfs = await getMultiplePdfs(flagValue);
    allPdfs?.forEach(async item => {
      // Destructure and check values to ensure they exist
      const masterFormId = item?.master_form_id;
      const pdfName = item?.pdfData?.data?.name;
      const wflowId = item?.pdfData?.data?.workflow_id;
      const pdfMappingFields = JSON.stringify(
        item?.pdfData?.pdf_mapping_fields,
      );
      const pdf = item?.pdfData?.data?.pdf;
      const Original_path_url = await processmultiplePdfs(pdfName, pdf);

      if (masterFormId) {
        try {
          await upsertMasterForm(
            masterFormId,
            pdfName,
            pdfMappingFields,
            Original_path_url,
            wflowId,
          );
        } catch (err) {
          console.error('Upsert error:', err);
        }
      } else {
      }
    });
  } catch (error) {
  }
};

export const processmultiplePdfs = async (filename, content) => {
  try {
    const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
      'original_' + filename,
      content,
    );
    return localfileattachmentsoriginal;
  } catch (error) {
  }
};

export const upsertMasterForm = async (
  masterFormId,
  pdfName,
  pdfMappingFields,
  Original_path_url,
  wflowId,
  ) => {
  const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // Check if record already exists
      tx.executeSql(
        `SELECT COUNT(*) AS count FROM master_form WHERE master_form_id = ?`,
        [masterFormId],
        (_tx, result) => {
          const count = result.rows.item(0).count;

          if (count > 0) {
            // Record exists -> UPDATE
            tx.executeSql(
              `UPDATE master_form
               SET sponsor_id = ?, name = ?, pdf_mapping_fields = ?, original_path_url = ?, workflow_id = ?
               WHERE master_form_id = ?`,
              [loggedInSponsor, pdfName, pdfMappingFields, Original_path_url, wflowId, masterFormId],
              () => resolve({ type: 'update', masterFormId }),
              (tx, error) => reject(error),
            );
          } else {
            // Record does not exist -> INSERT
            tx.executeSql(
              `INSERT INTO master_form (sponsor_id, master_form_id, name, pdf_mapping_fields, original_path_url, workflow_id)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [loggedInSponsor, masterFormId, pdfName, pdfMappingFields, Original_path_url, wflowId],
              (_tx, results) => {
                // Fetch inserted row
                _tx.executeSql(
                  `SELECT * FROM master_form WHERE master_form_id = ?`,
                  [masterFormId],
                  (_tx, res) => {
                    if (res.rows.length > 0) {
                      const insertedObject = res.rows.item(0);
                      resolve({ type: 'insert', data: insertedObject });
                    } else {
                      resolve({ type: 'insert', data: null });
                    }
                  },
                  (tx, error) => reject(error),
                );
              },
              (tx, error) => reject(error),
            );
          }
        },
        (tx, error) => reject(error),
      );
    });
  });
};
