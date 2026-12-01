import sqliteDb from '../../sqlDatabase/SqliteMainDb';
import {isEstimateParent, workflowDb, workflowPermission, workflowReferenceTypes} from '../../screens/workflow/WorkflowParent';
import {allowedWorkflowIdsFor, parseTeamIds, shouldFilterByTeam, shouldMarkViewOnly, viewOnlyWorkflowIdsFor, withoutViewOnlyWorkflows} from '../../screens/workflow/workflowTeamFilter';
import {getRolePermission} from '../../utils/rolePermissions';
import {useLoginDetailsStore} from '../../store/globalStore';
import Strings from '../../utils/Strings';

// Workflow tables follow the active Workflows screen (work order or estimate);
// functions that background code calls take a parent and use workflowDb(sqliteDb, parent).
const db = workflowDb(sqliteDb);
import {
  getSpecificWorkFlowsAsync,
  getwoWorkflowSummary,
  getwoWorkflowStepSummary,
  parseList,
  sameId,
} from '../../services/WorkFlowService';
import {notesTagsTypes} from '../../utils/constants';
import {deleteWorkflowEquipFun} from '../../screens/equipment/workflows/workflowEquipUtils';
import {MathTruncHandler, MathTruncStringHandler} from '../../components/MathTruncHandler';
import useWorkflowDataStore from '../../screens/workflow/WorkflowStore/stores/WorkflowDataStore';

const hasKey = (item, key) => !!item && Object.prototype.hasOwnProperty.call(item, key);

/**
 * The work_Flows.workflow_team_id_list value for a workflow item. The login download calls the
 * list workflow_team_id_list; a socket push carries the raw row, where it is team_id_list. A null
 * list from the server means "no teams" and is saved as []. An item carrying neither key (an AI
 * workflow added from the picker) gives NULL, which never overwrites a saved list (COALESCE below).
 */
const teamListColumnValue = item => {
  if (hasKey(item, 'workflow_team_id_list')) return JSON.stringify(item.workflow_team_id_list || []);
  if (hasKey(item, 'team_id_list')) return JSON.stringify(item.team_id_list || []);
  return [];
};

export const insertWorkFlowlistFn = async (workflows) => {
  let workflowRes = {};

  if (workflows === undefined) {
    workflowRes = await getSpecificWorkFlowsAsync();
  } else {
    workflowRes = {
      data: {
        workflow: workflows,
      },
    };
  }
  const items = workflowRes?.data?.workflow || [];
  if (!items.length) {
  
    return;
  }



  // Format all items
  const formattedItems = items.map(item => ({
    workflow_id: item?.workflow_id ?? 0,
    sponsor_id: item?.sponsor_id ?? 0,
    workflow_name: item?.workflow_name ?? '',
    local_id: 0,
    server_id: 0,
    note: item?.note ?? '',
    workflow_team_id_list: teamListColumnValue(item),
  }));

  const columns = ['workflow_id', 'sponsor_id', 'workflow_name', 'local_id', 'server_id', 'note', 'workflow_team_id_list'];

  // Build placeholders and params
  const placeholders = formattedItems.map(() => `(${columns.map(() => '?').join(', ')})`).join(', ');
  const params = formattedItems.flatMap(item => columns.map(col => item[col]));

  // Single transaction / single executeSql
  db.transaction(
    tx => {
      tx.executeSql(
        `INSERT INTO work_Flows (${columns.join(', ')})
          VALUES ${placeholders}
          ON CONFLICT(workflow_id) DO UPDATE SET
            workflow_name = excluded.workflow_name,
            note = excluded.note,
            workflow_team_id_list = COALESCE(excluded.workflow_team_id_list, work_Flows.workflow_team_id_list)`,
        params
      );
    },
    error => console.error('❌ Batch UPSERT work_Flows failed:', error.message),
    () => {}
  );
};

const selectRows = (sql, params) =>
  new Promise(resolve => {
    sqliteDb.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_, results) => resolve(results.rows.raw()),
        (_, error) => {
          console.error('Team workflow filter read failed:', error);
          resolve([]);
          return false;
        },
      );
    });
  });

