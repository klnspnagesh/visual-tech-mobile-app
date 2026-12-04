import {MathTruncHandler, MathTruncStringHandler} from '../../components/MathTruncHandler';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {notesTagsTypes} from '../../utils/constants';
import Strings from '../../utils/Strings';
import {useLoginDetailsStore} from '../../store/globalStore';

import db from '../SqliteMainDb';
import {getActiveWorkflowParent} from '../../screens/workflow/WorkflowParent';

const parseFirstAttribute = raw => {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return (Array.isArray(parsed) ? parsed[0] : parsed) || {};
  } catch {
    return {};
  }
};

export const getWorkOrderStepNotes = async woId => {
  const workOrderId = MathTruncStringHandler(woId);
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT n.*,
                s.attribute AS step_attribute,
                w.attribute AS workflow_attribute
           FROM note n
           INNER JOIN work_order_workflow_step s
             ON s.work_order_workflow_step_id = n.reference_id
            AND (s.sponsor_id IS NULL OR s.sponsor_id = ?)
           LEFT JOIN work_order_workflow w
             ON w.work_order_workflow_id = s.work_order_workflow_id
          WHERE n.reference_type = ?
            AND s.work_order_id = ?
          GROUP BY n.note_id`,
        [sponsorId, notesTagsTypes.work_order_step, workOrderId],
        (_, results) => {
          const rows = [];
          for (let i = 0; i < results.rows.length; i++) {
            const row = results.rows.item(i);
            const stepMeta = parseFirstAttribute(row.step_attribute);
            const workflowMeta = parseFirstAttribute(row.workflow_attribute);
            rows.push({
              ...row,
              step_name: stepMeta?.step_name || '',
              workflow_name: workflowMeta?.name || workflowMeta?.workflow_name || '',
            });
          }
          resolve(rows);
        },
        (_, error) => reject(error),
      );
    });
  });
};

export const insertnotestoDb = async (item, identifier, customerId) => {
  const insertionPromises = item.map(it => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            'INSERT INTO note (note_id,work_order_id,type,note,title,reference_type,reference_id,created_by,created_date,modified_by,modified_date,uuid_id,transaction_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [
              it.id,
              it.workorder_id,
              it.type,
              it.notes,
              it.title,
              identifier ? 10 : it.reference_type,
              identifier ? customerId : it.reference_id,
              it.created_by || '',
              it.created_date || '',
              it.modified_by || '',
              it.modified_date || '',
              it.uuid_id,
              it.transaction_id,
            ],
            async (txinsert, results) => {
              if (results.rowsAffected > 0) {
              }

              resolve(it);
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
  });

  try {
    const allNotesData = await Promise.all(insertionPromises);
    return allNotesData;
  } catch (error) {
    return Promise.reject(error);
  }
};

export const insertOrUpdateNotesToDb = async (item, identifier, customerId) => {
  const insertionOrUpdatePromises = item.map(it => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          // First, check if the note_id exists
          tx.executeSql(
            'SELECT note_id FROM note WHERE note_id = ?',
            [it.note_id],
            (txselect, selectResults) => {
              if (selectResults.rows.length > 0) {
                // note_id exists, perform an update
                tx.executeSql(
                  'UPDATE note SET note_id = ? ,  work_order_id = ?, type = ?, note = ?, title = ?, reference_type = ?, reference_id = ?, created_by = ?, created_date = ?, modified_by = ?, modified_date = ?, transaction_id = ?, userDetails = ?, sub_reference_id = COALESCE(?, sub_reference_id) WHERE note_id = ?',
                  [
                    it.note_id,
                    it.workorder_id,
                    it.type,
                    it.note,
                    it.title,
                    identifier ? 10 : it.reference_type,
                    identifier ? customerId : it.reference_id,
                    it.created_by || '',
                    it.created_date || '',
                    it.modified_by || '',
                    it.modified_date || '',
                    it.transaction_id,
                    it?.userDetails,
                    it?.sub_reference_id ?? null,
                    it.note_id,
                  ],
                  (txupdate, updateResults) => {
                    if (updateResults.rowsAffected > 0) {
                    }
                    resolve(it);
                  },
                  error => {
                    reject(error);
                  },
                );
              } else {
                // note_id does not exist, perform an insert
                tx.executeSql(
                  'INSERT INTO note (note_id, work_order_id, type, note, title, reference_type, reference_id, created_by, created_date, modified_by, modified_date, uuid_id, transaction_id, userDetails, sub_reference_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?,?)',
                  [
                    it.note_id,
                    it.workorder_id,
                    it.type,
                    it.note,
                    it.title,
                    identifier ? 10 : it.reference_type,
                    identifier ? customerId : it.reference_id,
                    it.created_by || '',
                    it.created_date || '',
                    it.modified_by || '',
                    it.modified_date || '',
                    it.uuid_id,
                    it.transaction_id,
                    it.userDetails,
                    it?.sub_reference_id
                  ],
                  (txinsert, insertResults) => {
                    if (insertResults.rowsAffected > 0) {
                    }

                    resolve(it);
                  },
                  error => {
                    reject(error);
                  },
                );
              }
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
  });

  try {
    const allNotesData = await Promise.all(insertionOrUpdatePromises);
    return allNotesData;
  } catch (error) {
    return Promise.reject(error);
  }
};

export const insertOrUpdateNotesToDbTransactionUploader = async (
  item,
  identifier,
  customerId,
) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        // First, check if the note_id exists
        tx.executeSql(
          'SELECT note_id FROM note WHERE note_id = ?',
          [item.note_id],
          (txselect, selectResults) => {
            if (selectResults.rows.length > 0) {
              // note_id exists, perform an update
              tx.executeSql(
                'UPDATE note SET note_id = ?, work_order_id = ?, type = ?, note = ?, title = ?, reference_type = ?, reference_id = ?, created_by = ?, created_date = ?, modified_by = ?, modified_date = ?, uuid_id = ?, transaction_id = ?, sub_reference_id = ? WHERE note_id = ?',
                [
                  item.note_id,
                  item.workorder_id,
                  item.type,
                  item.note,
                  item.title,
                  identifier ? 10 : item.reference_type,
                  identifier ? customerId : item.reference_id,
                  item.created_by || '',
                  item.created_date || '',
                  item.modified_by || '',
                  item.modified_date || '',
                  item.uuid_id,
                  item.transaction_id,
                  item?.sub_reference_id,
                  item.note_id,
                ],
                (txupdate, updateResults) => {
                  if (updateResults.rowsAffected > 0) {
                  }
                  resolve(item);
                },
                error => {
                  reject(error);
                },
              );
            } else {
              // note_id does not exist, perform an insert
              tx.executeSql(
                'INSERT INTO note (note_id, work_order_id, type, note, title, reference_type, reference_id, created_by, created_date, modified_by, modified_date, uuid_id, transaction_id, sub_reference_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                  item.note_id,
                  item.workorder_id,
                  item.type,
                  item.note,
                  item.title,
                  identifier ? 10 : item.reference_type,
                  identifier ? customerId : item.reference_id,
                  item.created_by || '',
                  item.created_date || '',
                  item.modified_by || '',
                  item.modified_date || '',
                  item.uuid_id,
                  item.transaction_id,
                  item?.sub_reference_id,
                ],
                (txinsert, insertResults) => {
                  if (insertResults.rowsAffected > 0) {
                  }
                  resolve(item);
                },
                error => {
                  reject(error);
                },
              );
            }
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

export const upDateNotesAfterAsyn = async (transID, data, clientId, type) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        if (data?.note_id != null && String(data.note_id) !== String(clientId)) {
          tx.executeSql(
            'DELETE FROM note WHERE note_id = ? AND EXISTS (SELECT 1 FROM note WHERE note_id = ?)',
            [data.note_id, clientId],
          );
        }
        const serverUser = data?.userDetails;
        const serverUserJson =
          serverUser && typeof serverUser === 'object'
            ? JSON.stringify({
                user_id: serverUser.user_id,
                first_name: serverUser.first_name,
                last_name: serverUser.last_name,
                technician_code: serverUser.technician_code,
                fullname: `${serverUser.first_name ?? ''} ${serverUser.last_name ?? ''}`.trim(),
              })
            : null;
        tx.executeSql(
          `UPDATE note SET note_id = ?, work_order_id = ?, type = ?, note = ? , title = ? , reference_type = ? , reference_id = ? , created_date = ? , transaction_id = ? , uuid_id = ?, sub_reference_id = COALESCE(?, sub_reference_id),
             created_by = CASE WHEN created_by IS NULL OR created_by = '' THEN ? ELSE created_by END,
             userDetails = CASE WHEN userDetails IS NULL OR userDetails = '' THEN ? ELSE userDetails END
           WHERE transaction_id=? OR note_id = ? OR uuid_id = ?`,
          [
            data?.note_id,
            data?.work_order_id,
            data?.type,
            data?.note,
            data?.title,
            data?.reference_type,
            data?.reference_id,
            data?.created_date,
            data?.transaction_id,
            data?.uuid_id,
            data?.sub_reference_id,
            data?.created_by ?? null,
            serverUserJson,
            transID,
            clientId,
            clientId,
          ],
          async (_, results) => {
            if (results.rowsAffected > 0) {
              resolve(data);
            } else {
              // No rows were updated
              reject(new Error('No rows were updated'));
            }
          },
          (_, error) => {
            reject(error);
            return true; // Returning true here to rollback the transaction
          },
        );
      });
    } catch (error) {
      reject(error);
    }
  });
};

export const getnotesDetails = async (
  work_order_id,
  work_order_workflow_id,
  work_order_step_id,
) => {
  return new Promise((resolve, reject) => {
    try {
      // Estimate step notes are told apart from work order ones by their type (113);
      // work order step notes keep the original reference_id-only lookup.
      const parent = getActiveWorkflowParent();
      const isEstimate = parent.kind === 'estimate';
      db.transaction(tx => {
        tx.executeSql(
          isEstimate
            ? 'SELECT * FROM note WHERE reference_id = ? AND reference_type = ?'
            : 'SELECT * FROM note WHERE reference_id = ?',
          isEstimate
            ? [MathTruncHandler(work_order_step_id), parent.referenceTypes.step]
            : [MathTruncHandler(work_order_step_id)],
          (tx, results) => {
            let NotesArray = [];
            for (let i = 0; i < results.rows.length; i++) {
              NotesArray.push(results.rows.item(i));
            }

            const NotesObj = {workorder_workflow_step_notes: NotesArray};

            resolve(NotesObj); // Assuming resolve and reject are available in the scope
          },
          (tx, error) => {
            // Corrected parameter name from error to error
            reject(error);
          },
        );
      });
    } catch (error) {
      reject(error);
    }
  });
};
