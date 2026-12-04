import db from '../../sqlDatabase/SqliteMainDb';
import NetInfo from '@react-native-community/netinfo';
import {
  ContentTypes,
  DELETE_REQUEST_TIMEOUT_MS,
  notesTagsTypes,
  tableName,
  transactionType,
} from '../../utils/constants';
import {insertAttachmentIfNeeded} from './WorkflowsRepository';
import {addTransactionInUUID} from '../../services/uuidOperations';
import {insertTransactionFromObject, priorityValc} from './CommonTransaction';
import Environment from '../../config/Environment';
import {Alert} from 'react-native';
import { MathTruncHandler, MathTruncStringHandler } from '../../components/MathTruncHandler';
import { normalizeId } from '../../components/molecules/AttachmentUtils';
import { getAttachCountBasedOnReferenceId, getSteptypeBasedOnReferenceId } from './DbWorkFlows';
import { generateUuidGlobal } from '../../services/Uuid';
import { isVideo } from '../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import {getAttachmentSasUrlByPathUrl } from '../../services/AttachmentServices';
import { ninePackApi } from '../../services/ApiClient';
import { WORK_ORDER_PARENT, workflowReferenceTypes } from '../../screens/workflow/WorkflowParent';

// login sync already stores the API's signed SAS url (near-permanent expiry) in
// original_path_url — reuse it instead of re-fetching a SAS url over the network
const hasSasToken = url => !!url && (url.includes('?sv=') || url.includes('&sv='));

const selectAttachmentByWoWfId =
  'SELECT count(*) FROM attachment WHERE reference_type = ? AND reference_id = ? AND filename = ?';

const insertAttachments =
  'INSERT INTO attachment(file_name, file_type, work_order_id, path_url, original_path_url, reference_id, reference_type) VALUES (?,?,?,?,?,?,?)';

//   const selectAttachmentByWoId =
//   `
//   SELECT 
//     a.id,
//     a.path_url,
//     a.original_path_url,
//     a.file_name,
//     a.file_type,
//     al.reference_type,
//     al.reference_id,
//     a.created_date,
//     al.is_primary
//   FROM attachment a
//   LEFT JOIN attachment_link al
//     ON CAST(a.id AS TEXT) = CAST(al.attachment_id AS TEXT)
//   WHERE al.reference_id = ? AND al.reference_type = ?
// `;

const selectAttachmentByfileName =
  'SELECT * FROM attachment WHERE work_order_id = ? AND reference_type = ? AND  reference_id = ? AND  file_name= ?';
// const selectAttachmentByfileNameforCustomer =
//   `
//   SELECT 
//     a.id,
//     a.path_url,
//     a.original_path_url,
//     a.file_name,
//     a.file_type,
//     al.reference_type,
//     al.reference_id,
//     a.created_date,
//     al.is_primary
//   FROM attachment a
//   LEFT JOIN attachment_link al
//     ON CAST(a.id AS TEXT) = CAST(al.attachment_id AS TEXT)
//   WHERE al.reference_id = ? AND al.reference_type = ?
// `;

// reference_type/reference_id are bound as two EXTRA leading placeholders (every call
// site already passes the same (id, type) pair twice, for the link-match and
// attachment-fallback OR branches — so echo that same pair back a third time here)
// rather than derived from the joined/grouped attachment_link rows. An attachment with
// multiple links (e.g. work-order + customer) has DIFFERENT reference_type/reference_id
// on each row; MAX()-ing each column independently picked its highest value from
// whichever row happened to have it, silently pairing one link's type with a DIFFERENT
// link's id — a combination that matches no real row and broke downstream isPrimary
// checks (confirmed via device logs pairing a work-order reference_type with a
// customer's reference_id). The caller already knows which single pair is correct.
/**
 * Every form an attachment id can take in the `attachment.id` / `attachment_link.attachment_id`
 * columns, for use in a `WHERE ... IN (...)` match.
 *
 * Those columns are VARCHAR (TEXT affinity), and on iOS the API's integer ids reach the
 * SQLite bridge as doubles, so a row inserted by insertAttachment stores the id as the
 * TEXT '46628.0' — while a truncated id (MathTruncHandler) binds as the integer 46628.
 * SQLite applies the column's TEXT affinity to the bound value, so '46628' is compared
 * against '46628.0' and matches NOTHING: the statement silently affects 0 rows. That is
 * why downloaded attachments never got their local path recorded (see
 * updateAttachmentLocalPath) and stayed unavailable offline.
 *
 * A numeric CAST comparison is NOT a safe fix here: optimistic, not-yet-uploaded rows use
 * UUID ids, and CAST('a1b2-c3d4' AS REAL) is 0.0 for every non-numeric id, so unrelated
 * rows would collide. Matching the exact candidate strings keeps the comparison exact.
 */
export const attachmentIdMatchVariants = id => {
  if (id === null || id === undefined || id === '') return [];

  const raw = String(id);
  const variants = new Set([raw]);

  // Only expand a plain digit string. Number() would also accept things like
  // '123e4', and a UUID that happens to parse would then be widened into numeric
  // forms belonging to a different attachment.
  if (/^\d+(\.\d+)?$/.test(raw)) {
    const truncated = Math.trunc(Number(raw));
    variants.add(String(truncated));   // '46628'  — bound as an integer elsewhere
    variants.add(`${truncated}.0`);    // '46628.0' — what the iOS bridge actually stored
  }

  return Array.from(variants);
};

/** `IN (?, ?, ...)` placeholder list for attachmentIdMatchVariants. */
export const attachmentIdPlaceholders = variants =>
  variants.map(() => '?').join(', ');

