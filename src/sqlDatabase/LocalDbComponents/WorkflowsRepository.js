import {
  notesTagsTypes,
  tableName,
  transactionType,
} from '../../utils/constants';
import sqliteDb from '../SqliteMainDb';
import {workflowDb, workflowReferenceTypes} from '../../screens/workflow/WorkflowParent';

// Workflow tables follow the active Workflows screen (work order or estimate);
// functions that background code calls take a parent and use workflowDb(sqliteDb, parent).
const db = workflowDb(sqliteDb);
import {workflowUpDateStep} from '../../services/WorkFlowService';
import {saveEstimateWorkflow} from '../../services/EstimateWorkflowSync';
import {isEstimateParent} from '../../screens/workflow/WorkflowParent';
import {generateUuiduuidv4, generateUuidV32} from '../../services/Uuid';
import Strings from '../../utils/Strings';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import Environment from '../../config/Environment';
import {MathTruncHandler, MathTruncStringHandler} from '../../components/MathTruncHandler';
import { useLoginDetailsStore } from '../../store/globalStore';
import { ninePackApi } from '../../services/ApiClient';
import { getEquipmentById } from './DbEquipmentCreation';
import NetInfo from '@react-native-community/netinfo';
import RNFS from 'react-native-fs';
import { insertTransactionFromObject, priorityValc } from './CommonTransaction';
import { updateWoColumnsBasedOnNoteDelete } from './DbWorkOrderoffline';
import { DeleteAttachmnetById } from './DbAttachments';
import { deleteVideoAttachmentById } from '../../services/AttachmentServices';
import { isVideo } from '../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import {
  deleteWorkorderWorkflowBasedOnId,
  deleteWorkorderWorkflowBasedOnIdTag,
  deleteRecentViewOnWorkorderWFById,
} from './DbWorkFlows';

export const WORKFLOW_SYNCED_EVENT = 'WORKFLOW_SYNCED';


const isPendingUploadId = id => !/^\d+$/.test(String(id ?? ''));

const deleteAttachmentsFromServer = async (attachmentRows, isConnected) => {
  for (const { id, file_type, path_url } of attachmentRows || []) {
    if (isPendingUploadId(id)) {
      const localPath = String(path_url || '').replace(/^file:\/\//, '');
      if (localPath.startsWith('/')) {
        RNFS.unlink(localPath).catch(() => {});
      }
      continue;
    }
    if (isVideo(file_type)) {
      deleteVideoAttachmentById(id).catch(error => {
        console.error('[WorkFlowRepository] deleteVideoAttachmentById cleanup failed:', error);
      });
    } else {
      const uuidNo = await generateUuiduuidv4();
      DeleteAttachmnetById(isConnected, uuidNo, id).catch(error => {
        console.error('[WorkFlowRepository] DeleteAttachmnetById cleanup failed:', error);
      });
    }
  }
};

export const countByServiceOrderId = async id => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT COUNT(*) AS count FROM work_order_workflow WHERE work_order_id = ?',
          [MathTruncStringHandler(id)],
          (tx2, results) => {
            const count = results.rows.item(0).count; // Retrieve the count value
            resolve(count);
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    console.error('[WorkFlowRepository] countByServiceOrderId failed:', error);
  }
};

export const getContentNoteBasedOnWOrderWorkflowId = async id => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT content_note FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
          [MathTruncStringHandler(id)],
          (tx2, results) => {
            let contentNoteRes = false;
            for (let i = 0; i < results.rows.length; i++) {
              if (results.rows.item(i)?.content_note === 'Add Input Field') {
                contentNoteRes = false;
              } else if (results.rows.item(i)?.content_note?.length > 0) {
                contentNoteRes = true;
              }
            }

            resolve(contentNoteRes);
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    console.error('[WorkFlowRepository] getContentNoteBasedOnWOrderWorkflowId failed:', error);
  }
};

export const getChoiceResultBasedOnWOrderWorkflowId = async id => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT choice_result FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
          [MathTruncStringHandler(id)],
          (tx2, results) => {
            let choiceResult = false;
            for (let i = 0; i < results.rows.length; i++) {
              if (results.rows.item(i)?.choice_result?.length > 0) {
                choiceResult = true;
              }
            }

            resolve(choiceResult);
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    console.error('[WorkFlowRepository] getChoiceResultBasedOnWOrderWorkflowId failed:', error);
  }
};

export const getStepCompleteBasedOnWOrderWorkflowId = async id => {
  try {
    const step_complete_value = 1;
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM work_order_workflow_step WHERE step_complete = ? AND work_order_workflow_id = ?',
          [step_complete_value, MathTruncStringHandler(id)],
          (tx2, results) => {
            let stepCompleteResult = false;
            if (results.rows.length > 0) {
              stepCompleteResult = true;
            }
            resolve(stepCompleteResult);
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    console.error('[WorkFlowRepository] getStepCompleteBasedOnWOrderWorkflowId failed:', error);
  }
};

export const getMemoryBoardBasedOnWorkOrderWorkflowId =
  async work_order_workflow_id => {
    try {
      const count = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT * FROM recent_view WHERE reference_id = ?',
            [work_order_workflow_id],
            (_, resultSet) => {
              resolve(resultSet.rows.length)
            },
            (_, error) => reject(error),
          );
        });
      });
 
      return count;
    } catch (error) {
      throw error;
    }
  };
 
export const getTagBasedOnWorkOrderWorkflowId =
  async work_order_workflow_id => {
    try {
      const count = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT * FROM tag WHERE reference_id = ?',
            [work_order_workflow_id],
            (_, resultSet) => {
              resolve(resultSet.rows.length)
            },
            (_, error) => reject(error),
          );
        });
      });
 
      return count;
    } catch (error) {
      throw error;
    }
  };

export const getWorkflowCompleteOnWorkorderWorkflowId = async workOrderWorkflowId => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT workflow_complete FROM work_order_workflow WHERE work_order_workflow_id = ?',
          [MathTruncStringHandler(workOrderWorkflowId)],
          (tx2, results) => {
            if (results.rows.length > 0) {
              const workflowComplete = results.rows.item(0)?.workflow_complete;
              resolve(workflowComplete); // Return true if valid
            } else {
              resolve(false); // No matching record found
            }
          },
          error => {
            reject(error);
          },

        )
      });
    });
  } catch (error) {throw error; }
};