/**
 * Workflow ids the logged-in user may pick, or null when the list is not narrowed.
 * Narrowed only when the role has workflows.teamWorkflowsOnlyWork on and
 * workflows.viewTeamWorkflowsOnly off, and the user (user.teams) belongs to a team;
 * then a workflow is allowed only if its workflow_team_id_list shares one of those teams.
 */
export const getAllowedWorkflowIds = async parent => {
  const teamWorkflowsOnlyWork = getRolePermission(workflowPermission('teamWorkflowsOnlyWork', parent));
  const viewTeamWorkflowsOnly = getRolePermission(workflowPermission('viewTeamWorkflowsOnly', parent));
  console.log(teamWorkflowsOnlyWork,viewTeamWorkflowsOnly,'yugfygeyfhgeyh')
  if (teamWorkflowsOnlyWork !== true || viewTeamWorkflowsOnly === true) return null;

  const loginState = useLoginDetailsStore.getState();
  const userRows = await selectRows('SELECT teams FROM user WHERE user_id = ?', [
    Number(loginState?.[Strings.USER_ID]),
  ]);
  const userTeamIds = parseTeamIds(userRows[0]?.teams);
  if (!shouldFilterByTeam({teamWorkflowsOnlyWork, viewTeamWorkflowsOnly, userTeamIds})) return null;

  const workflowRows = await selectRows(
    'SELECT workflow_id, workflow_team_id_list FROM work_Flows WHERE sponsor_id = ?',
    [loginState?.[Strings.SPONSOR]],
  );
  return allowedWorkflowIdsFor(workflowRows, userTeamIds);
};

/**
 * Workflow ids that are view-only on a work order for the logged-in user, or null when none are.
 * View-only = either workflows.teamWorkflowsOnlyWork or workflows.viewTeamWorkflowsOnly is on, the
 * user (user.teams) belongs to a team, and the workflow's workflow_team_id_list shares none of them.
 * The same for whoever added the workflow. View-only workflows can't be worked and are left out
 * of the incomplete / required workflow checks.
 */
export const getViewOnlyWorkflowIds = async parent => {
  const teamWorkflowsOnlyWork = getRolePermission(workflowPermission('teamWorkflowsOnlyWork', parent));
  const viewTeamWorkflowsOnly = getRolePermission(workflowPermission('viewTeamWorkflowsOnly', parent));
  if (!teamWorkflowsOnlyWork && !viewTeamWorkflowsOnly) return null;

  const loginState = useLoginDetailsStore.getState();
  const userRows = await selectRows('SELECT teams FROM user WHERE user_id = ?', [
    Number(loginState?.[Strings.USER_ID]),
  ]);
  const userTeamIds = parseTeamIds(userRows[0]?.teams);
  if (!shouldMarkViewOnly({teamWorkflowsOnlyWork, viewTeamWorkflowsOnly, userTeamIds})) return null;

  const workflowRows = await selectRows(
    'SELECT workflow_id, workflow_team_id_list FROM work_Flows WHERE sponsor_id = ?',
    [loginState?.[Strings.SPONSOR]],
  );
  const ids = viewOnlyWorkflowIdsFor(workflowRows, userTeamIds);
  return ids.size > 0 ? ids : null;
};

/** The work order workflows without the view-only ones, for the incomplete / required checks. */
export const excludeViewOnlyWorkflows = async (workflows, parent) => {
  try {
    return withoutViewOnlyWorkflows(workflows, await getViewOnlyWorkflowIds(parent));
  } catch (error) {
    console.error('excludeViewOnlyWorkflows failed:', error);
    return workflows;
  }
};

export const bulkUpdateUsers = async (ln_nmbrs, parent) => {
  try {
    await workflowDb(sqliteDb, parent).transaction(tx => {
      ln_nmbrs.forEach(user => {
        const {work_order_workflow_id, line_number} = user;
        tx.executeSql(
          'UPDATE work_order_workflow SET line_number = ? WHERE work_order_workflow_id = ?',
          [line_number, work_order_workflow_id],
          (tx, result) => {},
          (tx, error) => {},
        );
      });
    });
  } catch (error) {}
};