export const getAttachmentByWoId = `
  -- Two disjoint branches instead of one LEFT JOIN with an OR'd WHERE. The old
  -- shape joined on (CAST(...) OR CAST(...) OR ...), which no index can serve, so
  -- SQLite nested-loop scanned attachment x attachment_link on every call. This
  -- runs twice per workflow step, so a 233-step work order paid it 466 times.
  -- Branch 1: attachments reached through a matching link row.
  -- Branch 2: attachments whose OWN reference matches and that have no link rows
  -- at all -- the original's "al.attachment_link_id IS NULL" fallback for the race
  -- where the link hasn't synced yet. An attachment cannot satisfy both, so
  -- UNION ALL cannot duplicate. Placeholder order is unchanged (6 params:
  -- refType, refId, refId, refType, refId, refType).
  -- Needs the indexes created in SqliteMainDb.js to stay fast.
  SELECT
    a.id,
    a.path_url,
    a.original_path_url,
    a.thumbnail_url,
    a.file_name,
    a.file_type,
    ? AS reference_type,
    ? AS reference_id,
    a.reference_type AS home_reference_type,
    a.reference_id AS home_reference_id,
    a.created_date,
    a.work_order_id,
    MAX(al.is_primary) AS is_primary
  -- Until an offline-created attachment syncs, both its id and its link rows'
  -- attachment_id hold the same UUID text, which the integer CAST can never match
  -- (CAST('7933...8017' AS INTEGER) keeps only the leading digits). The second term
  -- matches those by text; it is served by idx_attachment_id.
  FROM attachment_link al
  JOIN attachment a
    ON CAST(a.id AS INTEGER) = al.attachment_id
    OR a.id = CAST(al.attachment_id AS TEXT)
  WHERE al.reference_id = ? AND al.reference_type = ?
  GROUP BY a.id

  UNION ALL

  -- The echoed reference_type/reference_id are the WHERE-matched values, so
  -- selecting the columns is identical to echoing the bound params again.
  SELECT
    a.id,
    a.path_url,
    a.original_path_url,
    a.thumbnail_url,
    a.file_name,
    a.file_type,
    a.reference_type AS reference_type,
    a.reference_id AS reference_id,
    a.reference_type AS home_reference_type,
    a.reference_id AS home_reference_id,
    a.created_date,
    a.work_order_id,
    NULL AS is_primary
  FROM attachment a
  WHERE a.reference_id = ? AND a.reference_type = ?
    -- Must recognise UUID-keyed links too, or an offline attachment that branch 1
    -- already returned would come back from here as well.
    AND NOT EXISTS (
      SELECT 1 FROM attachment_link al2
      WHERE al2.attachment_id = CAST(a.id AS INTEGER)
         OR al2.attachment_id = a.id
    )

  ORDER BY created_date ASC, id ASC
`;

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
  isConnected,
) => {
  let step_type = '';
  if (attachment?.reference_type === notesTagsTypes.work_order_workflow_step) {
    step_type = await getSteptypeBasedOnReferenceId(attachment?.reference_id, WORK_ORDER_PARENT);
    if (
      step_type === ContentTypes.SIGNATURE && attachment?.file_type?.includes('Signature') ||
      step_type === ContentTypes.COMPLETEFORM
    ) {
      const items = await getAttachCountBasedOnReferenceId(attachment?.reference_id);
      const signatureAttachment =
       step_type === ContentTypes.SIGNATURE
        ? items?.find(i => i?.file_type?.includes('Signature'))
        : items?.find(i => i?.file_type?.includes('application/pdf') || i?.file_name?.toLowerCase()?.endsWith('.pdf'))
      if (signatureAttachment) {
        const resp = await updateSignatureAttachment(attachment,signatureAttachment);
        return resp;
      }
    }
  }
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `SELECT * FROM attachment WHERE reference_id = ? AND file_name = ?`,
          [MathTruncHandler(attachment?.reference_id), attachment?.filename],
          (_, resultSet) => {
            if (resultSet.rows.length > 0 && step_type !== 'Signature') {
              resolve(false);
              return;
            }
            if(resultSet.rows.length > 0 && step_type !== 'Signature'){
            const updateQuery = `
            UPDATE attachment
            SET work_order_id = ?, 
                path_url = ?, 
                original_path_url = ?, 
                type = ?, 
                file_name = ?, 
                file_type = ?, 
                reference_type = ?, 
                uuid_id = ?
            WHERE reference_id = ? AND file_name = ?
          `;

              const updateParams = [
                attachment?.work_order_id,
                attachment?.file_path,
                attachment?.original_file_path,
                attachment?.file_type,
                attachment?.filename,
                attachment?.file_type,
                attachment?.reference_type,
                attachment?.uuid_uuid,
                MathTruncHandler(attachment?.reference_id),
                attachment?.filename,
              ];

            tx.executeSql(
              updateQuery,
              updateParams,
              (_, updateResult) => {
                if (updateResult.rowsAffected > 0) {
                  // handleAttachmentTable();
                  typeof handleAttachmentTable === 'function' && handleAttachmentTable();
                  resolve('updated');
                }
              },
              (_, updateError) => {
                console.error('Update error:', updateError);
                reject(updateError);
              },
            );
            } else {
              const insertQuery = `
                  INSERT INTO attachment 
                  (id, work_order_id, path_url, original_path_url, type, file_name, file_type, reference_type, reference_id, uuid_id,created_date)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)
                `;

              const insertParams = [
                attachment?.uuid_uuid,
                attachment?.work_order_id,
                attachment?.file_path,
                attachment?.original_file_path,
                attachment?.file_type,
                attachment?.filename,
                attachment?.file_type,
                attachment?.reference_type,
                MathTruncHandler(attachment?.reference_id),
                attachment?.uuid_uuid,
                attachment?.created_date
              ];

              tx.executeSql(
                insertQuery,
                insertParams,
                (_, insertResult) => {
                  if (insertResult.rowsAffected > 0) {
                    resolve('inserted');
                  } else {
                    console.warn(
                      'Insert operation completed, but no rows were affected.',
                    );
                  }
                },
                (_, insertError) => {
                  console.error('Insert error:', insertError);
                  reject(insertError);
                },
              );
            }
          },
          (_, selectError) => {
            console.error('Select error:', selectError);
            reject(selectError);
          },
        );
      },
      transactionError => {
        console.error('Transaction error:', transactionError);
        reject(transactionError);
      },
    );
  });
};

export const updateAttachmentLink = async (
  serverAttachmentId,
  uuid_id
) => {
  try{
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            `
              UPDATE attachment_link
              SET attachment_id = ?, sponsor_id = ?, created_by = ?, created_date = ?, attachment_link_id = ?, is_primary = ?
              WHERE attachment_id = ? AND reference_id = ? AND reference_type = ?
            `,
            [
              serverAttachmentId?.attachment_id, // new server id
              serverAttachmentId?.sponsor_id,
              serverAttachmentId?.created_by,
              serverAttachmentId?.created_date,
              serverAttachmentId?.attachment_link_id,
              Number(serverAttachmentId?.is_primary ?? serverAttachmentId?.primary) || 0,
              uuid_id,            // old uuid
              serverAttachmentId?.reference_id,
              serverAttachmentId?.reference_type,
            ],
            (_, resultSetUpdate) => {
              if (resultSetUpdate.rowsAffected > 0) {
                resolve('updated');
              } else {
                resolve('no record updated');
              }
            },
            (_, errorUpdate) => {
              console.error('attachment_link update error', errorUpdate);
              reject(errorUpdate);
            },
          );
        },
        error => reject(error),
      );
    });
  }catch(err){
  console.error('Error in updateAttachmentLink:', err);
  }
};

export const updateAttachment = async (
  attachment,
  uuid_id,
  handleAttachmentTable,
) => {
  try {
    return await new Promise((resolve, reject) => {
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
                // Errors here happen after resolve, so log them instead of rejecting.
                try {
                  await handleAttachmentTable?.();
                } catch (handlerError) {
                  console.error('[updateAttachment] handleAttachmentTable error:', handlerError);
                }
              } else {
                console.warn('[updateAttachment] no record updated for id:', uuid_id, 'attachment_id:', attachment?.attachment_id);
                resolve('no record updated');
              }
            },
            (_, errorUpdate) => {
              console.error('[updateAttachment] SQL error:', errorUpdate, 'id:', uuid_id);
              reject(errorUpdate);
              return false;
            },
          );
        },
        error => {
          console.error('[updateAttachment] transaction error:', error, 'id:', uuid_id);
          reject(error);
        },
        () => {},
      );
    });
  } catch (error) {
    console.error('[updateAttachment] failed:', error, { uuid_id, attachment });
    throw error;
  }
};

export const remapAttachmentWorkOrderIds = (uuid_id, server_id) =>
  new Promise((resolve, reject) => {
    if (uuid_id == null || server_id == null || String(uuid_id) === String(server_id)) {
      resolve();
      return;
    }
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE attachment SET reference_id = ? WHERE reference_id = ?',
          [server_id, uuid_id],
        );
        tx.executeSql(
          'UPDATE attachment SET work_order_id = ? WHERE work_order_id = ?',
          [server_id, uuid_id],
        );
      },
      error => reject(error),
      () => resolve(),
    );
  });

export const updateReferenceIdWithServerIdInAttachmentLink = async (
  uuid_id,
  server_id
) => {
  try{
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            `
              UPDATE attachment_link
              SET reference_id = ?
              WHERE reference_id = ?
            `,
            [
              server_id,
              uuid_id
            ],
            (_, resultSetUpdate) => {
              if (resultSetUpdate.rowsAffected > 0) {
                resolve('updated');
              } else {
                resolve('no record updated');
              }
            },
            (_, errorUpdate) => {
              console.error('attachment_link update error', errorUpdate);
              reject(errorUpdate);
            },
          );
        },
        error => reject(error),
      );
    });
  }catch(err){

  }
};

export const remapContactAttachmentReference = (clientUuid, serverId) =>
  new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE attachment SET reference_id = ? WHERE reference_type = ? AND reference_id = ?',
          [serverId, notesTagsTypes.contact, clientUuid],
        );
        tx.executeSql(
          'UPDATE attachment_link SET reference_id = ? WHERE reference_type = ? AND reference_id = ?',
          [serverId, notesTagsTypes.contact, clientUuid],
        );
      },
      error => reject(error),
      () => resolve(true),
    );
  });

