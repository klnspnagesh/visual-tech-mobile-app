import {
  getMultiplePdfs,
} from '../../services/AuthService';
import db from '../SqliteMainDb';
import {downloadAttachmentToCache, storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import Strings from '../../utils/Strings';
import { useLoginDetailsStore } from '../../store/globalStore';

export const localdbMultiplePdfs = async () => {
  //here flag=0 means all master form pdf will download, flag=1 means scheduled master form pdf will download, and flag=2 means all master form pdf will download apart from scheduled master form pdf's
  try {
    const masterform_response = await getMultiplePdfs();
    console.log(masterform_response,'huduhudghugdhvy')
    const allPdfs = masterform_response?.data?.mappings || [];
    allPdfs?.forEach(async item => {
      // Destructure and check values to ensure they exist
      const masterFormId = item?.master_form_id;
      const fileName = item?.name?.toLowerCase().endsWith('.pdf') ? `${item?.name}` : `${item?.name}.pdf`;
      const pdfName = `original_${fileName}`;
      const sasUrl = item?.master_form_url;
      const wflowId = item?.workflow_id;
      const pdfMappingFields = JSON.stringify(
        item?.pdf_mapping_fields,
      );
      const Original_path_url = await downloadAttachmentToCache(sasUrl, pdfName);
      if (masterFormId) {
        try {
          await upsertMasterForm(
            masterFormId,
            pdfName,
            pdfMappingFields,
            Original_path_url,
            wflowId,
            item?.multi_workflow,
            item?.associated_workflow,
            item,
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

export const processFormAttributePath = async (stepId, filename, content) => {
  try {
    const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
      `original_${stepId}_` + filename,
      content,
    );
    return localfileattachmentsoriginal;
  } catch (error) {
  }
};

export const updateWorkflowStepOriginalPathUrl = (workOrderWorkflowStepId, woId, originalPathUrl) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE work_order_workflow_step SET original_path_url = ? WHERE work_order_workflow_step_id = ? AND work_order_id = ?',
        [originalPathUrl, workOrderWorkflowStepId, woId],
        (_tx, result) =>{
           resolve(result)},
        (_tx, error) => {
          reject(error);
          return true;
        },
      );
    });
  });
};

// multi_workflow / associated_workflow arrive with the server's mobile schema. A device
// whose master_form table doesn't have them yet stores master forms without them.
// Only a "yes" is cached: the tables are recreated with the new schema on login.
let hasMultiWorkflowColumns = false;
const checkMultiWorkflowColumns = () =>
  hasMultiWorkflowColumns
    ? Promise.resolve(true)
    : new Promise(resolve => {
        db.transaction(tx => {
          tx.executeSql(
            'PRAGMA table_info(master_form)',
            [],
            (_tx, {rows}) => {
              const columns = rows.raw().map(column => column?.name?.toLowerCase());
              hasMultiWorkflowColumns =
                columns.includes('multi_workflow') && columns.includes('associated_workflow');
              resolve(hasMultiWorkflowColumns);
            },
            () => {
              resolve(false);
              return false;
            },
          );
        });
      });

// multi_workflow is a bit column on the server ('1' / '0'); associated_workflow is
// [{ workflow_id, name }]. null leaves the stored value as it is (callers that don't get them).
const toMultiWorkflowValues = (multiWorkflow, associatedWorkflow) => [
  multiWorkflow == null ? null : String(multiWorkflow) === '1' || multiWorkflow === true ? '1' : '0',
  associatedWorkflow == null
    ? null
    : typeof associatedWorkflow === 'string'
      ? associatedWorkflow
      : JSON.stringify(associatedWorkflow),
];

export const MASTER_FORM_FLAG_COLUMNS = [
  'work_order_form',
  'estimate_form',
  'equipment_history_form',
  'proposal_form',
];

let hasFormFlagColumns = false;
const checkFormFlagColumns = () =>
  hasFormFlagColumns
    ? Promise.resolve(true)
    : new Promise(resolve => {
        db.transaction(tx => {
          tx.executeSql(
            'PRAGMA table_info(master_form)',
            [],
            (_tx, {rows}) => {
              const columns = rows.raw().map(column => column?.name?.toLowerCase());
              hasFormFlagColumns = MASTER_FORM_FLAG_COLUMNS.every(name => columns.includes(name));
              resolve(hasFormFlagColumns);
            },
            () => {
              resolve(false);
              return false;
            },
          );
        });
      });

const toFormFlagValue = value => {
  if (value == null || value === '') {
    return null;
  }
  return value === true || ['1', 'true'].includes(String(value).toLowerCase()) ? '1' : '0';
};

const toFormFlagValues = source =>
  MASTER_FORM_FLAG_COLUMNS.map(name => toFormFlagValue(source?.[name]));

export const upsertMasterForm = async (
  masterFormId,
  pdfName,
  pdfMappingFields,
  Original_path_url,
  wflowId,
  multiWorkflow,
  associatedWorkflow,
  formFlags,
  ) => {
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const withMultiWorkflow = await checkMultiWorkflowColumns();
  const multiWorkflowValues = toMultiWorkflowValues(multiWorkflow, associatedWorkflow);
  const withFormFlags = await checkFormFlagColumns();
  const formFlagValues = toFormFlagValues(formFlags);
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
               SET sponsor_id = ?, name = ?, pdf_mapping_fields = ?, original_path_url = ?, workflow_id = ?${
                 withMultiWorkflow
                   ? ', multi_workflow = COALESCE(?, multi_workflow), associated_workflow = COALESCE(?, associated_workflow)'
                   : ''
               }${
                 withFormFlags
                   ? MASTER_FORM_FLAG_COLUMNS.map(name => `, ${name} = COALESCE(?, ${name})`).join('')
                   : ''
               }
               WHERE master_form_id = ?`,
              [
                loggedInSponsor, pdfName, pdfMappingFields, Original_path_url, wflowId,
                ...(withMultiWorkflow ? multiWorkflowValues : []),
                ...(withFormFlags ? formFlagValues : []),
                masterFormId,
              ],
              () => resolve({ type: 'update', masterFormId }),
              (tx, error) => reject(error),
            );
          } else {
            // Record does not exist -> INSERT
            const insertColumns = [
              'sponsor_id', 'master_form_id', 'name', 'pdf_mapping_fields', 'original_path_url', 'workflow_id',
              ...(withMultiWorkflow ? ['multi_workflow', 'associated_workflow'] : []),
              ...(withFormFlags ? MASTER_FORM_FLAG_COLUMNS : []),
            ];
            tx.executeSql(
              `INSERT INTO master_form (${insertColumns.join(', ')})
               VALUES (${insertColumns.map(() => '?').join(', ')})`,
              [
                loggedInSponsor, masterFormId, pdfName, pdfMappingFields, Original_path_url, wflowId,
                ...(withMultiWorkflow ? multiWorkflowValues : []),
                ...(withFormFlags ? formFlagValues : []),
              ],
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