export const insertWorkorderWorkflows = async () => {
  const woWorkflowsSummary = await getwoWorkflowSummary();
  const workflowSummaryPromises = woWorkflowsSummary.data.woWorkflowSummary.map(
    async (item, index) => {
      return new Promise(async (resolve, reject) => {
        try {
          db.transaction(async tx => {
            tx.executeSql(
              'SELECT * FROM work_order_workflow where work_order_workflow_id=?',
              [Number(item.work_order_workflow_id)],
              (innertx, results) => {
                if (results.rows.length === 0) {
                  tx.executeSql(
                    'INSERT INTO work_order_workflow(workflow_id,work_order_workflow_id, work_order_id, sponsor_id, label_workflow, note, created_by, created_date, line_number) VALUES (?,?,?,?,?,?,?,?,?)',
                    [
                      item.workflow_id,
                      item.work_order_workflow_id,
                      item.work_order_id,
                      item.sponsor_id,
                      item.label,
                      item.notes,
                      item.created_by,
                      item.created_date,
                      item.line_number,
                    ],
                    async (_tx, woresults) => {
                      resolve(woresults);
                    },
                  );
                }
                const count = results.rows.item(0).count;
                resolve(count);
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
    },
  );
  return Promise.all(workflowSummaryPromises);
};

export const insertWorkorderWorkflowstep = async () => {
  const woWorkflowStepSummary = await getwoWorkflowStepSummary();
  const workflowstepSummaryPromises =
    woWorkflowStepSummary.data.woWorkflowStepSummary.map(async (it, index) => {
      return new Promise(async (resolve, reject) => {
        try {
          db.transaction(async tx => {
            tx.executeSql(
              'SELECT * FROM work_order_workflow_step where work_order_workflow_step_id=?',
              [Number(it.work_order_step_id)],
              (wotx, results) => {
                if (results.rows.length === 0) {
                  wotx.executeSql(
                    'INSERT INTO work_order_workflow_step(choice_result,sponsor_id, work_order_workflow_step_id, work_order_id, workflow_step_id, content_note, attachment_id_list,work_order_workflow_id, created_by, created_date,step_complete,line_number) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
                    [
                      it.choice_result === null ? '' : it.choice_result,
                      it.sponsor_id,
                      it.work_order_step_id,
                      it.work_order_id,
                      it.step_id,
                      it.content_note,
                      it.attachment_list,
                      it.workorder_workflow_id,
                      it.created_by,
                      it.created_date,
                      it?.step_complete,
                      0,
                    ],
                    async (_tx, wostepresults) => {
                      resolve(wostepresults);
                    },
                  );
                }

                const count = results.rows.item(0).count;
                resolve(count);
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
  return Promise.all(workflowstepSummaryPromises);
};

export const deleteWorkorderWorkflowsData = async work_order_workflow_id => {
  return new Promise(async (resolve, reject) => {
    try {
      db.transaction(async tx => {
        tx.executeSql(
          'DELETE FROM attachment WHERE reference_type = ? AND reference_id IN (SELECT work_order_workflow_step_id FROM work_order_workflow_step WHERE work_order_workflow_id = ?)',
          [workflowReferenceTypes().step, work_order_workflow_id],
          async (_tx, attachmentres) => {
            _tx.executeSql(
              'DELETE FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
              [work_order_workflow_id],
              async (__steptx, results) => {
                _tx.executeSql(
                  'DELETE FROM note WHERE reference_type = 40 AND reference_id = ?',
                  [work_order_workflow_id],
                  async (___tx, notesres) => {
                    ___tx.executeSql(
                      'DELETE FROM tag WHERE reference_type = ? AND reference_id = ?',
                      [workflowReferenceTypes().workflow, work_order_workflow_id],
                      async (____tx, tagsres) => {
                        resolve(true);
                      },
                      (____tx, tagserror) => {
                        reject(false);
                      },
                    );
                  },
                  (___tx, noteserror) => {
                    reject(false);
                  },
                );
              },
              (__steptx, error) => {
                reject(false);
              },
            );
          },
          (_tx, attachmenterror) => {
            reject(false);
          },
        );
      });
    } catch (error) {
      reject(false);
    }
  });
};

export const deleteWorkorderWorkflowsData2 = async work_order_workflow_id => {
  return new Promise(async (resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
          [work_order_workflow_id],
          (__steptx, results) => {
            // Deleting work order steps

            __steptx.executeSql(
              'DELETE FROM notes WHERE reference_type = 40 AND reference_id = ?',
              [work_order_workflow_id],
              (___tx, notesres) => {
                resolve(true); // Resolve with true when all deletions are successful
              },
              (___tx, noteserror) => {
                reject(false); // Reject with false if there's an error deleting notes
              },
            );
          },
          (__steptx, error) => {
            reject(false); // Reject with false if there's an error deleting steps
          },
        );
      });
    } catch (error) {
      reject(false); // Reject with false if there's an error in the transaction
    }
  });
};

// A workflow added from a multi workflow step is listed on that step's (or its root
// step's) attribute-level associated_workflow as { workflow_id, work_order_workflow_id }.
// Drops that entry when the workflow is deleted. Runs inside the delete's transaction;
// its error callbacks return false so a failure here never rolls back the delete.
const dropAssociatedWorkflowEntry = (tx, work_order_workflow_id) => {
  tx.executeSql(
    'SELECT work_order_workflow_step_id, attribute FROM work_order_workflow_step WHERE attribute LIKE ?',
    [`%${MathTruncStringHandler(work_order_workflow_id)}%`],
    (_tx, {rows}) => {
      rows.raw().forEach(row => {
        try {
          const attribute = JSON.parse(row?.attribute);
          const attr = attribute?.[0];
          const associated = parseList(attr?.associated_workflow);
          const kept = associated.filter(
            wf => !(wf?.work_order_workflow_id && sameId(wf.work_order_workflow_id, work_order_workflow_id)),
          );
          if (kept.length === associated.length) return;
          attr.associated_workflow = kept;
          _tx.executeSql(
            'UPDATE work_order_workflow_step SET attribute = ? WHERE work_order_workflow_step_id = ?',
            [JSON.stringify(attribute), row.work_order_workflow_step_id],
            () =>
              useWorkflowDataStore.getState().updateStep(row.work_order_workflow_step_id, step => ({
                ...step,
                associated_workflow: kept,
              })),
            (_t, error) => {
              console.error('Error removing associated workflow entry:', error);
              return false;
            },
          );
        } catch (error) {
          console.error('Error removing associated workflow entry:', error);
        }
      });
    },
    (_tx, error) => {
      console.error('Error reading steps for associated workflow cleanup:', error);
      return false;
    },
  );
};

export const deleteWorkorderWorkflowBasedOnId = async (
  work_order_workflow_id,
  equipId,
  sono
) => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            'DELETE FROM work_order_workflow WHERE work_order_workflow_id = ?',
            [MathTruncStringHandler(work_order_workflow_id)],
            async (_tx, result) => {
              dropAssociatedWorkflowEntry(_tx, work_order_workflow_id);
              if (result.rowsAffected > 0) {
                if (equipId > 0) {
                  try {
                    // await deleteEquipmentById(_tx, equipId, sono);
                    deleteWorkflowEquipFun(
                      equipId,
                      work_order_workflow_id,
                      sono
                    );
                    resolve({success: true});
                  } catch (equipErr) {
                    reject(equipErr);
                  }
                } else {
                  resolve({success: true});
                }
              } else {
                resolve({ success: true, skipped: true })
              }
            },
            (_tx, error) => {
              reject(error);
              return true;
            },
          );
        },
        err => {
          reject(err);
        },
      );
    });
  } catch (err) {
    throw err;
  }
};

export const deleteEquipmentById = (tx, equipId, sono) => {
  return new Promise((resolve, reject) => {
    tx.executeSql(
      'DELETE FROM work_order_equipment WHERE equipment_id = ? AND work_order_id = ?',
      [MathTruncHandler(equipId), MathTruncHandler(sono)],
      (_tx, result) => {
        if (result.rowsAffected > 0) {
          resolve(true);
        } else {
          reject(new Error('No equipment rows affected by deletion.'));
        }
      },
      (_tx, error) => {
        console.error('Equipment DELETE error >>>', error);
        reject(error);
        return true;
      },
    );
  });
};

export const deleteWorkorderWorkflowBasedOnIdTag =
  async work_order_workflow_id => {
    try {
      return await new Promise((resolve, reject) => {
        db.transaction(tx => {
          // Estimate workflow tags are scoped by type (112) so an estimate id can never
          // remove a work order workflow's tags; work orders keep the id-only delete.
          const estimateTypes = isEstimateParent() ? workflowReferenceTypes() : null;
          tx.executeSql(
            estimateTypes
              ? 'DELETE FROM tag WHERE reference_id = ? AND reference_type = ?'
              : 'DELETE FROM tag WHERE reference_id = ?',
            estimateTypes ? [work_order_workflow_id, estimateTypes.workflow] : [work_order_workflow_id],
            (_tx, results) => {
              if (results.rowsAffected > 0) {
                resolve(true);
              } else {
                reject(
                  new Error('No rows affected during deletion.<<<<<>>>>>'),
                );
              }
            },
            (_tx, error) => {
              reject(error);
              return true;
            },
          );
        });
      });
    } catch (err) {
      throw err;
    }
  };

export const getAllMasterfields = async () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM master_field',
        [],
        (_, results) => {
          if (results.rows.length > 0) {
            const masterFieldData = [];
            for (let i = 0; i < results.rows.length; i++) {
              masterFieldData.push(results.rows.item(i));
            }
            resolve(masterFieldData);
          } else {
            resolve([]); // return empty array if no data
          }
        },
        (_, error) => {
          reject(error); // reject the promise on error
        },
      );
    });
  });
};