export const getUnsyncedTransactionDataByClientId = clientId =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT transaction_data FROM Transactions WHERE client_id = ? AND server_sync = 0 LIMIT 1',
        [clientId],
        (_, { rows }) => {
          const raw = rows.length > 0 ? rows.item(0)?.transaction_data : null;
          try {
            resolve(raw ? JSON.parse(raw) : null);
          } catch (e) {
            resolve(null);
          }
        },
        (_, error) => {
          reject(error);
          return false;
        },
      );
    });
  });

export const getAttachmentDetails = async (
  work_order_id,
  work_order_workflow_id,
  work_order_step_id,
) => {
  // 102 for work order steps, 113 for estimate steps (the active Workflows screen)
  const stepType = workflowReferenceTypes().step;
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        tx.executeSql(
          getAttachmentByWoId,
          // getAttachmentByWoId now has 6 placeholders: the reference_type/reference_id
          // echoed straight into the SELECT, then the same pair bound twice more for the
          // al.reference_id/type OR a.reference_id/type WHERE fallback.
          [
            stepType, MathTruncStringHandler(work_order_step_id),
            MathTruncStringHandler(work_order_step_id), stepType,
            MathTruncStringHandler(work_order_step_id), stepType,
          ],
          async (txsel, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                const attachment = results.rows.item(i);

                const { file_type, path_url, id } = attachment;

                const isVideoFile = isVideo(file_type);
                const isLocalPath = path_url && !path_url.startsWith('http');

                let sasUrl = null;

                if (isVideoFile && !isLocalPath) {
                  sasUrl = hasSasToken(attachment.original_path_url)
                    ? attachment.original_path_url
                    : await getAttachmentSasUrlByPathUrl(path_url, id);
                  if (!sasUrl) {
                    sasUrl = attachment.original_path_url || null;
                  }
                  if (!sasUrl) continue;
                }

                if (path_url !== null) {
                  attachmentArray.push({
                    file_path: path_url,
                    original_file_path: isVideoFile ? (sasUrl || path_url) : attachment.original_path_url,
                    thumbnail_url: attachment.thumbnail_url,
                    attachment_name: attachment.file_name,
                    file_type: file_type,
                    reference_type: attachment.reference_type,
                    reference_id: attachment.reference_id,
                    thumbnail: attachment.thumbnail_url || attachment.original_path_url || path_url,
                    attachment_id: attachment.id,
                    work_order_id: attachment.work_order_id,
                    created_date: attachment.created_date,
                    ...(isLocalPath && { local_file_path: `${path_url}?v=${Date.now()}` }),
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
export const getStepInstructionAttachments = async (workflow_step_id) => {
  if (!workflow_step_id) return [];
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];
        tx.executeSql(
          getAttachmentByWoId,
          // getAttachmentByWoId now has 6 placeholders — see its definition.
          [
            notesTagsTypes.work_flow_step, MathTruncStringHandler(workflow_step_id),
            MathTruncStringHandler(workflow_step_id), notesTagsTypes.work_flow_step,
            MathTruncStringHandler(workflow_step_id), notesTagsTypes.work_flow_step,
          ],
          async (txsel, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                const attachment = results.rows.item(i);
                const { file_type, path_url, id } = attachment;
                const isVideoFile = isVideo(file_type);
                const isLocalPath = path_url && !path_url.startsWith('http');
                let sasUrl = null;
                if (isVideoFile && !isLocalPath) {
                  sasUrl = hasSasToken(attachment.original_path_url)
                    ? attachment.original_path_url
                    : await getAttachmentSasUrlByPathUrl(path_url, id);
                  if (!sasUrl) sasUrl = attachment.original_path_url || null;
                  if (!sasUrl) continue;
                }
                if (path_url !== null) {
                  attachmentArray.push({
                    file_path: path_url,
                    original_file_path: isVideoFile ? (sasUrl || path_url) : attachment.original_path_url,
                    thumbnail_url: attachment.thumbnail_url,
                    attachment_name: attachment.file_name,
                    file_type: file_type,
                    reference_type: attachment.reference_type,
                    reference_id: attachment.reference_id,
                    thumbnail: attachment.thumbnail_url || attachment.original_path_url || path_url,
                    attachment_id: attachment.id,
                    work_order_id: attachment.work_order_id,
                    created_date: attachment.created_date,
                    ...(isLocalPath && { local_file_path: `${path_url}?v=${Date.now()}` }),
                  });
                }
              }
            }
            resolve(attachmentArray);
          },
          error => { reject(error); },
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
  reference_id,
  file_name,
  refType,
) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        tx.executeSql(
          selectAttachmentByfileName,
          [
            Number(work_order_id),
            refType,
            Number(reference_id),
            file_name,
          ],
          async (txsel, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                const attachment = results.rows.item(i);
                const { file_type, path_url, id } = attachment;
                const isVideoFile = isVideo(file_type);
                const isLocalPath = path_url && !path_url.startsWith('http');

                let sasUrl = null;
                if (isVideoFile && !isLocalPath) {
                  sasUrl = hasSasToken(attachment.original_path_url)
                    ? attachment.original_path_url
                    : await getAttachmentSasUrlByPathUrl(path_url, id);
                  if (!sasUrl) {
                    sasUrl = attachment.original_path_url || null;
                  }
                  if (!sasUrl) continue;
                }

                if (path_url !== null) {
                  attachmentArray.push({
                    file_path: path_url,
                    original_file_path: isVideoFile ? (sasUrl || path_url) : attachment.original_path_url,
                    thumbnail_url: attachment.thumbnail_url,
                    attachment_name: attachment.file_name,
                    file_type: file_type,
                    reference_type: attachment.reference_type,
                    reference_id: attachment.reference_id,
                    thumbnail: attachment.thumbnail_url || attachment.original_path_url || path_url,
                    attachment_id: id,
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
          // getAttachmentByWoId now has 6 placeholders — see its definition.
          getAttachmentByWoId,
          [reference_type, reference_id, reference_id, reference_type, reference_id, reference_type],
          async (txsel, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                const attachment = results.rows.item(i);
                if (attachment.path_url !== null) {
                  attachmentArray.push({
                    attachment_name: attachment.file_name,
                    attachment_type: attachment.file_type,
                    company_id: attachment.sponsor_id,
                    customer_id: attachment.reference_id,
                    equipment_id: attachment.equipment_id,
                    file_type: attachment.file_type,
                    id: attachment.id,
                    technician_id: attachment.technician_id,
                    file_path: attachment.path_url,
                    original_file_path: attachment.original_path_url,
                    thumbnail_url: attachment.thumbnail_url,
                    workorder_id: attachment.work_order_id,
                    workorder_step_id: attachment.workorder_step_id,
                    workorder_workflow_id: attachment.workorder_workflow_id,
                    created_date: attachment.created_date,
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

/**
 * Get attachments by reference ID and type from local DB (new approach)
 * Used to replace individual API calls per reference type
 */
export const getAttachmentsByReferenceIdAndType = async (referenceId, referenceType) => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        tx.executeSql(
          // getAttachmentByWoId now has 6 placeholders — see its definition.
          getAttachmentByWoId,
          [
            referenceType, MathTruncStringHandler(referenceId),
            MathTruncStringHandler(referenceId), referenceType,
            MathTruncStringHandler(referenceId), referenceType,
          ],
          async (txsel, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                const attachment = results.rows.item(i);
                const { file_type, path_url, original_path_url, id } = attachment;
                const isVideoFile = isVideo(file_type);
                const isLocalPath = path_url && !path_url.startsWith('http');

                let sasUrl = original_path_url;
                if (isVideoFile && isConnected && !hasSasToken(original_path_url)) {
                  sasUrl = await getAttachmentSasUrlByPathUrl(path_url, id).catch(() => original_path_url);
                }

                if (path_url !== null) {
                  attachmentArray.push({
                    file_path: isLocalPath ? path_url : original_path_url,
                    original_file_path: sasUrl || original_path_url,
                    original_path_url: original_path_url,
                    thumbnail_url: attachment.thumbnail_url,
                    attachment_name: attachment.file_name,
                    file_name: attachment.file_name,
                    file_type: file_type,
                    attachment_id: id,
                    reference_type: attachment.reference_type,
                    reference_id: attachment.reference_id,
                    // The attachment's true home (independent of which link this screen
                    // matched it through) — for display only, e.g. WoListImageScreen's
                    // footer. Never use these for the delete-location gate; that must stay
                    // on reference_type/reference_id above.
                    home_reference_type: attachment.home_reference_type,
                    home_reference_id: attachment.home_reference_id,
                    created_date: attachment.created_date,
                    thumbnail: attachment.thumbnail_url || original_path_url || path_url,
                    work_order_id: attachment.work_order_id,
                    ...(isLocalPath && { local_file_path: `${path_url}?v=${Date.now()}` }),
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

export const getWorkOrderAttachments = async (work_order_id,reference_type) => {
  // 100 (work order) unless the caller asks for another parent, e.g. 110 for an estimate
  const parentType = reference_type ?? notesTagsTypes.work_order;
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        // Query attachments through attachment_link (the source of truth for references),
        // but LEFT JOIN with a fallback onto the attachment row's own reference_id/
        // reference_type — right after login, attachment_link rows are batch-inserted
        // in a separate background step from the attachment rows themselves
        // (_syncToDbAndQueueDownloadsInBackground), so a strict INNER JOIN can miss the
        // most-recently-synced attachment if this query runs before its link row lands.
        // Matches the same fallback pattern already used by getAttachmentByWoId.
        //
        // reference_type/reference_id must reflect this query's own work-order link — not
        // derived from the joined attachment_link rows via MAX(), which independently picks
        // each column's highest value across ALL of an attachment's links (e.g. work-order
        // + customer) and can pair one link's reference_type with a DIFFERENT link's
        // reference_id, a combination matching no real row. Callers like
        // AttachmentDeleteModal's isPrimary check need to know it was reached via the
        // work-order link specifically, not its true home, or a non-primary attachment
        // becomes deletable from the wrong screen with no warning — so just echo back the
        // (work_order, work_order_id) pair this query is already scoped to.
        const query = `
          SELECT
            a.id,
            a.path_url,
            a.original_path_url,
            a.thumbnail_url,
            a.file_name,
            a.file_type,
            a.created_date,
            a.work_order_id,
            ? AS reference_type,
            ? AS reference_id,
            a.reference_type AS home_reference_type,
            a.reference_id AS home_reference_id
          FROM attachment a
          LEFT JOIN attachment_link al ON a.id = al.attachment_id
          WHERE (al.reference_id = ? AND al.reference_type = ?)
             OR (a.reference_id = ? AND a.reference_type = ?)
          GROUP BY a.id
          ORDER BY a.created_date ASC, a.id ASC
        `;

        tx.executeSql(
          query,
          [
            parentType, MathTruncStringHandler(work_order_id),
            MathTruncStringHandler(work_order_id), parentType,
            MathTruncStringHandler(work_order_id), parentType,
          ],
          async (txsel, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                const attachment = results.rows.item(i);
                const { file_type, path_url, id } = attachment;
                const isVideoFile = isVideo(attachment.file_type);
                const isLocalPath = path_url && !path_url.startsWith('http');

                let sasUrl = null;
                if (isVideoFile && isLocalPath) {
                  // Recorded offline and not uploaded yet: the server has no blob to
                  // sign, so asking it returned nothing and the video was dropped from
                  // the list until its upload finished. Play the phone's copy instead.
                  sasUrl = attachment.original_path_url || path_url;
                } else if (isVideoFile) {
                  sasUrl = (!isConnected || hasSasToken(attachment.original_path_url))
                    ? attachment.original_path_url
                    : await getAttachmentSasUrlByPathUrl(path_url, id);
                  if(!sasUrl) continue;
                }

                if (path_url !== null) {
                  attachmentArray.push({
                    file_path: path_url,
                    original_file_path: isVideoFile ? sasUrl : attachment.original_path_url,
                    // Expose the raw DB value so VideoComponent can prefer a local
                    // cached copy (file:// or /path) over the remote SAS URL.
                    original_path_url: attachment.original_path_url,
                    thumbnail_url: attachment.thumbnail_url,
                    attachment_name: attachment.file_name,
                    file_type: file_type,
                    attachment_id: id,
                    reference_type: attachment.reference_type,
                    reference_id: attachment.reference_id,
                    // The attachment's true home (independent of which link this screen
                    // matched it through) — for display only, e.g. WoListImageScreen's
                    // footer. Never use these for the delete-location gate; that must stay
                    // on reference_type/reference_id above.
                    home_reference_type: attachment.home_reference_type,
                    home_reference_id: attachment.home_reference_id,
                    created_date: attachment.created_date,
                    thumbnail: attachment.thumbnail_url || attachment.original_path_url || path_url,
                    work_order_id: attachment.work_order_id,
                    ...(isLocalPath && { local_file_path: `${path_url}?v=${Date.now()}` }),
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

// Get all step attachments for a work order (queries DB directly)
export const getStepAttachmentsForWorkOrder = async (work_order_id) => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        // Query step attachments (reference_type = 102) linked to this work order
        const query = `
          SELECT DISTINCT a.* FROM attachment a
          JOIN attachment_link al ON a.id = al.attachment_id
          WHERE al.reference_type = ? AND a.work_order_id = ?
          ORDER BY a.created_date ASC, a.id ASC
        `;

        tx.executeSql(
          query,
          [notesTagsTypes.work_order_step, MathTruncStringHandler(work_order_id)],
          async (txsel, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                const attachment = results.rows.item(i);
                const { file_type, path_url, id } = attachment;
                const isVideoFile = isVideo(attachment.file_type);
                const isLocalPath = path_url && !path_url.startsWith('http');

                let sasUrl = null;
                if (isVideoFile && isLocalPath) {
                  // Not uploaded yet — see getWorkOrderAttachments: play the phone's copy.
                  sasUrl = attachment.original_path_url || path_url;
                } else if (isVideoFile) {
                  sasUrl = (!isConnected || hasSasToken(attachment.original_path_url))
                    ? attachment.original_path_url
                    : await getAttachmentSasUrlByPathUrl(path_url, id);
                  if(!sasUrl) continue;
                }

                if (path_url !== null) {
                  attachmentArray.push({
                    file_path: path_url,
                    original_file_path: isVideoFile ? sasUrl : attachment.original_path_url,
                    original_path_url: attachment.original_path_url,
                    thumbnail_url: attachment.thumbnail_url,
                    attachment_name: attachment.file_name,
                    file_type: file_type,
                    attachment_id: id,
                    reference_type: attachment.reference_type,
                    reference_id: attachment.reference_id,
                    created_date: attachment.created_date,
                    thumbnail: attachment.thumbnail_url || attachment.original_path_url || path_url,
                    work_order_id: attachment.work_order_id,
                    ...(isLocalPath && { local_file_path: `${path_url}?v=${Date.now()}` }),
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
  thumbnail_url = null,
) => {
  let step_type = '';
  if (attachmentData?.reference_type === notesTagsTypes.work_order_workflow_step) {
    step_type = await getSteptypeBasedOnReferenceId(attachmentData?.reference_id, WORK_ORDER_PARENT);
    if (
      step_type === ContentTypes.SIGNATURE && attachmentData?.file_type?.includes('Signature') ||
      step_type === ContentTypes.COMPLETEFORM
    ) {
      const items = await getAttachCountBasedOnReferenceId(attachmentData?.reference_id);
      const signatureAttachment =
        step_type === ContentTypes.SIGNATURE
          ? items?.find(i => i?.file_type?.includes('Signature'))
          : items?.find(i => i?.file_type?.includes('application/pdf') || i?.file_name?.toLowerCase()?.endsWith('.pdf'))
      if (signatureAttachment) {
        await updateSignatureAttachment(
          attachmentData,
          signatureAttachment,
          path_url,
          original_path_url,
          thumbnail_url);
        // This row keeps its original local `id` across every re-upload (it's
        // matched above by reference_id + file_name, and updateSignatureAttachment
        // never touches `id`) even though the server mints a brand new
        // attachment_id on every save. Callers must cache the fresh bytes under
        // THIS stable id, not the server's new one — otherwise the cache write
        // lands at a path this row never points at, and reconcileCachedAttachments
        // (which keys off `id`) keeps re-adopting the very first upload's file as
        // "local", permanently shadowing every edit.
        return { localId: signatureAttachment.id };
      }
    }
  }

  return new Promise((resolve, reject) => {
    try {
      // Dedup by server id whenever we have one — that is the only exact key, and
      // it must be matched in every stored form ('46628' and '46628.0'; see
      // attachmentIdMatchVariants). The work_order_id/reference_id fallback below
      // suffers the same TEXT-vs-number mismatch, so it is also matched by
      // variants — otherwise this check reports "not present" for a row that IS
      // present and every sync appends a duplicate.
      // Both keys are checked, ORed together. The id is the exact key but only
      // exists once the server has one — a row inserted optimistically offline
      // carries a uuid instead, and matching on id alone would let the later
      // server insert duplicate it (which the work_order/file_name/reference
      // triple used to catch). The triple stays for that case.
      const dedupeIdVariants = attachmentIdMatchVariants(
        attachmentData?.id ?? attachmentData?.attachment_id,
      );
      const woVariants = attachmentIdMatchVariants(attachmentData.work_order_id);
      const refVariants = attachmentIdMatchVariants(attachmentData.reference_id);
      const dedupeFileName = attachmentData.filename || attachmentData.file_name;

      const clauses = [];
      const selectValues = [];

      if (dedupeIdVariants.length > 0) {
        clauses.push(`id IN (${attachmentIdPlaceholders(dedupeIdVariants)})`);
        selectValues.push(...dedupeIdVariants);
      }
      if (woVariants.length > 0 && refVariants.length > 0 && dedupeFileName) {
        clauses.push(
          `(work_order_id IN (${attachmentIdPlaceholders(woVariants)})` +
            ` AND file_name = ?` +
            ` AND reference_id IN (${attachmentIdPlaceholders(refVariants)}))`,
        );
        selectValues.push(...woVariants, dedupeFileName, ...refVariants);
      }

      // Nothing identifiable to dedupe on — fall through to the insert.
      const selectQuery = clauses.length > 0
        ? `SELECT id, file_name FROM attachment WHERE ${clauses.join(' OR ')};`
        : null;
      const incomingIdKeys = new Set(dedupeIdVariants.map(String));
      const isServerId = value => /^\d+(\.0+)?$/.test(String(value ?? ''));
      const pickExistingRow = rows => {
        if (incomingIdKeys.size === 0) return rows[0] ?? null;
        return (
          rows.find(r => incomingIdKeys.has(String(r.id))) ??
          rows.find(r => !isServerId(r.id)) ??
          null
        );
      };
      const newFileName = attachmentData?.filename || attachmentData?.file_name;

      db.transaction(
        tx => {
          const proceedToInsert = () => {
            const insertQuery = `
              INSERT INTO attachment (
                id,
                path_url,
                original_path_url,
                thumbnail_url,
                file_name,
                file_type,
                work_order_id,
                reference_id,
                reference_type,
                created_date
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            `;

            const values = [
              attachmentData?.id || attachmentData?.attachment_id,
              path_url,
              original_path_url,
              thumbnail_url,
              newFileName,
              attachmentData?.file_type,
              attachmentData?.work_order_id,
              attachmentData?.reference_id,
              attachmentData?.reference_type,
              attachmentData?.created_date,
            ];

            tx.executeSql(
              insertQuery,
              values,
              () => resolve(true),
              error => reject(error),
            );
          };

          const applyUpdate = (existingId, keepLocalPaths = false) => {
            const updateQuery = `
              UPDATE attachment SET
                path_url = COALESCE(?, path_url),
                original_path_url = COALESCE(?, original_path_url),
                thumbnail_url = COALESCE(?, thumbnail_url),
                file_name = COALESCE(?, file_name),
                file_type = COALESCE(?, file_type),
                work_order_id = COALESCE(?, work_order_id),
                reference_id = COALESCE(?, reference_id),
                reference_type = COALESCE(?, reference_type),
                created_date = COALESCE(?, created_date)
              WHERE id = ?;
            `;
            const updateValues = [
              keepLocalPaths ? null : path_url,
              keepLocalPaths ? null : original_path_url,
              keepLocalPaths ? null : thumbnail_url,
              newFileName,
              attachmentData?.file_type,
              attachmentData?.work_order_id,
              attachmentData?.reference_id,
              attachmentData?.reference_type,
              attachmentData?.created_date,
              existingId,
            ];
            tx.executeSql(
              updateQuery,
              updateValues,
              () => resolve({ localId: existingId }),
              error => reject(error),
            );
          };

          if (!selectQuery) {
            proceedToInsert();
            return;
          }

          tx.executeSql(
            selectQuery,
            selectValues,
            (_, results) => {
              const rows = [];
              for (let i = 0; i < results.rows.length; i++) rows.push(results.rows.item(i));
              const existing = pickExistingRow(rows);
              if (!existing) {
                proceedToInsert();
                return;
              }
              tx.executeSql(
                `SELECT COUNT(*) AS count FROM Transactions WHERE server_sync = 0 AND table_name = 'attachment' AND transaction_data LIKE '%"is_edit":true%' AND transaction_data LIKE ?`,
                [`%"existing_attachment_id":"${MathTruncStringHandler(existing.id)}"%`],
                (__, pending) => applyUpdate(existing.id, (pending.rows.item(0)?.count || 0) > 0),
                () => {
                  applyUpdate(existing.id);
                  return true;
                },
              );
            },
            error => reject(error),
          );
        },
        txError => {
          reject(txError);
        },
      );
    } catch (error) {
      reject(error);
    }
  });
};

export const updateAttachmentUrlsById = async (attachmentId, pathUrl, originalPathUrl, thumbnailUrl = null) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE attachment SET path_url = ?, original_path_url = ?, thumbnail_url = COALESCE(?, thumbnail_url) WHERE id = ?',
        // Bind the id as a NUMBER on iOS (MathTruncHandler) — a string param does
        // not match a numeric id column on iOS SQLite, so String() here silently
        // updated 0 rows and the edit never persisted. UUID ids stay strings.
        [pathUrl, originalPathUrl, thumbnailUrl, MathTruncHandler(attachmentId)],
        (_, result) => resolve(result),
        (_, error) => { reject(error); return true; },
      );
    });
  });
};

// An UPDATE-operation socket event should never create a row — if the attachment isn't
// present locally, it means this device already deleted it (or never synced it), and
// blindly upserting on every incoming event would resurrect a deleted attachment when the
// backend re-sends a stale/duplicate UPDATE for it (observed after a relogin).
export const attachmentExistsById = (id) => {
  return new Promise((resolve) => {
    db.transaction(tx => {
      const idVariants = attachmentIdMatchVariants(id);
      if (idVariants.length === 0) {
        resolve(false);
        return;
      }
      tx.executeSql(
        `SELECT COUNT(*) AS count FROM attachment WHERE id IN (${attachmentIdPlaceholders(idVariants)})`,
        idVariants,
        (_, results) => resolve((results.rows.item(0)?.count || 0) > 0),
        () => resolve(false),
      );
    });
  });
};

export const updateAttachmentPaths = async (fileName, attachmentId, pathUrl, originalPathUrl) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE attachment SET id = ?, path_url = ?, original_path_url = ? WHERE file_name = ?',
        [attachmentId, pathUrl, originalPathUrl, fileName],
        (_, result) => resolve(result),
        (_, error) => { reject(error); return true; },
      );
    });
  });
};

export const updateAttachmentByUuid = async (uuid, serverId, pathUrl, originalPathUrl, refId, thumbnail_url = null) => {
  return new Promise((resolve, reject) => {
    const serverIdVariants = attachmentIdMatchVariants(serverId);
    db.transaction(tx => {
      const runUpdate = () => tx.executeSql(
        'UPDATE attachment SET id = ?, path_url = ?, original_path_url = ?, thumbnail_url = ?, uuid_id = ?, reference_id = ? WHERE id IN (?, ?)',
        [String(serverId), pathUrl, originalPathUrl, thumbnail_url, String(uuid), refId, String(uuid), String(serverId)],
        (_, result) => resolve(result),
        (_, error) => { reject(error); return true; },
      );
      tx.executeSql(
        'SELECT COUNT(*) AS pending FROM attachment WHERE id = ?',
        [String(uuid)],
        (_, countResult) => {
          if (!countResult.rows.item(0)?.pending || serverIdVariants.length === 0) {
            runUpdate();
            return;
          }
          tx.executeSql(
            `DELETE FROM attachment WHERE id IN (${attachmentIdPlaceholders(serverIdVariants)})`,
            serverIdVariants,
            () => runUpdate(),
            (__, error) => { reject(error); return true; },
          );
        },
        (_, error) => { reject(error); return true; },
      );
    });
  });
};

export const updateAttachmentLinkByAttachmentId = async (oldAttachmentId, newAttachmentId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE attachment_link SET attachment_id = ? WHERE attachment_id = ?',
        [String(newAttachmentId), String(oldAttachmentId)],
        (_, result) => resolve(result),
        (_, error) => { reject(error); return true; },
      );
    });
  });
};

export const insertAttachmentLink = async attachmentLinkData => {
  try {
    const selectQuery = `
      SELECT attachment_link_id
      FROM attachment_link
      WHERE attachment_link_id = ?
         OR (attachment_id = ? AND reference_id = ? AND reference_type = ?)
      LIMIT 1
    `;

    const selectValues = [
      attachmentLinkData.attachment_link_id,
      attachmentLinkData.attachment_id,
      attachmentLinkData.reference_id,
      attachmentLinkData.reference_type,
    ];

    db.transaction(
      tx => {
        tx.executeSql(
          selectQuery,
          selectValues,
          (tx, results) => {
            if (results.rows.length > 0) {
              // 🔥 UPDATE existing record
              const updateQuery = `
                UPDATE attachment_link
                SET sponsor_id = ?,
                    is_primary = ?,
                    created_by = ?,
                    created_date = ?
                WHERE attachment_id = ?
                  AND reference_id = ?
                  AND reference_type = ?
              `;

              const updateValues = [
                attachmentLinkData.sponsor_id,
                Number(attachmentLinkData.is_primary ?? attachmentLinkData.primary ?? 0),
                attachmentLinkData.created_by,
                attachmentLinkData.created_date,
                attachmentLinkData.attachment_id,
                attachmentLinkData.reference_id,
                attachmentLinkData.reference_type,
              ];

              tx.executeSql(
                updateQuery,
                updateValues,
                (_,results) => {
                  // console.log('attachment_link updated');
                },
                (_, error) => {
                  console.error('attachment_link update failed', error);
                },
              );
            } else {
              // 🔥 INSERT new record
              const insertQuery = `
                INSERT INTO attachment_link (
                  sponsor_id,
                  reference_id,
                  reference_type,
                  attachment_id,
                  is_primary,
                  created_by,
                  created_date,
                  attachment_link_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);
              `;

              const insertValues = [
                attachmentLinkData.sponsor_id,
                attachmentLinkData.reference_id,
                attachmentLinkData.reference_type,
                attachmentLinkData.attachment_id,
                Number(attachmentLinkData.is_primary ?? attachmentLinkData.primary ?? 0),
                attachmentLinkData.created_by,
                attachmentLinkData.created_date,
                attachmentLinkData?.attachment_link_id
              ];

              tx.executeSql(
                insertQuery,
                insertValues,
                () => {
                },
                (_, error) => {
                  console.error('attachment_link insert failed', error);
                },
              );
            }
          },
          (_, error) => {
            console.error('attachment_link select failed', error);
          },
        );
      },
      txError => {
        console.error('attachment_link transaction failed', txError);
      },
    );
  } catch (error) {
    console.error('insertAttachmentLink error', error);
  }
};
export const DeleteAttachmnetById = async (isConnected, uuidNo, attachId) => {
  try {
    const requestPath = `/attachment/attachment/${attachId}/delete/${uuidNo}`;
    const requestUrl = Environment.ninePackUrl + requestPath;
    const actionType = transactionType.TYPE_DELETE
    const transactionData = {Attachment: `Delete${attachId}`}
    const transaction_object = {
      table_name: tableName?.TYPE_DELETE_ATTACHMENT,
      transaction_type: actionType,
      server_sync: false,
      client_id: uuidNo,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(transactionData),
      priority: priorityValc(actionType),
    }
    if (isConnected) {
      const res = await ninePackApi.delete(requestPath, { timeout: DELETE_REQUEST_TIMEOUT_MS })
        .then(resp => resp.data)
        .then(async resJson => {
          if (resJson.success) {
            await insertTransactionFromObject({
              ...transaction_object,
              server_sync: true,
              transaction_data: JSON.stringify(resJson)
            }, null, isConnected);
          } else {
            console.warn('[DeleteAttachmnetById] API returned success=false:', resJson);
            insertTransactionFromObject(transaction_object, null, isConnected);
          }
          return resJson;
        })
        .catch(async _err => {
          console.error('[DeleteAttachmnetById] API fetch error:', _err);
          // A non-2xx response now rejects here too (axios throws on non-2xx,
          // unlike the old fetch-based call) - it must still queue the
          // transaction for retry, same as the falsy-success branch above,
          // or the delete is silently lost instead of retried.
          await insertTransactionFromObject(transaction_object, null, isConnected);
          throw new Error('Failed to delete Attachment online');
        });

      return res;
    }else{
      insertTransactionFromObject(transaction_object, null, isConnected);
    }
  } catch (error) {
    console.error('[DeleteAttachmnetById] ERROR:', error);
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
          resolve(results?.rows?.item(0));
        },
        error => {
          console.error('[getAttachmentId] Query error:', { reference_type, reference_id, attachment_name, error });
          resolve(null); // Resolve with null instead of hanging
        },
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
  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `DELETE FROM attachment
           WHERE reference_type = ?
             AND reference_id = ?
             AND file_name = ?`,
          [reference_type, MathTruncHandler(reference_id), attachment_name],
          (_, results) => {
            const success = results?.rowsAffected > 0;
            resolve(success);
          },
          (_, error) => {
            console.error('[DeleteAttachmentFromDb] SQL error:', error);
            reject(error);
            return false;
          }
        );
      });
    });
  } catch (err) {
    console.error('[DeleteAttachmentFromDb] ERROR:', err);
    return false;
  }
};

export const DeleteAttachmentByIdFromDb = (attachId) => {
  const truncated = MathTruncHandler(attachId);
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM attachment WHERE id = ?`,
        [truncated],
        (_, results) => {
          resolve(results?.rowsAffected > 0);
        },
        (_, error) => {
          console.error('[DeleteAttachmentByIdFromDb] SQL error:', error);
          reject(error);
          return false;
        }
      );
    });
  });
};

export const DeleteAttachmentLinkFromDb = (attachId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `
        DELETE FROM attachment_link
        WHERE attachment_id = ?
        `,
        [MathTruncHandler(attachId)],
        (_, result) => {
          resolve(result.rowsAffected > 0);
        },
        (_, err) => {
          console.error('[DeleteAttachmentLinkFromDb] SQL error:', err);
          reject(err);
        }
      );
    });
  });
};

export const DeleteAttachmentsRecordInTransactionList = clientId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE Transactions SET server_sync = 1 WHERE client_id = ?',
        [clientId], // Pass clientId as a parameter
        async (tx, result) => {
          if (result.rowsAffected > 0) {
          }
          resolve(result.rowsAffected); // Resolve with the number of rows updated
        },
        (tx, error) => {
          reject(error); // Reject with the error
        },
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

export const updateSignatureAttachment = (
  attachment,
  signatureAttachment,
  path_url,
  original_path_url,
  thumbnail_url
) => {
  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `UPDATE attachment
            SET work_order_id = ?, 
                path_url = ?, 
                original_path_url = ?, 
                thumbnail_url = ?,
                type = ?, 
                file_name = ?, 
                file_type = ?, 
                reference_type = ?
            WHERE reference_id = ? AND file_name = ? AND id = ?
          `,
          [
            attachment?.work_order_id,
            path_url,
            original_path_url,
            thumbnail_url,
            attachment?.file_type,
            attachment?.filename || attachment?.file_name,
            attachment?.file_type,
            attachment?.reference_type,
            MathTruncHandler(attachment?.reference_id),
            signatureAttachment?.file_name,
            signatureAttachment?.id,
          ],
          (_, results) => {
            resolve(results?.rowsAffected > 0 ? 'updated' : 'not_updated');
          },
          (_, error) => {
            console.error('Update error:', error);
            reject(error);
          }
        );
      });
    });
  } catch (err) {
    return false;
  }
};

export const getAttachmentReferenceTypeById = async (attachmentId, referenceType, referenceId) => {
   return new Promise((resolve, reject) => {
       db.transaction(tx => {
         tx.executeSql(
           'SELECT is_primary FROM attachment_link WHERE attachment_id = ? AND reference_type = ? AND reference_id = ?',
           [MathTruncStringHandler(attachmentId), referenceType, referenceId],
           (_, {rows}) => {
            const isPrimary = rows?.item(0)?.is_primary;
            // If attachment_link doesn't exist yet (newly synced), check if the attachment itself matches the reference
            if (isPrimary === undefined && referenceType !== undefined && referenceId !== undefined) {
              tx.executeSql(
                'SELECT id, reference_type, reference_id FROM attachment WHERE id = ?',
                [MathTruncStringHandler(attachmentId)],
                (_, detailRows) => {
                  const dbAttach = detailRows?.item(0);
                  // Strict === between dbAttach's raw SQLite values and the caller's always
                  // failed here (type mismatch, plus reference_id's iOS ".0"-suffix quirk —
                  // see normalizeId in AttachmentUtils.js), incorrectly blocking a legitimate
                  // delete for an attachment whose link hasn't synced yet.
                  const matches =
                    String(dbAttach?.reference_type) === String(referenceType) &&
                    normalizeId(dbAttach?.reference_id) === normalizeId(referenceId);
                  resolve(matches ? true : false); // If attachment matches reference, allow delete
                },
                (_, error) => {
                  console.error('[getAttachmentReferenceTypeById] fallback query error:', error);
                  resolve(false);
                },
              );
            } else {
              resolve(isPrimary);
            }
           },
           (_, error) => {
             reject(error);
           },
         );
       });
     });
};

/**
 * Update attachment with cached SAS URL (for offline viewing)
 */
export const updateAttachmentSasUrl = async (attachmentId, sasUrl) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE attachment SET original_path_url = ? WHERE id IN (${attachmentIdPlaceholders(
          attachmentIdMatchVariants(attachmentId),
        )})`,
        [sasUrl, ...attachmentIdMatchVariants(attachmentId)],
        (_, result) => resolve(result),
        (_, error) => reject(error)
      );
    });
  });
};