export const getWorkflowEquipmentsOnWorkorderWorkflowId =
  async workOrderWorkflowId => {
    try {
      return await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT equipment_id FROM work_order_workflow WHERE work_order_workflow_id = ?',
            [MathTruncStringHandler(workOrderWorkflowId)],
            (tx2, results) => {
              if (results.rows.length > 0) {
                const equipmentId = results.rows.item(0)?.equipment_id;
                resolve(equipmentId); // Return true if valid
              } else {
                resolve(false); // No matching record found
              }
            },
            error => {
              reject(error);
            },
          );
        });
      });
    } catch (error) {
      return false; // Return false in case of an error
    }
  };

export async function fetchBasicWorkflowsInfoByServiceOrderId(id) {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR]
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {

          // Estimate workflows have no label of their own (estimate_workflow has no label
          // column): show the master workflow's name, as the Workflows list does.
          const labelColumn = isEstimateParent()
            ? `COALESCE(NULLIF(TRIM(label_workflow), ''),
                (SELECT TRIM(f.workflow_name) FROM work_Flows f
                  WHERE f.workflow_id = work_order_workflow.workflow_id LIMIT 1))`
            : 'label_workflow';
          tx.executeSql(
            `SELECT workflow_id, work_order_workflow_id, ${labelColumn} as label,
              note, line_number, equipment_id, response_workflow_id
              FROM work_order_workflow
              WHERE work_order_id = ? AND sponsor_id = ?
              ORDER BY line_number ASC, rowid ASC`,
            [MathTruncStringHandler(id), Number(loggedInSponsor)],
            async (_, res) => {
              const woWorkflowResponse = [];
              for (let i = 0; i < res.rows.length; i++) {
                const workflow_item = res.rows.item(i);
                let selected_equipment = {};
                if(workflow_item?.equipment_id){
                  selected_equipment = await getEquipmentById(workflow_item?.equipment_id, true);
                }
                woWorkflowResponse.push({...workflow_item, selected_equipment: selected_equipment});
              }
              resolve(woWorkflowResponse);
            },
            (_, error) => reject(`SQL error: ${error.message}`)
          );
        },
        error => {
          reject(`Transaction error: ${error.message}`);
        },
        () => {
          // Transaction completed successfully if needed
        },
      );
    });
  } catch (error) {
    throw new Error(`Transaction failed: ${error.message}`);
  }
}
export async function fetchBasicWorkflowIds(id) {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR]
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            'SELECT work_order_workflow_id FROM work_order_workflow WHERE work_order_id = ? AND sponsor_id=?',
            [id, loggedInSponsor],
            async (_, res) => {
              try {
                const woWorkflowResponse = [];
                for (let i = 0; i < res.rows.length; i++) {
                  woWorkflowResponse.push(res.rows.item(i));
                }
                resolve(woWorkflowResponse);
              } catch (error) {
                reject(`Error processing results: ${error.message}`);
              }
            },
            (_, error) => {
              reject(`SQL error: ${error.message}`);
            },
          );
        },
        error => {
          reject(`Transaction error: ${error.message}`);
        },
        () => {
          // Transaction completed successfully if needed
        },
      );
    });
  } catch (error) {
    throw new Error(`Transaction failed: ${error.message}`);
  }
}

export async function deleteWorkflowsMissingFromServer(sono, serverWorkflowIds) {
  const serverIdSet = new Set((serverWorkflowIds || []).map(String));
  const localRows = await fetchBasicWorkflowIds(sono);

  const idsToDelete = localRows
    .map(row => row.work_order_workflow_id)
    .filter(id => Number.isFinite(Number(id)))
    .filter(id => !serverIdSet.has(String(id)));

  for (const id of idsToDelete) {

    await deleteAttachmentsBasedOnWorkOrderWorkflowId(id, workflowReferenceTypes().step).catch(error => {
      console.error('[WorkFlowRepository] deleteAttachmentsBasedOnWorkOrderWorkflowId cleanup failed:', error);
    });
    await deleteNotesBasedOnWorkOrderWorkflowId(id, workflowReferenceTypes().step, sono).catch(error => {
      console.error('[WorkFlowRepository] deleteNotesBasedOnWorkOrderWorkflowId cleanup failed:', error);
    });
    await deleteWorkOrderStepsBasedOnWorkOrderWorkflowId(id).catch(error => {
      console.error('[WorkFlowRepository] deleteWorkOrderStepsBasedOnWorkOrderWorkflowId cleanup failed:', error);
    });
    await deleteWorkorderWorkflowBasedOnId(id, 0, sono).catch(error => {
      console.error('[WorkFlowRepository] deleteWorkorderWorkflowBasedOnId cleanup failed:', error);
    });
    await deleteWorkorderWorkflowBasedOnIdTag(id).catch(error => {
      console.error('[WorkFlowRepository] deleteWorkorderWorkflowBasedOnIdTag cleanup failed:', error);
    });
    await deleteRecentViewOnWorkorderWFById(id).catch(error => {
      console.error('[WorkFlowRepository] deleteRecentViewOnWorkorderWFById cleanup failed:', error);
    });
  }

  return idsToDelete;
}