export const workFlowCount = sono => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT COUNT(*) AS count FROM work_order_workflow WHERE work_order_id = ?',
        [sono],
        (_, results) => {
          if (results.rows.length > 0) {
            const count = results.rows.item(0).count;

            resolve(count);
          } else {
            resolve(0);
          }
        },
        (_, error) => {
          console.error('Error fetching workFlow count:', error);
          reject(error);
          return false;
        },
      );
    });
  });
};

export const getSteptypeBasedOnReferenceId = (reference_id, parent) => {
  return new Promise((resolve, reject) => {
    workflowDb(sqliteDb, parent).transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order_workflow_step WHERE work_order_workflow_step_id = ?',
        [MathTruncHandler(reference_id)],
        (_, results) => {
          if (results.rows.length > 0) {
            const parsedItem = JSON.parse(results.rows.item(0).attribute);
            resolve(parsedItem[0]?.step_type);
          } else {
            resolve('');
          }
        },
        (_, error) => {
          console.error('Error fetching required step:', error);
        },
      );
    });
  });
};

export const getAttachCountBasedOnReferenceId = (reference_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM attachment WHERE reference_id = ?',
        [MathTruncHandler(reference_id)],
        (_, results) => {
          if (results.rows.length > 0) {
            const attachments = [];
            for(let i=0; i<results.rows.length; i++){
              attachments.push(results.rows.item(i));
            }
            resolve(attachments);
          } else {
            resolve([]);
          }
        },
        (_, error) => {
          console.error('Error fetching required step:', error);
          resolve(false);
        },
      );
    });
  });
};

export const deleteRecentViewOnWorkorderWFById =async (reference_id)=>{
    try {
      return await new Promise((resolve, reject) => {
        db.transaction(tx => {
                // as for tags: estimate memory board rows are removed by type (112) as well
                const estimateTypes = isEstimateParent() ? workflowReferenceTypes() : null;
                tx.executeSql(
                  estimateTypes
                    ? 'DELETE FROM recent_view WHERE reference_id = ? AND reference_type = ?'
                    : `DELETE FROM recent_view
                   WHERE reference_id = ?`,
                  estimateTypes ? [reference_id, estimateTypes.workflow] : [reference_id],
                  () => resolve(true),
                  (_, error) => reject(error),
                );

                 },
            (_, error) => reject(error),
          );
      });
    } catch (error) {
      throw error;
    }
}

export const clearWorkflowEquipmentId = (wfId) => {
  return new Promise((resolve) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE work_order_workflow SET equipment_id = '' WHERE work_order_workflow_id = ?`,
        [MathTruncStringHandler(wfId)],
        () => resolve(),
        (_, error) => { console.error('clearWorkflowEquipmentId error', error); resolve(); },
      );
    });
  });
};