/**
 * Batch insert attachment links in a single transaction for speed
 */
export const batchInsertAttachmentLinks = async (links) => {
  return new Promise((resolve, reject) => {
    if (!Array.isArray(links) || links.length === 0) {
      resolve(0);
      return;
    }

    let inserted = 0;
    db.transaction(tx => {
      links.forEach(link => {
        try {
          const insertQuery = `
            INSERT OR IGNORE INTO attachment_link (
              attachment_link_id,
              sponsor_id,
              reference_id,
              reference_type,
              attachment_id,
              is_primary,
              created_by,
              created_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `;

          const values = [
            link?.attachment_link_id,
            link?.sponsor_id,
            link?.reference_id,
            link?.reference_type,
            link?.attachment_id,
            link?.is_primary || link?.primary,
            link?.created_by,
            link?.created_date,
          ];

          tx.executeSql(insertQuery, values, (_, result) => {
            inserted += result?.rowsAffected || 1;
          });
        } catch (err) {
          console.error('[BATCH] Error preparing link insert for', link?.attachment_link_id);
        }
      });
    }, (error) => {
      reject(error);
    }, () => {
      // Transaction success callback
      resolve(inserted);
    });
  });
};

/**
 * Batch insert attachments in a single transaction for speed
 * Used after login to sync 900+ attachments quickly
 */