// Returns { childWfId (string) → parentWfId (string) } built from step choice_result.work_order_workflow_ids.
// Covers both online WFs (real numeric IDs) and offline WFs (UUID string IDs).
export async function fetchWorkflowChildMap(sono) {
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT wows.work_order_workflow_id AS parent_id, wows.choice_result
           FROM work_order_workflow_step wows
           WHERE wows.work_order_workflow_id IN (
             SELECT work_order_workflow_id FROM work_order_workflow
             WHERE work_order_id = ? AND sponsor_id = ?
           )
           AND wows.choice_result IS NOT NULL
           AND wows.choice_result NOT IN ('', 'null')`,
          [MathTruncStringHandler(sono), Number(loggedInSponsor)],
          (_, res) => {
            const map = {};
            for (let i = 0; i < res.rows.length; i++) {
              const row = res.rows.item(i);
              try {
                const cr = JSON.parse(row.choice_result);
                const childIds = cr?.work_order_workflow_ids || [];
                const parentId = String(row.parent_id);
                if (parentId && parentId !== '0') {
                  for (const childId of childIds) {
                    const cId = String(childId);
                    if (cId && cId !== '0') {
                      map[cId] = parentId;
                    }
                  }
                }
              } catch {}
            }
            resolve(map);
          },
          (_, error) => reject(error),
        );
      });
    });
  } catch {
    return {};
  }
}

export async function updateWorkflowResponseId(childWfId, parentWfId) {
  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE work_order_workflow SET response_workflow_id = ? WHERE work_order_workflow_id = ?',
          [MathTruncStringHandler(parentWfId), MathTruncStringHandler(childWfId)],
          (_, result) => resolve(result),
          (_, error) => reject(error),
        );
      });
    });
  } catch (error) {
    console.error('[WorkFlowRepository] updateWorkflowResponseId failed:', error);
  }
}

export const deleteWorkflowNoteByIdsInLocal = async (
  noteId,
  workOrderWorkflowId,
  workOrderStepId,
) => {
  return new Promise(async (resolve, reject) => {
    try {
      db.transaction(async tx => {
        tx.executeSql(
          'DELETE FROM note WHERE id = ? and workorder_workflow_id = ? and workorder_step_id = ?',
          [noteId, workOrderWorkflowId, workOrderStepId],
          async (_tx, results) => {
            if (results.rowsAffected > 0) {
              resolve(true);
            } else {
              resolve(false);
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

export const updateNoteByIdsInLocal = async (
  noteId,
  reference_id,
  reference_type,
  content, // new content to update
) => {
  return new Promise(async (resolve, reject) => {
    try {
      db.transaction(async tx => {
        tx.executeSql(
          'UPDATE note SET note = ? WHERE note_id = ? AND reference_type = ? AND reference_id = ?',
          [content, noteId, reference_type, reference_id],
          async (_tx, results) => {
            if (results.rowsAffected > 0) {
              resolve(true);
            } else {
              resolve(false);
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

//To find attach content faster

export const addNoteByIdsInLocal = async res => {
  return new Promise(async (resolve, reject) => {
    try {
      db.transaction(async txnotes => {
        // First check if the note_id already exists
        txnotes.executeSql(
          'SELECT * FROM note WHERE note_id = ?',
          [res?.id],
          (_tx, result) => {
            if (result.rows.length > 0) {
              // If note_id exists, update the existing note
              txnotes.executeSql(
                'UPDATE note SET work_order_id = ?, note = ?, title = ?, reference_type = ?, reference_id = ?, created_date = ? WHERE note_id = ?',
                [
                  res?.wrk_ord_nbr,
                  res?.content,
                  res?.title,
                  res?.reference_type
                    ? res?.reference_type
                    : workflowReferenceTypes().workflow,
                  res?.reference_id
                    ? res?.reference_id
                    : res?.workorder_step_id,
                  res?.date_created,
                  res?.id, // note_id to match the record being updated
                ],
                (_txupdate, updateresults) => {
                  if (updateresults.rowsAffected > 0) {
                    resolve(true);
                  } else {
                    resolve(false);
                  }
                },
                error => {
                  reject(error);
                },
              );
            } else {
              // If note_id doesn't exist, insert a new note
              txnotes.executeSql(
                'INSERT INTO note(note_id,work_order_id,note,title,reference_type,reference_id,created_date) VALUES (?,?,?,?,?,?,?)',
                [
                  res?.id,
                  res?.wrk_ord_nbr,
                  res?.content,
                  res?.title,
                  res?.reference_type
                    ? res?.reference_type
                    : workflowReferenceTypes().workflow,
                  res?.reference_id
                    ? res?.reference_id
                    : res?.workorder_step_id,
                  res?.date_created,
                ],
                (_txinsert, insertresults) => {
                  if (insertresults.rowsAffected > 0) {
                    resolve(true);
                  } else {
                    resolve(false);
                  }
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

export const getNoteCountBasedOnWorkOrderWorkflowId =
  async work_order_workflow_id => {
    try {
      const count = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT COUNT(*) AS count FROM note AS att INNER JOIN work_order_workflow_step AS step ON att.reference_id = step.work_order_workflow_step_id WHERE att.reference_type = ? AND step.work_order_workflow_id = ?',
            [workflowReferenceTypes().step, work_order_workflow_id],
            (_, resultSet) => resolve(resultSet.rows.item(0).count),

            (_, error) => reject(error),
          );
        });
      });

      return count;
    } catch (error) {
      throw error;
    }
  };

export const getAttachmentsCountBasedOnWorkOrderWorkflowId =
  async work_order_workflow_id => {
    try {
      const count = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT COUNT(*) AS count FROM attachment AS att INNER JOIN work_order_workflow_step AS step ON att.reference_id = step.work_order_workflow_step_id WHERE att.reference_type = ? AND step.work_order_workflow_id = ?',
            [workflowReferenceTypes().step, work_order_workflow_id],
            (_, resultSet) => resolve(resultSet.rows.item(0).count),

            (_, error) => reject(error),
          );
        });
      });

      return count;
    } catch (error) {
      throw error;
    }
  };

//Forcibily work_order_step helpers
export const getWorkOrderStepsBasedOnWorkflowId =
  async work_order_workflow_id => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT step_complete FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
          [work_order_workflow_id],
          (_, resultSet) => {
            const workOrderSteps = resultSet.rows.raw();
            if (workOrderSteps?.length === 0) {
              resolve(false);
            } else {
              const allStepsComplete = workOrderSteps.every(
                step =>
                  step?.step_complete === 1 || step?.step_complete === true,
              );
              resolve(allStepsComplete);
            }
          },
          (_, error) => reject(error),
        );
      });
    });
  };

export const updateAllStepCompleteAsOne = async work_order_workflow_id => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE work_order_workflow_step SET step_complete = 1 WHERE work_order_workflow_id = ?',
          [MathTruncStringHandler(work_order_workflow_id)],
          (_, resultSet) => {
            resolve(resultSet.rowsAffected > 0);
          },
          (_, error) => reject(error),
        );
      },
      error => reject(error),
      () => {},
    );
  });
};

export const getWorkOrderStepsBasedOnWorkflowId2 =
  async work_order_workflow_id => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
          [work_order_workflow_id],
          (_, resultSet) => {
            const workOrderSteps = resultSet.rows.raw();

            resolve(workOrderSteps);
          },
          (_, error) => reject(error),
        );
      });
    });
  };

export const updateStepComplete = async (work_order_step_id, flag, parent) => {
  const uuidNo = await generateUuiduuidv4();
  // const isConnected = await InternetConnectionCheck();

  workflowUpDateStep(0, work_order_step_id, flag ? 0 : 1, uuidNo, parent);

  return new Promise((resolve, reject) => {
    workflowDb(sqliteDb, parent).transaction(
      tx => {
        tx.executeSql(
          `UPDATE work_order_workflow_step SET step_complete = ${
            flag ? 0 : 1
          } WHERE work_order_workflow_step_id = ?`,
          [MathTruncStringHandler(work_order_step_id)],
          (_, resultSet) => {
            resolve(resultSet.rowsAffected > 0);
          },
          (_, error) => reject(error),
        );
      },
      error => reject(error),
      () => {},
    );
  });
};

// The contact tied to a "Create Contact" step; null clears it. Estimate steps
// have no contact_id column (the step-contact API is work order only), so they're skipped.
export const updateStepContactId = async (work_order_step_id, contactId, parent) => {
  if (isEstimateParent(parent)) return false;
  return new Promise((resolve, reject) => {
    workflowDb(sqliteDb, parent).transaction(
      tx => {
        tx.executeSql(
          'UPDATE work_order_workflow_step SET contact_id = ? WHERE work_order_workflow_step_id = ?',
          [contactId ? MathTruncStringHandler(contactId) : null, MathTruncStringHandler(work_order_step_id)],
          (_, resultSet) => {
            resolve(resultSet.rowsAffected > 0);
          },
          (_, error) => reject(error),
        );
      },
      error => reject(error),
      () => {},
    );
  });
};

export const getStepComplete = async (work_order_step_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `SELECT step_complete 
           FROM work_order_workflow_step 
           WHERE work_order_workflow_step_id = ?`,
          [MathTruncHandler(work_order_step_id)],
          (_, resultSet) => {
            if (resultSet.rows.length > 0) {
              resolve(resultSet.rows.item(0)?.step_complete);
            } else {
              resolve(null); // no row found
            }
          },
          (_, error) => {
            console.error('SQL error', error);
            reject(error);
          }
        );
      },
      error => {
        console.error('Transaction error', error);
        reject(error);
      }
    );
  });
};

export const updateWorkflowComplete = async (work_order_workflowid, internetConnection, parent) => {
  const uuidNo = await generateUuiduuidv4();

  if (internetConnection) {
    workflowUpDateStep(work_order_workflowid, 0, 1, uuidNo, parent);
  }

  return new Promise((resolve, reject) => {
    workflowDb(sqliteDb, parent).transaction(
      tx => {
        tx.executeSql(
          `UPDATE work_order_workflow_step SET step_complete = 1 WHERE work_order_workflow_id = ?`,
          [MathTruncStringHandler(work_order_workflowid)],
          async (_, stepResult) => {
            if (stepResult.rowsAffected > 0) {
              const workflowUpdated = await workflowCmpltStatus(
                work_order_workflowid,
                1,
                parent,
              );
              resolve(workflowUpdated);
            } else {
              resolve(false);
            }
          },
          (_, error) => reject(error),
        );
      },
      error => reject(error),
    );
  });
};

export const workflowCmpltStatus = async (work_order_workflowid, id, parent) => {
  try {
    return await new Promise((resolve, reject) => {
      workflowDb(sqliteDb, parent).transaction(
        tx => {
          tx.executeSql(
            `UPDATE work_order_workflow SET workflow_complete = ? WHERE work_order_workflow_id = ?`,
            [id, MathTruncStringHandler(work_order_workflowid)], // ✅ Use parameterized values to avoid SQL injection
            (_, resultSet) => {
              resolve(resultSet.rowsAffected > 0);
            },
            (_, error) => {
              reject(error);
              return false; // must return false to indicate failure
            },
          );
        },
        error => {
          reject(error);
        },
      );
    });
  } catch (err) {
    console.error('Caught exception in workflowCmpltStatus:>>>>', err);
    return false; // or handle fallback behavior
  }
};

export const updateStepCompleteOffline = async (data, parent) => {
  return new Promise((resolve, reject) => {
    workflowDb(sqliteDb, parent).transaction(
      tx => {
        if (data?.work_order_workflow_step_id) {
          tx.executeSql(
            `UPDATE work_order_workflow_step
             SET content_note = ?, step_complete = ?, choice_result = ? 
             WHERE work_order_workflow_step_id = ?`,
            [
              data?.content_note,
              data?.step_complete == 1 ? 1 : 0,
              JSON.stringify(data?.choice_result),
              data.work_order_workflow_step_id,
            ],
            (_, resultSet) => {},
            (_, error) => {},
          );
        } else {
        }
      },
      error => reject(error),
      () => {
        resolve(true); // Resolve after the transaction is complete
      },
    );
  });
};

export const getAllWorkOrderSteps = async work_order_workflow_id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        // Updated SQL query to retrieve all columns from 'work_order_step' table
        'SELECT * FROM work_order_workflow_step',
        [],
        (_, resultSet) => {
          // Extracting raw data from the result set
          const workOrderSteps = resultSet.rows.raw();
          // Resolving with the retrieved work order steps
          resolve(workOrderSteps);
        },
        (_, error) => reject(error),
      );
    });
  });
};

export const insertAndStepForWorkflow = async (
  workflow,
  workorder_workflow_id,
  user,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `
    INSERT INTO work_order_workflow_step 
    (work_order_workflow_step_id, work_order_id, workflow_step_id, content_note, attachment_id_list, created_by, modified_by, created_date, modified_date, sponsor_id,work_order_workflow_id, choice_result, step_complete,line_number)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)
`,
          [
            workflow.work_order_step_id,
            workflow.work_order_id,
            workflow.workflow_step_id,
            '',
            workflow.step_attachments,
            user,
            user,
            workflow.created_date,
            workflow.modified_date,
            workflow.sponsor_id,
            workorder_workflow_id,
            null, // choice_result placeholder
            0, // step_complete placeholder for the new record
            0,
          ],
          (_, resultSetInsert) => {
            if (resultSetInsert.rowsAffected > 0) {
              resolve(true);
            } else {
              resolve(false);
            }
          },
          (_, errorInsert) => reject(errorInsert),
        );
      },
      error => reject(error),
      () => {},
    );
  });
};

// export const getRequiredCompletedWorkflowStepsCount = (
//   sono,
//   step_complete,
//   step_required,
// ) => {
//   return new Promise((resolve, reject) => {
//     db.transaction(function (tx) {
//       tx.executeSql(
//         'SELECT COUNT(*) AS count FROM work_order_workflow_step wostep INNER JOIN workflow_step step ON wostep.workflow_step_id = step.workflow_step_id INNER JOIN work_order_workflow woflow ON woflow.work_order_workflow_id=wostep.work_order_workflow_id WHERE  wostep.work_order_id=? AND wostep.step_complete=? AND step.step_required=?',
//         [sono, step_complete, step_required], // Assuming 0 represents incomplete step
//         (_tx, RES) => {
//           const count = RES.rows.item(0).count;

//           resolve(count); // Resolve the promise with the count
//         },
//         (_tx, error) => {
//           reject(error); // Reject the promise if there's an error
//         },
//       );
//     });
//   });
// };
export const getRequiredCompletedWorkflowStepsCount = (
  sono,
  stepComplete,
  stepRequired,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      const baseQuery = `
        SELECT attribute, step_complete
        FROM work_order_workflow_step
        WHERE work_order_id = ?
      `;

      const params = [MathTruncStringHandler(sono)];

      tx.executeSql(
        baseQuery,
        params,
        (_tx, res) => {
          let count = 0;

          const stepCompleteBool = !!stepComplete;
          const stepRequiredBool = !!stepRequired;

          for (let i = 0; i < res.rows.length; i++) {
            const row = res.rows.item(i);

            // Normalize step_complete (treat null as false)
            let stepCompleteVal = row.step_complete;
            let stepCompleteBoolFromDB;
            if (stepCompleteVal === null || stepCompleteVal === undefined) {
              stepCompleteBoolFromDB = false;
            } else if (typeof stepCompleteVal === 'number') {
              stepCompleteBoolFromDB = stepCompleteVal === 1;
            } else if (typeof stepCompleteVal === 'string') {
              stepCompleteBoolFromDB =
                stepCompleteVal.toLowerCase() === 'true' ||
                stepCompleteVal === '1';
            } else {
              stepCompleteBoolFromDB = Boolean(stepCompleteVal);
            }

            if (stepCompleteBoolFromDB === stepCompleteBool) {
              try {
                const attrArray = JSON.parse(row.attribute);

                if (
                  Array.isArray(attrArray) &&
                  attrArray.some(
                    obj =>
                      obj.step_required === stepRequiredBool ||
                      obj.note_required === stepRequiredBool ||
                      obj.image_required === stepRequiredBool,
                  )
                ) {
                  count++;
                }
              } catch (error) {
                console.warn('[WorkFlowRepository] Skipping step row with invalid attribute JSON:', error);
                // Invalid JSON — ignore this row
              }
            }
          }
          resolve(count);
        },
        (_tx, err) => reject(err),
      );
    });
  });
};

// export const getRequiredNonCompletedWorkflowStepsCount = (
//   sono,
//   work_order_workflow_id,
//   stepChoice,
//   steprequired,
// ) => {
//   return new Promise((resolve, reject) => {
//     db.transaction(function (tx) {
//       tx.executeSql(
//         'SELECT COUNT(*) as count FROM work_order_workflow_step wostep inner join workflow_step step on wostep.workflow_step_id = step.workflow_step_id WHERE wostep.work_order_id=? AND wostep.work_order_workflow_id=? and wostep.step_complete=? and step.step_required=?',
//         [sono, work_order_workflow_id, stepChoice, steprequired],
//         async (_tx, RES) => {
//           const count = RES.rows.item(0).count;

//           let rec = await getRequiredNonCompletedWorkflowSteps(
//             sono,
//             work_order_workflow_id,
//             stepChoice,
//             steprequired,
//           );

//           resolve(count); // Resolve the promise with the count
//         },
//         (_tx, error) => {
//           reject(error); // Reject the promise if there's an error
//         },
//       );
//     });
//   });
// };
export const getRequiredNonCompletedWorkflowStepsCount = (
  sono,
  work_order_workflow_id,
  stepComplete,
  stepRequired, // boolean or 0/1
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      const baseQuery = `
        SELECT attribute, step_complete
        FROM work_order_workflow_step
        WHERE work_order_id = ?
          AND work_order_workflow_id = ?
      `;

      const params = [
        MathTruncStringHandler(sono),
        MathTruncStringHandler(work_order_workflow_id),
      ];

      tx.executeSql(
        baseQuery,
        params,
        (_tx, res) => {
          let count = 0;

          const stepCompleteBool = !!stepComplete;
          const stepRequiredBool = !!stepRequired;

          for (let i = 0; i < res.rows.length; i++) {
            const row = res.rows.item(i);

            // Normalize step_complete (treat null as false)
            let stepCompleteVal = row.step_complete;
            let stepCompleteBoolFromDB;
            if (stepCompleteVal === null || stepCompleteVal === undefined) {
              stepCompleteBoolFromDB = false;
            } else if (typeof stepCompleteVal === 'number') {
              stepCompleteBoolFromDB = stepCompleteVal === 1;
            } else if (typeof stepCompleteVal === 'string') {
              stepCompleteBoolFromDB =
                stepCompleteVal.toLowerCase() === 'true' ||
                stepCompleteVal === '1';
            } else {
              stepCompleteBoolFromDB = Boolean(stepCompleteVal);
            }

            // If step_complete matches our input
            if (stepCompleteBoolFromDB === stepCompleteBool) {
              try {
                const attrArray = JSON.parse(row.attribute);
                if (
                  Array.isArray(attrArray) &&
                  attrArray.some(
                    obj =>
                      obj.step_required === stepRequiredBool ||
                      obj.note_required === stepRequiredBool ||
                      obj.image_required === stepRequiredBool,
                  )
                ) {
                  count++;
                }
              } catch (error) {
                console.warn('[WorkFlowRepository] Skipping step row with invalid attribute JSON:', error);
                // invalid JSON — ignore this row
              }
            }
          }

          resolve(count);
        },
        (_tx, err) => reject(err),
      );
    });
  });
};

// export const getRequiredNonCompletedWorkflowSteps = (
//   sono,
//   work_order_workflow_id,
//   stepChoice,
//   steprequired,
// ) => {
//   return new Promise((resolve, reject) => {
//     db.transaction(function (tx) {
//       tx.executeSql(
//         'SELECT wostep.*, step.* FROM work_order_workflow_step wostep INNER JOIN workflow_step step ON wostep.workflow_step_id = step.workflow_step_id WHERE wostep.work_order_id=? AND wostep.work_order_workflow_id=? AND wostep.step_complete=? AND step.step_required=?',
//         [sono, work_order_workflow_id, stepChoice, steprequired],
//         (_tx, RES) => {
//           const records = [];
//           for (let i = 0; i < RES.rows.length; i++) {
//             records.push(RES.rows.item(i));
//           }

//           resolve(records); // Resolve the promise with the records
//         },
//         (_tx, error) => {
//           reject(error); // Reject the promise if there's an error
//         },
//       );
//     });
//   });
// };
export const getWorkflowNamesWithIncompleteSteps = (sono, stepRequired) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT wows.work_order_workflow_id, wows.attribute, wows.step_complete, wow.label_workflow
         FROM work_order_workflow_step wows
         INNER JOIN work_order_workflow wow ON wow.work_order_workflow_id = wows.work_order_workflow_id
         WHERE wows.work_order_id = ?`,
        [MathTruncStringHandler(sono)],
        (_tx, res) => {
          const stepRequiredBool = !!stepRequired;
          const seen = new Set();
          const workflows = [];

          for (let i = 0; i < res.rows.length; i++) {
            const row = res.rows.item(i);

            const stepCompleteVal = row.step_complete;
            let isIncomplete;
            if (stepCompleteVal === null || stepCompleteVal === undefined) {
              isIncomplete = true;
            } else if (typeof stepCompleteVal === 'number') {
              isIncomplete = stepCompleteVal !== 1;
            } else if (typeof stepCompleteVal === 'string') {
              isIncomplete =
                stepCompleteVal.toLowerCase() !== 'true' &&
                stepCompleteVal !== '1';
            } else {
              isIncomplete = !Boolean(stepCompleteVal);
            }

            if (!isIncomplete) continue;
            if (seen.has(row.work_order_workflow_id)) continue;

            try {
              const attrArray = JSON.parse(row.attribute || '[]');
              if (
                Array.isArray(attrArray) &&
                attrArray.some(
                  obj =>
                    obj.step_required === stepRequiredBool ||
                    obj.note_required === stepRequiredBool ||
                    obj.image_required === stepRequiredBool,
                )
              ) {
                seen.add(row.work_order_workflow_id);
                workflows.push({
                  work_order_workflow_id: row.work_order_workflow_id,
                  label: row.label_workflow,
                });
              }
            } catch (error) {
              console.warn('[WorkFlowRepository] Skipping workflow row with invalid attribute JSON:', error);
              // invalid JSON — skip row
            }
          }

          resolve(workflows);
        },
        (_tx, err) => reject(err),
      );
    });
  });
};