/**
 * Collapse duplicate `attachment` rows created before the id-matching fix.
 *
 * Every login sync used to append a second row per attachment (its existence
 * check compared the number 46628 against the stored TEXT '46628.0' and never
 * matched). `getAttachmentByWoId` hides that with `GROUP BY a.id`, which resolves
 * to an ARBITRARY row of the group — so a freshly re-inserted row holding the
 * remote SAS URL would shadow the row whose original_path_url had already been
 * pointed at a downloaded local file. The file was on disk; the app just stopped
 * seeing it.
 *
 * Rows are merged rather than simply pruned: the local original_path_url and
 * thumbnail_url are salvaged from whichever duplicate holds them and written onto
 * the surviving row, so already-downloaded files are not orphaned. Only the local
 * cache is touched — anything dropped here re-syncs from the server.
 */
export const dedupeAttachmentRows = async () => {
  const isLocal = v =>
    typeof v === 'string' && (v.startsWith('file://') || (v.startsWith('/') && !v.startsWith('//')));
  const hasSas = v => typeof v === 'string' && v.includes('?sv=');
  const normalize = v => {
    const raw = String(v ?? '');
    return /^\d+\.0$/.test(raw) ? raw.slice(0, -2) : raw;
  };

  const rows = await new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT rowid, id, path_url, original_path_url, thumbnail_url FROM attachment',
        [],
        (_, results) => {
          const out = [];
          for (let i = 0; i < results.rows.length; i++) out.push(results.rows.item(i));
          resolve(out);
        },
        () => resolve([]),
      );
    });
  });

  const groups = new Map();
  rows.forEach(row => {
    const key = normalize(row.id);
    if (!key) return;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  });

  const merges = [];
  const rowidsToDelete = [];

  groups.forEach(group => {
    if (group.length < 2) return;

    // Prefer to keep the row that already points at a local original.
    const keep =
      group.find(r => isLocal(r.original_path_url)) ??
      group.reduce((a, b) => (b.rowid > a.rowid ? b : a));

    const pick = (field, prefer) =>
      group.find(r => prefer(r[field]))?.[field] ?? keep[field];

    merges.push({
      rowid: keep.rowid,
      original_path_url:
        group.find(r => isLocal(r.original_path_url))?.original_path_url ??
        pick('original_path_url', hasSas),
      thumbnail_url:
        group.find(r => isLocal(r.thumbnail_url))?.thumbnail_url ??
        pick('thumbnail_url', v => !!v),
      path_url: keep.path_url ?? pick('path_url', v => !!v),
    });

    group.forEach(r => {
      if (r.rowid !== keep.rowid) rowidsToDelete.push(r.rowid);
    });
  });

  if (rowidsToDelete.length === 0) {
    return { groups: groups.size, duplicatesRemoved: 0 };
  }

  await new Promise(resolve => {
    db.transaction(
      tx => {
        merges.forEach(m => {
          tx.executeSql(
            'UPDATE attachment SET original_path_url = ?, thumbnail_url = ?, path_url = ? WHERE rowid = ?',
            [m.original_path_url ?? null, m.thumbnail_url ?? null, m.path_url ?? null, m.rowid],
            () => {},
            () => true,
          );
        });
        // Chunked so a very large backlog cannot exceed SQLite's variable limit.
        for (let i = 0; i < rowidsToDelete.length; i += 200) {
          const chunk = rowidsToDelete.slice(i, i + 200);
          tx.executeSql(
            `DELETE FROM attachment WHERE rowid IN (${chunk.map(() => '?').join(', ')})`,
            chunk,
            () => {},
            () => true,
          );
        }
      },
      () => resolve(),
      () => resolve(),
    );
  });

  return { groups: groups.size, duplicatesRemoved: rowidsToDelete.length };
};