export const getRequiredNonCompletedWorkflowSteps = (
  sono,
  work_order_workflow_id,
  stepChoice,
  stepRequired,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(function (tx) {
      tx.executeSql(
        `
        SELECT wostep.*
        FROM work_order_workflow_step wostep
        WHERE wostep.work_order_id = ?
          AND wostep.work_order_workflow_id = ?
          AND wostep.step_complete = ?
          AND EXISTS (
            SELECT 1
            FROM json_each(wostep.attribute)
            WHERE json_each.value ->> 'step_required' = ?
          )
        `,
        [
          MathTruncStringHandler(sono),
          MathTruncStringHandler(work_order_workflow_id),
          stepChoice,
          stepRequired.toString(),
        ],
        (_tx, res) => {
          const records = [];
          for (let i = 0; i < res.rows.length; i++) {
            records.push(res.rows.item(i));
          }

          resolve(records);
        },
        (_tx, error) => {
          reject(error);
        },
      );
    });
  });
};

export const updateWorkflowNote = async (workOrderId, woWorkflowId, note, hasWoWfId, parent) => {
  if (isEstimateParent(parent)) {
    return saveEstimateWorkflow({ workflowId: woWorkflowId, note });
  }
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const requestPath = '/workorder_workflow/upDateWorkflowNote';
    const requestUrl = Environment.ninePackUrl + requestPath;
    const requestBody = {
      workOrderId: MathTruncStringHandler(workOrderId),
      woWorkflowId: MathTruncStringHandler(woWorkflowId),
      note: note,
    };
    const uuid = await generateUuidV32();
    const transaction_object = {
      table_name: tableName?.work_order_workflow_note,
      transaction_type: transactionType.TYPE_ADD,
      server_sync: false,
      client_id: uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(requestBody),
      priority: priorityValc(transactionType.TYPE_ADD),
    }
    if (isConnected) {
      const res = await ninePackApi.post(requestPath, requestBody)
        .then(resp => {
          const response = resp.data;
          if (response?.success) {
            insertTransactionFromObject(
              {
                ...transaction_object,
                server_sync: true,
                server_id: woWorkflowId,
              },
              null
            );
          } else {
            insertTransactionFromObject(transaction_object, null);
          }
          return response;
        })
        .catch(err => {
          // A non-2xx response now rejects here too (axios throws on non-2xx,
          // unlike the old fetch-based call) - it must still queue the
          // transaction for retry, same as the falsy-success branch above,
          // or the note update is silently lost instead of retried.
          insertTransactionFromObject(transaction_object, null);
          throw err;
        });
      return res;
    } else {
      if (hasWoWfId) {
        insertTransactionFromObject(transaction_object, null);
      }
      return {};
    }
  } catch (error) {
    throw error;
  }
};
export function editNotesByWorkOrderWorkflowIdAtWorkflowLevel(
  workOrderWorkflowId,
  newNotes,
  sono,
  parent,
) {
  return new Promise((resolve, reject) => {
    workflowDb(sqliteDb, parent).transaction(
      tx => {
        tx.executeSql(
          'UPDATE work_order_workflow SET note=? WHERE work_order_workflow_id=?',
          [newNotes, workOrderWorkflowId],
          (_, res) => {
            resolve(res);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
    );
  });
}

export const insertAttachmentIfNeeded = async attachment => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `
            INSERT INTO attachment 
            (work_order_id, path_url, original_path_url, type, file_name, file_type, reference_type, reference_id, uuid_id,created_date)
            SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?,?
            WHERE NOT EXISTS (
              SELECT 1 FROM attachment 
              WHERE work_order_id = ? 
              AND reference_id = ? 
              AND reference_type = ? 
              AND filename = ?
            )
          `,
          [
            attachment?.work_order_id,
            attachment?.file_path,
            attachment?.original_file_path,
            attachment?.file_type,
            attachment?.filename,
            attachment?.file_type,
            attachment?.reference_type,
            attachment?.reference_id,
            attachment?.uuid,
            attachment?.created_date,
            attachment?.work_order_id,
            attachment?.reference_id,
            attachment?.reference_type,
            attachment?.filename,
          ],
          (_, resultSetInsert) => {
            if (resultSetInsert.rowsAffected > 0) {
              resolve(true);
            } else {
              resolve(false);
            }
          },
          (_, errorInsert) => reject(errorInsert),
        );
      },
      error => reject(error),
      () => {},
    );
  });
};

export const checkStepCompletion = async workOrderId => {
  try {
    const totalCount = await getCount(workOrderId, false); // Count all steps
    const completeCount = await getCount(workOrderId, true); // Count completed steps
    return totalCount === completeCount; // Return true if counts are the same
  } catch (error) {
    return false;
  }
};

const getCount = async (workOrderId, stepComplete) => {
  return await new Promise((resolve, reject) => {
    db.transaction(tx => {
      let sqlQuery =
        'SELECT COUNT(*) AS count FROM work_order_workflow_step WHERE work_order_id = ?';
      let params = [workOrderId];

      // If stepComplete is true, add the condition to count only completed steps
      if (stepComplete) {
        sqlQuery += ' AND step_complete = ?';
        params.push(1);
      }

      tx.executeSql(
        sqlQuery,
        params,
        (tx2, results) => {
          const count = results.rows.item(0).count;
          resolve(count);
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const getLabelWorkflowsByEquipmentId = (equipmentId, parent) => {
  return new Promise((resolve, reject) => {
    workflowDb(sqliteDb, parent).transaction(tx => {
      tx.executeSql(
        'SELECT work_order_id, label_workflow FROM work_order_workflow WHERE equipment_id = ?',
        [MathTruncStringHandler(equipmentId)],
        (_, results) => {
          const map = {};
          for (let i = 0; i < results.rows.length; i++) {
            const row = results.rows.item(i);
            if (row.label_workflow) {
              map[String(row.work_order_id)] = row.label_workflow;
            }
          }
          resolve(map);
        },
        (_, error) => reject(error),
      );
    });
  });
};

export const deleteAttachmentsBasedOnWorkOrderWorkflowId = async (
  work_order_workflow_id,
  reference_type,
) => {
  try {
    const affectedAttachments = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT id, file_type, path_url FROM attachment
           WHERE reference_id IN (
             SELECT work_order_workflow_step_id FROM work_order_workflow_step
             WHERE work_order_workflow_id = ?
           )
           AND reference_type = ?`,
          [MathTruncStringHandler(work_order_workflow_id), reference_type],
          (_, { rows }) => resolve(rows.raw()),
          (_, error) => reject(error),
        );
      });
    });

    if (affectedAttachments.length > 0) {
      const isConnected = await NetInfo.fetch().then(state => state.isConnected);
      deleteAttachmentsFromServer(affectedAttachments, isConnected);
    }

    const result = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        // First, delete from attachment_link based on attachment_id
        tx.executeSql(
          // The second IN catches links of offline attachments, whose attachment_id
          // is the same UUID text as attachment.id and never equals the integer CAST.
          `DELETE FROM attachment_link 
 WHERE attachment_id IN (
   SELECT CAST(id AS INTEGER) FROM attachment 
   WHERE reference_id IN (
     SELECT work_order_workflow_step_id FROM work_order_workflow_step 
     WHERE work_order_workflow_id = ?
   ) 
   AND reference_type = ?
 )
 OR attachment_id IN (
   SELECT id FROM attachment 
   WHERE reference_id IN (
     SELECT work_order_workflow_step_id FROM work_order_workflow_step 
     WHERE work_order_workflow_id = ?
   ) 
   AND reference_type = ?
 )`,
          [
            MathTruncStringHandler(work_order_workflow_id), reference_type,
            MathTruncStringHandler(work_order_workflow_id), reference_type,
          ],
          (_, linkResultSet) => {
            // Then, delete from attachment
            tx.executeSql(
              `DELETE FROM attachment 
               WHERE reference_id IN (
                 SELECT work_order_workflow_step_id FROM work_order_workflow_step 
                 WHERE work_order_workflow_id = ?
               ) 
               AND reference_type = ?`,
              [MathTruncStringHandler(work_order_workflow_id), reference_type], 
              (_, attachmentResultSet) => {
                // Mark any pending attachment transactions as server_sync = 1
                // if their transaction_data.reference_id matches a step being deleted
                tx.executeSql(
                  `UPDATE Transactions
                   SET server_sync = 1
                   WHERE server_sync = 0
                   AND table_name = 'attachment'
                   AND (
                     CAST(json_extract(transaction_data, '$.reference_id') AS INTEGER)
                       IN (SELECT work_order_workflow_step_id FROM work_order_workflow_step WHERE work_order_workflow_id = ?)
                     OR CAST(json_extract(transaction_data, '$.reference_id') AS TEXT)
                       IN (SELECT CAST(work_order_workflow_step_id AS TEXT) FROM work_order_workflow_step WHERE work_order_workflow_id = ?)
                   )`,
                  [MathTruncStringHandler(work_order_workflow_id), MathTruncStringHandler(work_order_workflow_id)],
                  (_, syncResultSet) =>
                    resolve({
                      attachmentLinkRowsAffected: linkResultSet.rowsAffected,
                      attachmentRowsAffected: attachmentResultSet.rowsAffected,
                    }),
                  (_, error) => reject(error),
                );
              },
              (_, error) => reject(error),
            );
          },
          (_, error) => reject(error),
        );
      });
    });

    return result;
  } catch (error) {
    throw error;
  }
};
export const deleteNotesBasedOnWorkOrderWorkflowId = async (
  work_order_workflow_id,
  reference_type,
  workOrderId,
) => {
  try {
    // Step 1: fetch notes before deleting
    const notes = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM note WHERE reference_id IN (SELECT work_order_workflow_step_id FROM work_order_workflow_step WHERE work_order_workflow_id = ?) AND reference_type = ?',
          [MathTruncStringHandler(work_order_workflow_id), reference_type],
          (_, { rows }) => {
            const result = [];
            for (let i = 0; i < rows.length; i++) {
              result.push(rows.item(i));
            }
            resolve(result);
          },
          (_, error) => reject(error),
        );
      });
    });

    // Step 2: for each note that has a type, remove from work_order column
    const columnMap = {
      'Wo Comment': 'description',
      'Work Comment': 'work_comment',
      'Bill Comment': 'bill_comment',
    };

    for (const note of notes) {
      if (note?.type && columnMap[note?.type] && note?.sub_reference_id) {
        await updateWoColumnsBasedOnNoteDelete(note, workOrderId);
      }
    }

    // Step 3: now delete the notes
    const affectedRows = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM note WHERE reference_id IN (SELECT work_order_workflow_step_id FROM work_order_workflow_step WHERE work_order_workflow_id = ?) AND reference_type = ?',
          [MathTruncStringHandler(work_order_workflow_id), reference_type],
          (_, resultSet) => resolve(resultSet.rowsAffected),
          (_, error) => reject(error),
        );
      });
    });

    return affectedRows;
  } catch (error) {
    throw error;
  }
};

export const deleteWorkOrderStepsBasedOnWorkOrderWorkflowId =
  async work_order_workflow_id => {
    try {
      const affectedRows = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            'DELETE FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
            [MathTruncStringHandler(work_order_workflow_id)],
            (_, resultSet) => resolve(resultSet.rowsAffected),
            (_, error) => reject(error),
          );
        });
      });

      return affectedRows;
    } catch (error) {
      throw error;
    }
  };

  export const deleteAttachmentsBasedOnStepIds = async (stepIds, reference_type) => {
  if (!stepIds || stepIds.length === 0) { return; }
  console.log(stepIds, reference_type, 'stepIds, reference_typestepIds, reference_typestepIds, reference_type')
  const cleanIds = stepIds.map(id => MathTruncHandler(id)).filter(Boolean);
  if (cleanIds.length === 0) { return; }
  const ph = cleanIds.map(() => '?').join(',');

  const affectedAttachments = await new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT id, file_type, path_url FROM attachment WHERE reference_id IN (${ph}) AND reference_type = ?`,
        [...cleanIds, reference_type],
        (_, { rows }) => resolve(rows.raw()),
        (_, e) => reject(e),
      );
    });
  });

  if (affectedAttachments.length > 0) {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    deleteAttachmentsFromServer(affectedAttachments, isConnected);
  }

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        // Second IN: offline attachments' links hold the UUID text, not an integer.
        `DELETE FROM attachment_link WHERE attachment_id IN (
           SELECT CAST(id AS INTEGER) FROM attachment
           WHERE reference_id IN (${ph}) AND reference_type = ?
         ) OR attachment_id IN (
           SELECT id FROM attachment
           WHERE reference_id IN (${ph}) AND reference_type = ?
         )`,
        [...cleanIds, reference_type, ...cleanIds, reference_type],
        () => {
          tx.executeSql(
            `DELETE FROM attachment WHERE reference_id IN (${ph}) AND reference_type = ?`,
            [...cleanIds, reference_type],
            () => {
              tx.executeSql(
                // The text IN covers offline step ids (UUIDs), which the integer
                // CAST reduces to their leading digits and so never matches.
                `UPDATE Transactions SET server_sync = 1
                 WHERE server_sync = 0 AND table_name = 'attachment'
                 AND (
                   CAST(json_extract(transaction_data, '$.reference_id') AS INTEGER) IN (${ph})
                   OR CAST(json_extract(transaction_data, '$.reference_id') AS TEXT) IN (${ph})
                 )`,
                [...cleanIds, ...cleanIds.map(String)],
                (_, r) => resolve(r.rowsAffected),
                (_, e) => reject(e),
              );
            },
            (_, e) => reject(e),
          );
        },
        (_, e) => reject(e),
      );
    });
  });
};
 