export const batchInsertAttachments = async (attachments) => {
  return new Promise((resolve, reject) => {
    if (!Array.isArray(attachments) || attachments.length === 0) {
      resolve(0);
      return;
    }

    let inserted = 0;

    // `INSERT OR IGNORE` only dedupes on a PRIMARY KEY/UNIQUE conflict, but the
    // `attachment` table declares `id` as a plain (non-unique) column — so on
    // every login this silently re-inserted every already-synced attachment as
    // a full duplicate row instead of skipping it. Do the same explicit
    // existence check `insertAttachment` already does for the single-row path,
    // chained sequentially (not via .forEach, which fired every INSERT in
    // parallel with no way to skip individually) so each attachment's
    // SELECT-then-INSERT pair completes before the next one starts.
    db.transaction(tx => {
      const processNext = (index) => {
        if (index >= attachments.length) return;
        const att = attachments[index];
        const id = att?.id ?? att?.attachment_id;

        if (id == null) {
          processNext(index + 1);
          return;
        }

        // The id has to be matched in every stored form: `id` is a TEXT column and
        // the iOS bridge writes the API's integer ids as '46628.0', while `id` here
        // is the number 46628. A bare `id = ?` never matched, so this check always
        // reported "not present" and the login sync inserted a SECOND row for every
        // already-synced attachment. Those duplicates are then collapsed by
        // `GROUP BY a.id` in getAttachmentByWoId, which resolves to an arbitrary row
        // of the group — so a freshly re-inserted row carrying the remote SAS URL
        // would shadow the row whose original_path_url had already been pointed at
        // the downloaded local file.
        const idVariants = attachmentIdMatchVariants(id);
        tx.executeSql(
          `SELECT COUNT(*) AS count FROM attachment WHERE id IN (${attachmentIdPlaceholders(idVariants)})`,
          idVariants,
          (_, results) => {
            const count = results.rows.item(0)?.count || 0;
            if (count > 0) {
              processNext(index + 1);
              return;
            }

            const insertQuery = `
              INSERT INTO attachment (
                id,
                path_url,
                original_path_url,
                thumbnail_url,
                type,
                file_name,
                file_type,
                work_order_id,
                reference_id,
                reference_type,
                created_date
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;

            const values = [
              id,
              att.path_url,
              att.original_path_url,
              att.thumbnail_url,
              att?.file_type,
              att?.filename || att?.file_name,
              att?.file_type,
              att?.work_order_id,
              att?.reference_id,
              att?.reference_type,
              att?.created_date,
            ];

            tx.executeSql(
              insertQuery,
              values,
              (_, result) => {
                inserted += result?.rowsAffected || 1;
                processNext(index + 1);
              },
              (_, error) => {
                console.error('[BATCH] Error inserting attachment', id, error);
                processNext(index + 1);
                return false;
              },
            );
          },
          (_, error) => {
            console.error('[BATCH] Error checking existence for attachment', id, error);
            processNext(index + 1);
            return false;
          },
        );
      };

      processNext(0);
    }, (error) => {
      reject(error);
    }, () => {
      // Transaction success callback — return inserted count
      resolve(inserted);
    });
  });
};

// Server-issued ids only — an attachment/link created offline carries a uuid
// until it is uploaded, and must never be pruned for being "missing".
const isServerAttachmentId = id => /^\d+(\.\d+)?$/.test(String(id ?? ''));

const attachmentIdKey = id => String(Math.trunc(Number(id)));

const runAttachmentSql = (sql, params) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_, result) => resolve(result),
        (_, error) => {
          reject(error);
          return false;
        },
      );
    });
  });

const rowsOf = result =>
  Array.from({length: result?.rows?.length ?? 0}, (_, i) => result.rows.item(i));

// Deletes rows whose `column` matches any stored form of the given ids,
// chunked to stay under SQLite's 999 bind-parameter cap.
const deleteByIdVariants = async (table, column, ids) => {
  const variants = ids.flatMap(attachmentIdMatchVariants);
  for (let i = 0; i < variants.length; i += 900) {
    const batch = variants.slice(i, i + 900);
    await runAttachmentSql(
      `DELETE FROM ${table} WHERE ${column} IN (${attachmentIdPlaceholders(batch)})`,
      batch,
    );
  }
};

/**
 * Removes attachments deleted on web, which never reach the device while live
 * sync is off. Compares the local rows for one reference (work order, customer,
 * ...) with a getWoAttachmentsWithLinks(referenceId, referenceType) response:
 *  - attachment_link rows for this reference missing from the server are deleted;
 *  - an attachment row is deleted only when it is missing from the server, its
 *    own home is this reference, and its link here was removed above.
 *    Attachments homed elsewhere keep their row — losing the link already drops
 *    them from this reference.
 * Sections absent from the response are left untouched.
 *
 * @returns {Promise<Array>} ids of the attachments no longer on this reference,
 *   for clearing them from in-memory stores
 */
export const deleteAttachmentsMissingFromServer = async (referenceId, referenceType, serverData) => {
  if (!Array.isArray(serverData) || referenceType == null) return [];
  const serverAttachments = serverData.find(t => t?.tableName === 'attachment')?.objects;
  const serverLinks = serverData.find(t => t?.tableName === 'attachment_link')?.objects;
  const refVariants = attachmentIdMatchVariants(referenceId);
  if (!refVariants.length || !Array.isArray(serverLinks)) return [];

  const serverLinkIds = new Set(
    serverLinks.map(l => l?.attachment_link_id).filter(isServerAttachmentId).map(attachmentIdKey),
  );
  const localLinks = rowsOf(
    await runAttachmentSql(
      `SELECT attachment_link_id, attachment_id FROM attachment_link
       WHERE reference_type = ? AND reference_id IN (${attachmentIdPlaceholders(refVariants)})`,
      [referenceType, ...refVariants],
    ),
  );
  const staleLinks = localLinks.filter(
    l => isServerAttachmentId(l.attachment_link_id) && !serverLinkIds.has(attachmentIdKey(l.attachment_link_id)),
  );
  if (!staleLinks.length) return [];

  await deleteByIdVariants('attachment_link', 'attachment_link_id', staleLinks.map(l => l.attachment_link_id));

  if (!Array.isArray(serverAttachments)) return [];

  const serverAttachmentIds = new Set(
    serverAttachments.map(a => a?.attachment_id ?? a?.id).filter(isServerAttachmentId).map(attachmentIdKey),
  );
  const unlinkedIds = staleLinks
    .map(l => l.attachment_id)
    .filter(isServerAttachmentId)
    .filter(id => !serverAttachmentIds.has(attachmentIdKey(id)));
  if (!unlinkedIds.length) return [];

  const idVariants = unlinkedIds.flatMap(attachmentIdMatchVariants);
  const homedHere = rowsOf(
    await runAttachmentSql(
      `SELECT id FROM attachment
       WHERE reference_type = ? AND reference_id IN (${attachmentIdPlaceholders(refVariants)})
         AND id IN (${attachmentIdPlaceholders(idVariants)})`,
      [referenceType, ...refVariants, ...idVariants],
    ),
  ).map(r => r.id);
  if (homedHere.length) {
    await deleteByIdVariants('attachment', 'id', homedHere);
  }
  return unlinkedIds;
};

export const deleteWoAttachmentsMissingFromServer = (workOrderId, serverData) =>
  deleteAttachmentsMissingFromServer(workOrderId, notesTagsTypes.work_order, serverData);

export default insertattachmentlistFn;