// Delete notes for a set of step IDs directly — mirrors deleteNotesBasedOnWorkOrderWorkflowId.
export const deleteNotesBasedOnStepIds = async (stepIds, reference_type, workOrderId) => {
  if (!stepIds || stepIds.length === 0) { return; }
  const cleanIds = stepIds.map(id => MathTruncHandler(id)).filter(Boolean);
  if (cleanIds.length === 0) { return; }
  const ph = cleanIds.map(() => '?').join(',');
 
  const notes = await new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM note WHERE reference_id IN (${ph}) AND reference_type = ?`,
        [...cleanIds, reference_type],
        (_, { rows }) => {
          const result = [];
          for (let i = 0; i < rows.length; i++) { result.push(rows.item(i)); }
          resolve(result);
        },
        (_, e) => reject(e),
      );
    });
  });
 
  const columnMap = { 'Wo Comment': 'description', 'Work Comment': 'work_comment', 'Bill Comment': 'bill_comment' };
  for (const note of notes) {
    if (note?.type && columnMap[note?.type] && note?.sub_reference_id) {
      await updateWoColumnsBasedOnNoteDelete(note, workOrderId);
    }
  }
 
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM note WHERE reference_id IN (${ph}) AND reference_type = ?`,
        [...cleanIds, reference_type],
        (_, resultSet) => resolve(resultSet.rowsAffected),
        (_, e) => reject(e),
      );
    });
  });
};
 
const selectStepRows = (sql, params) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(sql, params, (_, { rows }) => resolve(rows.raw()), (_, e) => reject(e));
    });
  });

const wostepsidsOf = row => {
  try {
    const ids = JSON.parse(row?.choice_result || '{}')?.wostepsids;
    return Array.isArray(ids) ? ids.map(String) : [];
  } catch {
    return [];
  }
};


export const getNestedStepIdsOutsideWorkflow = async (work_order_workflow_id) => {
  const wfId = String(MathTruncStringHandler(work_order_workflow_id));
  const rootRows = await selectStepRows(
    'SELECT work_order_workflow_step_id, choice_result FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
    [MathTruncStringHandler(work_order_workflow_id)],
  );

  const seen = new Set(rootRows.map(r => String(r.work_order_workflow_step_id)));
  const outside = [];
  let queue = rootRows.flatMap(wostepsidsOf).filter(id => !seen.has(id));

  while (queue.length > 0) {
    queue.forEach(id => seen.add(id));
    const ph = queue.map(() => '?').join(',');
    const rows = await selectStepRows(
      `SELECT work_order_workflow_step_id, work_order_workflow_id, choice_result
       FROM work_order_workflow_step WHERE work_order_workflow_step_id IN (${ph})`,
      queue.map(id => MathTruncStringHandler(id)),
    );
    const next = [];
    for (const row of rows) {
      if (String(row.work_order_workflow_id) !== wfId) {
        outside.push(String(row.work_order_workflow_step_id));
      }
      for (const id of wostepsidsOf(row)) {
        if (!seen.has(id)) { next.push(id); }
      }
    }
    queue = [...new Set(next)];
  }

  return outside;
};

export const deleteWorkOrderStepsByIds = async (stepIds) => {
  if (!stepIds || stepIds.length === 0) { return; }
  const cleanIds = stepIds.map(id => MathTruncHandler(id)).filter(Boolean);
  if (cleanIds.length === 0) { return; }
  const ph = cleanIds.map(() => '?').join(',');
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM work_order_workflow_step WHERE work_order_workflow_step_id IN (${ph})`,
        cleanIds,
        (_, resultSet) => resolve(resultSet.rowsAffected),
        (_, e) => reject(e),
      );
    });
  });
};

export const resetWorkOrderStepsByIds = async (stepIds) => {
  if (!stepIds || stepIds.length === 0) { return; }
  const cleanIds = stepIds.map(id => MathTruncHandler(id)).filter(Boolean);
  if (cleanIds.length === 0) { return; }
  const ph = cleanIds.map(() => '?').join(',');
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE work_order_workflow_step
         SET choice_result = NULL, content_note = NULL, step_complete = 0, attachment_id_list = NULL
         WHERE work_order_workflow_step_id IN (${ph})`,
        cleanIds,
        (_, resultSet) => resolve(resultSet.rowsAffected),
        (_, e) => reject(e),
      );
    });
  });
};