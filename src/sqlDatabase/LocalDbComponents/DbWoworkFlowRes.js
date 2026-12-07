import sqliteDb from '../../sqlDatabase/SqliteMainDb';
import {workflowDb, workflowReferenceTypes} from '../../screens/workflow/WorkflowParent';

// Workflow tables follow the active Workflows screen (work order or estimate);
// functions that background code calls take a parent and use workflowDb(sqliteDb, parent).
const db = workflowDb(sqliteDb);
import {getnotesDetails} from './DbNotes';
import {getAttachmentDetails} from './DbAttachments';
import {gettagDetails} from './DbTags';
import {findByRecordeRcentViewExists} from './MemoryBoardRepository';
import {notesTagsTypes} from '../../utils/constants';
import Strings from '../../utils/Strings';
import {MathTruncHandler, MathTruncStringHandler} from '../../components/MathTruncHandler';
import { buildWOStepObject } from '../../screens/workflow/WorkflowStore/Services/workflowDbService';
import { useLoginDetailsStore } from '../../store/globalStore';
import { generateUniqueUuid32 } from '../../services/Uuid';
import useWorkflowDataStore from '../../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import { splitUnlinkedCompleteFormSteps } from '../../utils/unlinkedFormSteps';
import { excludeViewOnlyWorkflows } from './DbWorkFlows';


const collectNestedIdsFromChoiceAttribute = (rows) => {
  const nestedWorkflowStepIds = new Set();
  for (const step of rows) {
    try {
      const choiceAttr = JSON.parse(step.choice_attribute);
      if (!Array.isArray(choiceAttr)) { continue; }
      for (const choice of choiceAttr) {
        if (!Array.isArray(choice.reference_object)) { continue; }
        for (const ref of choice.reference_object) {
          if (ref.referencetype === 51 && Array.isArray(ref.reference_ids)) {
            for (const id of ref.reference_ids) {
              nestedWorkflowStepIds.add(Number(id));
            }
          }
        }
      }
    } catch {
      // unparseable choice_attribute — skip
    }
  }
  return nestedWorkflowStepIds;
};

const collectNestedIdsFromTemplate = async (rows) => {
  const nestedWorkflowStepIds = new Set();
  const visited = new Set();
  let worklist = [...new Set(rows.map(r => Number(r.workflow_step_id)).filter(Boolean))];

  while (worklist.length > 0) {
    const nextWorklist = [];
    for (const stepId of worklist) {
      if (visited.has(stepId)) { continue; }
      visited.add(stepId);

      const childIds = await getReferencedTemplateStepIds(stepId);
      for (const childId of childIds) {
        nestedWorkflowStepIds.add(childId);
        if (!visited.has(childId)) {
          nextWorklist.push(childId);
        }
      }
    }
    worklist = nextWorklist;
  }

  return nestedWorkflowStepIds;
};

const excludeNestedWostepRows = async (rows) => {
  if (!rows.length) { return rows; }

  const nestedWorkflowStepIds = collectNestedIdsFromChoiceAttribute(rows);
  const nestedTemplateStepIds = await collectNestedIdsFromTemplate(rows);
  for (const id of nestedTemplateStepIds) { nestedWorkflowStepIds.add(id); }

  return nestedWorkflowStepIds.size > 0
    ? rows.filter(step => !nestedWorkflowStepIds.has(Number(step.workflow_step_id)))
    : rows;
};

export const getWoWorkFlow = async (sono, parent) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      workflowDb(sqliteDb, parent).transaction(function (tx) {
        tx.executeSql(
          `SELECT * FROM work_order_workflow
           WHERE work_order_id = ? AND sponsor_id = ?
           AND (
             response_workflow_id IS NULL
             OR response_workflow_id = ''
             OR response_workflow_id = 'null'
             OR CAST(response_workflow_id AS INTEGER) < 1
             OR CAST(response_workflow_id AS INTEGER) = workflow_id
           )
           ORDER BY line_number ASC, rowid ASC`,
          [MathTruncStringHandler(sono), Number(loggedInSponsor)],
          (_tx, res) => {
            try {
              const workordworkflowarray = [];
              for (let i = 0; i < res.rows.length; i++) {
                workordworkflowarray.push(res.rows.item(i));
              }
                            resolve(workordworkflowarray);
            } catch (error) {
              reject(`Error processing results: ${error.message}`);
            }
          },
          (_tx, error) => {
            reject(`SQL error: ${error.message}`);
          },
        );
      });
    });
  } catch (error) {
    throw new Error(`Transaction failed: ${error.message}`);
  }
};

export const areAllRequiredWorkflowsComplete = async (sono, parent) => {
  // View-only workflows (outside the user's teams) are not validated.
  const wfEntries = (await excludeViewOnlyWorkflows((await getWoWorkFlow(sono, parent)) || [], parent)) || [];
  const requiredEntries = wfEntries.filter(wf => {
    const attr = safeParse(wf.attribute, [{}])?.[0] || {};
    return attr.workflow_required === true;
  });
  return requiredEntries.length === 0 || requiredEntries.every(wf => wf.workflow_complete);
};

export const areAllWorkflowsComplete = async (sono, parent) => {
  // View-only workflows (outside the user's teams) are not validated.
  const wfEntries = (await excludeViewOnlyWorkflows((await getWoWorkFlow(sono, parent)) || [], parent)) || [];
  return wfEntries.every(wf => wf.workflow_complete);
};

export const getWoWorkFlowbasedonId = async (sono, WoWorkflowId) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      const workordworkflowarray = [];

      db.transaction(function (tx) {
        tx.executeSql(
          `SELECT * FROM work_order_workflow
          WHERE work_order_id=? AND work_order_workflow_id=? AND sponsor_id=?
          ORDER BY line_number ASC`,
          [
            MathTruncStringHandler(sono),
            MathTruncStringHandler(WoWorkflowId),
            Number(loggedInSponsor)
          ],
          (_tx, res) => {
            const workordworkflowarray = [];
            for (let i = 0; i < res.rows.length; i++) {
              workordworkflowarray.push(res.rows.item(i));
            }
            resolve(workordworkflowarray);
          },
          (_tx, error) => reject(error)
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const getwoworkflowstep = async (sono, work_order_workflow_id) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const allSteps = await new Promise((resolve, reject) => {
      db.transaction(function (tx) {
        tx.executeSql(
          `SELECT * FROM work_order_workflow_step
          WHERE work_order_id=? AND work_order_workflow_id=? AND sponsor_id=?
         ORDER BY line_number ASC`,
          [
            MathTruncStringHandler(sono),
            MathTruncStringHandler(work_order_workflow_id),
            Number(loggedInSponsor),
          ],
          (_tx, RES) => {
            const rows = [];
            for (let i = 0; i < RES.rows.length; i++) {
              rows.push(RES.rows.item(i));
            }
            resolve(rows);
          },
          (_tx, error) => {
            reject(error);
          },
        );
      });
    });

    return await excludeNestedWostepRows(allSteps);
  } catch (error) {
    throw error;
  }
};

// The contact tied to a "Create Contact" step (work_order_workflow_step.contact_id,
// filled by GetTechData), as the one-item `contacts` list the step renders.
// contact isn't a workflow table, so this reads sqliteDb directly.
export const getWoStepContacts = async contactId => {
  if (!contactId) return [];
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  return new Promise(resolve => {
    sqliteDb.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM contact WHERE contact_id = ? AND sponsor_id = ? LIMIT 1',
          [MathTruncStringHandler(contactId), Number(loggedInSponsor)],
          (_tx, RES) => resolve(RES.rows.length ? [RES.rows.item(0)] : []),
          () => {
            resolve([]);
            return false;
          },
        );
      },
      () => resolve([]),
    );
  });
};

export const getSpecificWfStepByStepId = async (sono, work_order_workflow_id, stepId) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(function (tx) {
        tx.executeSql(
          `SELECT * FROM work_order_workflow_step
           WHERE work_order_id=? AND sponsor_id=? AND work_order_workflow_step_id=?
           LIMIT 1`,
          [
            MathTruncStringHandler(sono),
            Number(loggedInSponsor),
            MathTruncStringHandler(stepId),
          ],
          async (_tx, RES) => {
            const row = RES.rows.length ? RES.rows.item(0) : null;
            if (!row) { resolve(null); return; }
            await buildWOStepObject(sono, row).then((step) => {
              resolve(step);
            });
          },
          (_tx, error) => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};


export const getReferencedTemplateStepIds = async (workflowStepId) => {
  if (!workflowStepId) { return []; }
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT response_workflow_id FROM workflow_step_choice
           WHERE workflow_step_id = ? AND sponsor_id = ?`,
          [MathTruncStringHandler(workflowStepId), Number(loggedInSponsor)],
          (_tx, RES) => {
            const nestedTemplateIds = new Set();
            for (let i = 0; i < RES.rows.length; i++) {
              try {
                const refObjects = JSON.parse(RES.rows.item(i).response_workflow_id);
                if (!Array.isArray(refObjects)) { continue; }
                for (const ref of refObjects) {
                  if (ref.referencetype === 51 && Array.isArray(ref.reference_ids)) {
                    for (const id of ref.reference_ids) { nestedTemplateIds.add(Number(id)); }
                  }
                }
              } catch {
                // unparseable response_workflow_id — skip
              }
            }
            resolve([...nestedTemplateIds]);
          },
          (_tx, error) => reject(error),
        );
      });
    });
  } catch (error) {
    throw error;
  }
};


export const getWoInstanceStepIdsByTemplateIds = async (sono, templateStepIds) => {
  if (!templateStepIds || templateStepIds.length === 0) { return []; }
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const ph = templateStepIds.map(() => '?').join(',');
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT work_order_workflow_step_id FROM work_order_workflow_step
           WHERE work_order_id = ? AND sponsor_id = ? AND workflow_step_id IN (${ph})`,
          [
            MathTruncStringHandler(sono),
            Number(loggedInSponsor),
            ...templateStepIds.map(id => MathTruncStringHandler(id)),
          ],
          (_tx, RES) => {
            const result = [];
            for (let i = 0; i < RES.rows.length; i++) {
              result.push(RES.rows.item(i).work_order_workflow_step_id);
            }
            resolve(result);
          },
          (_tx, error) => reject(error),
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const getwoworkflowstepNon = async (
  sono,
  work_order_workflow_id,
  stepChoice,
) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    const records = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        const baseQuery = `
          SELECT *
          FROM work_order_workflow_step
          WHERE work_order_id = ?
            AND work_order_workflow_id = ?
            AND sponsor_id = ?
        `;

        const params = [
          MathTruncStringHandler(sono),
          MathTruncStringHandler(work_order_workflow_id),
          MathTruncHandler(loggedInSponsor),
        ];

        tx.executeSql(
          baseQuery,
          params,
          (_tx, res) => {
            const stepCompleteBool = !!stepChoice;
            // const stepRequiredBool = !!stepRequired;

            const matched = [];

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

              // Check step_complete match
              if (stepCompleteBoolFromDB === stepCompleteBool) {
                try {
                  const attrArray = JSON.parse(row.attribute);
                  if (
                    Array.isArray(attrArray)
                    // attrArray.some(obj =>
                    //   obj.step_required === stepRequiredBool ||
                    //   obj.note_required === stepRequiredBool ||
                    //   obj.image_required === stepRequiredBool
                    // )
                  ) {
                    matched.push(row);
                  }
                } catch {
                  // Ignore invalid JSON
                }
              }
            }

            resolve(matched);
          },
          (_tx, err) => reject(err),
        );
      });
    });

    return await excludeNestedWostepRows(records);
  } catch (error) {
    console.error('Function error:', error);
    throw error;
  }
};

export const getRequiredNonCompletedWorkflowSteps = async (
  sono,
  work_order_workflow_id,
  stepComplete,
  stepRequired,
) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        const baseQuery = `
          SELECT *
          FROM work_order_workflow_step
          WHERE work_order_id = ?
            AND work_order_workflow_id = ?
            AND sponsor_id = ?
        `;

        const params = [
          MathTruncStringHandler(sono),
          MathTruncStringHandler(work_order_workflow_id),
          MathTruncHandler(loggedInSponsor),
        ];

        tx.executeSql(
          baseQuery,
          params,
          (_tx, res) => {
            const stepCompleteBool = !!stepComplete;
            const stepRequiredBool = !!stepRequired;

            const records = [];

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

              // Check step_complete match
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
                    records.push(row);
                  }
                } catch {
                  // Ignore invalid JSON
                }
              }
            }

            resolve(records);
          },
          (_tx, err) => reject(err),
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const getRequiredNonCompletedSeriesSteps = async (
  sono,
  work_order_workflow_id,
  stepComplete,
  stepRequired,
) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const stepCompleteBool = !!stepComplete;
    const includeAllSteps = !stepRequired; // if false → include all

    const rawRows = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        const baseQuery = `
          SELECT
            wows.*,
            ws.step_required,
            ws.step_type,
            ws.series_number
          FROM work_order_workflow_step wows
          LEFT JOIN workflow_step ws
            ON wows.workflow_step_id = ws.workflow_step_id
          WHERE wows.work_order_id = ?
            AND wows.work_order_workflow_id = ?
            AND wows.sponsor_id = ?
        `;

        const params = [
          MathTruncStringHandler(sono),
          MathTruncStringHandler(work_order_workflow_id),
          MathTruncHandler(loggedInSponsor),
        ];

        tx.executeSql(
          baseQuery,
          params,
          (_tx, res) => {
            const rows = [];
            for (let i = 0; i < res.rows.length; i++) {
              rows.push(res.rows.item(i));
            }
            resolve(rows);
          },
          (_tx, err) => reject(err),
        );
      });
    });

    const rows = await excludeNestedWostepRows(rawRows);

    const normalizeStepComplete = val => {
      try {
        if (val === null || val === undefined) return false;
        if (typeof val === 'number') return val === 1;
        if (typeof val === 'string')
          return val === '1' || val.toLowerCase() === 'true';
        return Boolean(val);
      } catch (e) {
        console.error(e, 'normalizeStepComplete error');
        return false;
      }
    };

    // Step 1: filter by completion state
    const candidates = rows.filter(
      row =>
        normalizeStepComplete(row.step_complete) === stepCompleteBool,
    );

    const nonSeriesSteps = [];
    const seriesGroups = {};

    candidates.forEach(step => {
      let parsedAttr = {};
      try {
        parsedAttr = JSON.parse(step.attribute)?.[0] ?? {};
      } catch (e) {
        console.warn('Failed to parse attribute JSON', e, step.attribute);
      }

      const seriesNum = step.series_number ?? parsedAttr.series_number;
      const stepType = step.step_type ?? parsedAttr.step_type;
      const isRequiredInMaster =
        parsedAttr.step_required === true ||
        parsedAttr.step_required === 1;

      const enrichedStep = {
        ...step,
        step_type: stepType,
        isRequiredInMaster,
        series_number: seriesNum,
      };

      if (seriesNum === null || seriesNum === undefined) {
        nonSeriesSteps.push(enrichedStep);
      } else {
        if (!seriesGroups[seriesNum]) seriesGroups[seriesNum] = [];
        seriesGroups[seriesNum].push(enrichedStep);
      }
    });

    const result = [];

    // Step 3: handle non-series steps
    nonSeriesSteps.forEach(step => {
      const isParent = step.step_type === 'Create Series';
      const shouldInclude =
        includeAllSteps || step.isRequiredInMaster || isParent;

      if (shouldInclude) result.push(step);
    });

    // Step 4: handle series groups
    Object.values(seriesGroups).forEach(group => {
      const parent = group.find(s => s.step_type === 'Create Series');
      let parentShouldInclude = false;

      if (parent) {
        parentShouldInclude =
          includeAllSteps || parent.isRequiredInMaster;
      } else {
        parentShouldInclude =
          includeAllSteps || group.some(s => s.isRequiredInMaster);
      }

      if (parentShouldInclude) {
        result.push(...group);
      }
    });

    return result;
  } catch (error) {
    throw error;
  }
};

export const getNonCompletedWorkflowStepLevel = async (
  sono,
  work_order_workflow_id,
  stepChoice,
  steprequired,
  series_number,
) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        const baseQuery = `
          SELECT *
          FROM work_order_workflow_step
          WHERE work_order_id = ?
            AND work_order_workflow_id = ?
            AND sponsor_id = ?
        `;

        const params = [
          MathTruncStringHandler(sono),
          MathTruncStringHandler(work_order_workflow_id),
          MathTruncHandler(loggedInSponsor),
        ];

        tx.executeSql(
          baseQuery,
          params,
          (_tx, res) => {
            const stepCompleteBool = !!stepChoice;
            const stepRequiredBool = !!steprequired;

            const records = [];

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

              // Check if step is not completed and required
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
                    //  Filter by exact series_number if provided
                    if (attrArray[0]?.series_number === series_number) {
                      records.push(row);
                    }
                  }
                } catch {
                  // Ignore invalid JSON in attribute
                }
              }
            }

            resolve(records);
          },
          (_tx, err) => reject(err),
        );
      });
    });
  } catch (error) {
    console.error('Function error:', error);
    throw error;
  }
};

export const getworkflows = async workflow_id => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(function (tx) {
        tx.executeSql(
          'SELECT * FROM work_Flows WHERE workflow_id=? AND sponsor_id=?',
          [MathTruncStringHandler(workflow_id), MathTruncHandler(loggedInSponsor)],
          (innerTx, res) => {
            const workflows = [];
            for (let i = 0; i < res.rows.length; i++) {
              workflows.push(res.rows.item(i));
            }

            resolve(workflows);
          },
          (innerTx, error) => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const getworkflowsteps = async step_id => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(function (tx) {
        tx.executeSql(
          'SELECT * FROM workflow_step WHERE workflow_step_id=? AND sponsor_id=? ORDER BY workflow_step_id ASC',
          [MathTruncStringHandler(step_id), MathTruncHandler(loggedInSponsor)],
          (innerTx, res) => {
            const workflowsteps = [];
            for (let i = 0; i < res.rows.length; i++) {
              workflowsteps.push(res.rows.item(i));
            }
            resolve(workflowsteps);
          },
          (innerTx, error) => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const getworkflowstepchoice = async (
  step_id,
  sponsor_id,
  workflow_id,
) => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(function (tx) {
        tx.executeSql(
          'SELECT * FROM workflow_step_choice WHERE workflow_step_id = ? AND sponsor_id = ? AND workflow_id = ?',
          [
            step_id,
            MathTruncHandler(loggedInSponsor),
            MathTruncStringHandler(workflow_id),
          ],
          (_tx, res) => {
            try {
              const workflowstepchoice = [];
              for (let i = 0; i < res.rows.length; i++) {
                workflowstepchoice.push(res.rows.item(i));
              }
              resolve(workflowstepchoice);
            } catch (error) {
              reject(`Error processing results: ${error.message}`);
            }
          },
          (_tx, error) => {
            reject(`SQL error: ${error.message}`);
          },
        );
      });
    });
  } catch (error) {
    throw new Error(`Transaction failed: ${error.message}`);
  }
};

// export const fetchWOEquipmentDetails = workorderworkflow => {
//   return new Promise((resolve, reject) => {
//     db.transaction(
//       tx => {
//         tx.executeSql(
//           `
//           SELECT
//             eq.*,
//             woflow.work_order_workflow_id,
//             woflow.work_order_id,
//             woflow.sponsor_id,
//             woflow.label_workflow,
//             woflow.created_by AS woflow_created_by,
//             woflow.modified_by AS woflow_modified_by,
//             woflow.created_date AS woflow_created_date,
//             woflow.modified_date AS woflow_modified_date,
//             woflow.workflow_id,
//             woflow.equipment_id,
//             woflow.exchangeId,
//             woflow.line_number
//           FROM
//             equipment eq
//           INNER JOIN
//             work_order_workflow woflow
//           ON
//             woflow.equipment_id = eq.equipment_id
//           WHERE
//             woflow.work_order_workflow_id = ?
//           `,
//           [workorderworkflow],
//           async (_, res) => {
//             const equipments = [];
//             for (let i = 0; i < res.rows.length; i++) {
//               equipments.push(res.rows.item(i));
//             }

//             resolve(equipments);
//           },
//           (_, error) => {
//             reject(error);
//           },
//         );
//       },
//       error => {
//         reject(error);
//       },
//       () => {
//         // Transaction completed successfully
//       },
//     );
//   });
// };

export const fetchWOEquipmentDetails = async workorderworkflow => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            `
 SELECT 
    eq.*,
    woflow.work_order_workflow_id,
    woflow.work_order_id,
    woflow.sponsor_id,
    woflow.label_workflow,
    woflow.created_by AS woflow_created_by,
    woflow.modified_by AS woflow_modified_by,
    woflow.created_date AS woflow_created_date,
    woflow.modified_date AS woflow_modified_date,
    woflow.workflow_id,
    woflow.equipment_id,
    woflow.exchangeId,
    woflow.line_number,
    woe.created_date AS woe_created_date,
    woe.modified_date AS woe_modified_date,
    woe.created_by AS woe_created_by,
    woe.modified_by AS woe_modified_by,
    woe.transaction_id
  FROM 
    equipment eq
  INNER JOIN 
    work_order_workflow woflow
    ON woflow.equipment_id = eq.equipment_id
  INNER JOIN 
    work_order_equipment woe
    ON woe.equipment_id = woflow.equipment_id
    AND woe.work_order_id = woflow.work_order_id
    AND woe.sponsor_id = woflow.sponsor_id
  WHERE 
    woflow.work_order_workflow_id = ? 
    AND woflow.sponsor_id = ?
            `,
            [
              MathTruncStringHandler(workorderworkflow),
              MathTruncHandler(loggedInSponsor),
            ],
            async (_, res) => {
              try {
                const equipments = [];
                for (let i = 0; i < res.rows.length; i++) {
                  equipments.push(res.rows.item(i));
                }
                resolve(equipments);
              } catch (err) {
                reject(err);
              }
            },
            (_, error) => {
              reject(error);
            },
          );
        },
        error => {
          reject(error);
        },
        () => {
          // Transaction completed successfully
        },
      );
    });
  } catch (error) {
    return Promise.reject(error);
  }
};

export const HandleSeriesSubArr = data => {
  const normalizedData = Array.isArray(data) ? data : [data];

  const groupedData = normalizedData.reduce(
    (acc, item) => {
      if (item.series_number === null) {
        acc.nullSeries.push(item);
      } else {
        if (!acc.grouped[item.series_number]) {
          acc.grouped[item.series_number] = [];
        }
        acc.grouped[item.series_number].push(item);
      }
      return acc;
    },
    {grouped: {}, nullSeries: []},
  );

  const groupedResult = Object.values(groupedData.grouped).map(group => {
    const parent = group.find(item => item?.type === 'Create Series');
    const children = group.filter(
      item =>
        item?.type !== 'Create Series' &&
        item.series_number === parent?.series_number,
    ).sort((a,b)=>a?.line_number - b?.line_number);

    if (parent) {
      return {
        ...parent,
        children,
      };
    }

    return group;
  });

  const nullSeriesResult = groupedData.nullSeries.map(item => ({
    ...item,
    children: [],
  }));

  const result = [...groupedResult, ...nullSeriesResult];
  return result;
};

const safeParse = (data, fallback = {}) => {
  try {
    if (typeof data === 'string') return JSON.parse(data);
    if (typeof data === 'object' && data !== null) return data;
    return fallback;
  } catch (e) {
    console.error('JSON parse error:>>>>>', e);
    return fallback;
  }
};
 
const woresponse = async sono => {
  try {
    let workorderWorkflowResponse = [];

    // Fetch initial workflow data
    const workordworkflowarray = await getWoWorkFlow(sono).catch(() => []);
    const results = await Promise.all(
      workordworkflowarray.map(async woworkflowitem => {
        // Initialize workflow-specific arrays
        let work_order_step = [];
        let workflow_steps = [];
        // Fetch all required data concurrently at the top level
        // const [workorderstep, woEquipment, workflows] = await Promise.all([
        const [workorderstep, woEquipment] = await Promise.all([
          getwoworkflowstep(sono, woworkflowitem.work_order_workflow_id),
          fetchWOEquipmentDetails(woworkflowitem.work_order_workflow_id),
          // getworkflows(woworkflowitem.workflow_id).then(res => res[0]),
        ]);
        const workflow_parse = safeParse(woworkflowitem.attribute, [{}]);
        let workflows = workflow_parse[0] || {};
        // const workflows = woworkflowitem?.attribute;

        // Use `Promise.all` to handle nested async calls in a batch
        // let workflowstepsres = [];

        const setPromises = workorderstep.map(async wostepitem => {
          const attributeParse = safeParse(wostepitem?.attribute, []);
          const workflowstepsres = attributeParse || [];
          const choiceRes = safeParse(wostepitem?.choice_attribute, []);

          const choiceResdata = safeParse(wostepitem?.choice_result, {});
 
          const [notesDetails, attachmentDetails] = await Promise.all([
            // getworkflowsteps(wostepitem.workflow_step_id),
            // getworkflowstepchoice(
            //   wostepitem.workflow_step_id,
            //   wostepitem.sponsor_id,
            //   workflows.workflow_id,
            // ),
            getnotesDetails(
              sono,
              wostepitem.work_order_workflow_id,
              wostepitem.work_order_workflow_step_id,
            ),
            getAttachmentDetails(
              sono,
              wostepitem.work_order_workflow_id,
              wostepitem.work_order_workflow_step_id,
            ),
          ]);

          // Map choices if available
          const step_choice = choiceRes.map(choice => ({
            choice_id: choice?.workflow_step_choice_id,
            step_id: choice.workflow_step_id,
            response_workflow_id: choice.response_workflow_id,
            response: choice.response,
            contact_list: choice.contact_list,
            created_by: choice.created_by,
            modified_by: choice.modified_by,
            created_date: choice.created_date,
            modified_date: choice.modified_date,
            image_required: choice.image_required,
            note_required: choice.note_required,
          }));

          // Push data to work_order_step and workflow_steps arrays
          // work_order_step.push({
          //   work_order_step_id: wostepitem.work_order_workflow_step_id || '',
          //   content_note: wostepitem.content_note || '',
          //   attachment_list: '',
          // });
 
          workflow_steps.push({
            workflow_step_id: workflowstepsres[0]?.workflow_step_id,
            workflow_id: workflowstepsres[0]?.workflow_id,
            work_order_workflow_id: wostepitem.work_order_workflow_id,
            workorder_step_id: wostepitem.work_order_workflow_step_id,
            workorder_step_content_note: wostepitem.content_note,
            name: workflowstepsres[0]?.step_name,
            location: workflowstepsres[0]?.step_location,
            type: workflowstepsres[0]?.step_type,
            step_choice,
            numeric_type: workflowstepsres[0]?.numeric_type,
            numeric_unit: workflowstepsres[0]?.numeric_unit,
            equipment_required: workflowstepsres[0]?.equipment_required,
            image_required: workflowstepsres[0]?.image_required,
            note_required: workflowstepsres[0]?.note_required,
            transcript_required: workflowstepsres[0]?.transcript_required,
            step_question: workflowstepsres[0]?.step_question,
            step_instructions: workflowstepsres[0]?.step_instructions,
            step_attachments: workflowstepsres[0]?.step_attachments,
            share_customer: workflowstepsres[0]?.share_customer,
            share_knowledge_base: workflowstepsres[0]?.share_knowledge_base,
            read_data_plate: workflowstepsres[0]?.read_data_plate,
            transcribe_video: workflowstepsres[0]?.transcribe_video,
            allow_live_recording: workflowstepsres[0]?.allow_live_recording,
            category: workflowstepsres[0]?.category,
            group_number: workflowstepsres[0]?.group_number,
            group_sub_number: workflowstepsres[0]?.group_sub_number,
            integration_field: workflowstepsres[0]?.integration_field,
            notification_contacts: workflowstepsres[0]?.notification_contacts,
            attachment_list: attachmentDetails,
            notes: notesDetails,
            content_note: wostepitem.content_note,
            choice_result: choiceResdata?.choice_result,
            automation_work_flow_ids: choiceResdata?.work_order_workflow_ids || [],
            automation_workflows_name: choiceResdata?.workflows_name,
            step_required: workflowstepsres[0]?.step_required,
            resallowNote:
              notesDetails.workorder_workflow_step_notes?.length > 0,
            resallowAttachment: attachmentDetails?.length > 0,
            resallowCustomerView: workflowstepsres[0]?.share_customer,
            step_complete: wostepitem?.step_complete || 0,
            series_number: workflowstepsres[0]?.series_number,
            line_number: workflowstepsres[0]?.line_number,
            isWfStepsRemaining: false,
            signature_attribute: workflowstepsres[0]?.signature_attributes ? workflowstepsres[0]?.signature_attributes : {},
          });
        });

        await Promise.all(setPromises);

        // Fetch tags and flag in parallel

        const [workflowtagdetails, flag] = await Promise.all([
          gettagDetails(woworkflowitem.work_order_workflow_id),
          findByRecordeRcentViewExists(
            10,
            woworkflowitem.work_order_workflow_id,
            workflowReferenceTypes().workflow,
            sono,
          ),
        ]);
 
        workorderWorkflowResponse.push({
          workflow_id: workflows?.workflow_id,
          sponsor_id: workflows?.sponsor_id,
          work_order_workflow_id: woworkflowitem.work_order_workflow_id,
          workflow_name: workflows?.name || workflows?.workflow_name || '',
          workflow_notification_email_list:
            workflows?.notification_email_list || [],
          workflow_team_id_list: workflows?.team_id_list || [],
          workflow_category: workflows?.category || 0,
          work_order_label: woworkflowitem?.label_workflow,
          workflow_note: woworkflowitem?.note,
          isInMemoryBoard: flag,
          line_number: woworkflowitem?.line_number,
          tags: workflowtagdetails.map(tagdetail => ({
            id: tagdetail?.tag_id || '',
            workorder_id: MathTruncHandler(sono) || '',
            workflow_id: workflows?.workflow_id || '',
            workorder_workflow_id: tagdetail?.workorder_workflow_id || '',
            workorder_step_id: tagdetail?.workorder_step_id || '',
            name: tagdetail?.tag_data || '',
            color: tagdetail?.color || '',
          })),
          // work_order_steps: work_order_step,  //not using anywhere that's why commented
          Workflows_steps: HandleSeriesSubArr(workflow_steps)?.sort((a,b)=>a?.line_number - b?.line_number),
          Equipments: woEquipment,
          intial_Workflows_steps: workflow_steps?.sort((a,b)=>a?.line_number - b?.line_number),
          workflow_complete: woworkflowitem.workflow_complete,
        });
        return workorderWorkflowResponse;
      }),
    );
    return results;
  } catch (error) {
    throw error;
  }
};

export default woresponse;

export const woFlowResponse = async (sono, workflowId) => {
  try {
    let workorderWorkflowResponse = [];

    // Fetch initial workflow data
    const workordworkflowarray = await getWoWorkFlowbasedonId(
      sono,
      workflowId,
    ).catch(() => []);
    const results = await Promise.all(
      workordworkflowarray.map(async woworkflowitem => {
        // Initialize workflow-specific arrays
        let work_order_step = [];
        let workflow_steps = [];

        // Fetch all required data concurrently at the top level
        const [workorderstep, woEquipment] = await Promise.all([
          getwoworkflowstep(sono, woworkflowitem.work_order_workflow_id),
          fetchWOEquipmentDetails(woworkflowitem.work_order_workflow_id), //not added sponsor
          // getworkflows(woworkflowitem.workflow_id).then(res => res[0]),
        ]);

        const workflow_parse = JSON.parse(woworkflowitem?.attribute);
        let workflows;
        try {
          workflows = workflow_parse[0] ? workflow_parse[0] : {};
        } catch (error) {
          console.error('Invalid JSON in woworkflowitem.attribute:', error);
        }

        // Use `Promise.all` to handle nested async calls in a batch
        const setPromises = workorderstep.map(async wostepitem => {
          let attributeParse = JSON.parse(wostepitem?.attribute);
          let workflowstepsres = attributeParse ? attributeParse : [];
          // workflowstepsres?.push(workflows_steps);
          const choiceRes = JSON.parse(wostepitem?.choice_attribute) || [];
          const [notesDetails, attachmentDetails] = await Promise.all([
            getnotesDetails(
              sono,
              wostepitem.work_order_workflow_id,
              wostepitem.work_order_workflow_step_id,
            ),
            getAttachmentDetails(
              sono,
              wostepitem.work_order_workflow_id,
              wostepitem.work_order_workflow_step_id,
            ),
          ]);

          // Map choices if available
          const step_choice = choiceRes.map(choice => ({
            choice_id: choice?.workflow_step_choice_id,
            step_id: choice.workflow_step_id,
            response_workflow_id: choice.response_workflow_id,
            response: choice.response,
            contact_list: choice.contact_list,
            created_by: choice.created_by,
            modified_by: choice.modified_by,
            created_date: choice.created_date,
            modified_date: choice.modified_date,
            image_required: choice.image_required,
            note_required: choice.note_required,
          }));

          // Push data to work_order_step and workflow_steps arrays
          // work_order_step.push({
          //   work_order_step_id: wostepitem.work_order_workflow_step_id || '',
          //   content_note: wostepitem.content_note || '',
          //   attachment_list: '',
          // });

          const choiceResdata = JSON.parse(wostepitem?.choice_result) || {};

          workflow_steps.push({
            workflow_step_id: workflowstepsres[0].workflow_step_id,
            workflow_id: workflowstepsres[0].workflow_id,
            work_order_workflow_id: wostepitem.work_order_workflow_id,
            workorder_step_id: wostepitem.work_order_workflow_step_id,
            workorder_step_content_note: wostepitem.content_note,
            name: workflowstepsres[0].step_name,
            location: workflowstepsres[0].step_location,
            type: workflowstepsres[0].step_type,
            step_choice,
            numeric_type: workflowstepsres[0].numeric_type,
            numeric_unit: workflowstepsres[0].numeric_unit,
            equipment_required: workflowstepsres[0].equipment_required,
            image_required: workflowstepsres[0].image_required,
            note_required: workflowstepsres[0].note_required,
            transcript_required: workflowstepsres[0].transcript_required,
            step_question: workflowstepsres[0].step_question,
            step_instructions: workflowstepsres[0].step_instructions,
            step_attachments: workflowstepsres[0].step_attachments,
            share_customer: workflowstepsres[0].share_customer,
            share_knowledge_base: workflowstepsres[0].share_knowledge_base,
            read_data_plate: workflowstepsres[0].read_data_plate,
            transcribe_video: workflowstepsres[0].transcribe_video,
            allow_live_recording: workflowstepsres[0].allow_live_recording,
            category: workflowstepsres[0].category,
            group_number: workflowstepsres[0].group_number,
            group_sub_number: workflowstepsres[0].group_sub_number,
            integration_field: workflowstepsres[0].integration_field,
            notification_contacts: workflowstepsres[0].notification_contacts,
            attachment_list: attachmentDetails,
            notes: notesDetails,
            content_note: wostepitem.content_note,
            // choice_result: wostepitem.choice_result,
            choice_result: choiceResdata?.choice_result,
            automation_work_flow_ids:choiceResdata?.work_order_workflow_ids || [],
            automation_workflows_name:choiceResdata?.workflows_name,
            step_required: workflowstepsres[0].step_required,
            resallowNote: notesDetails.workorder_workflow_step_notes.length > 0,
            resallowAttachment: attachmentDetails.length > 0,
            resallowCustomerView: workflowstepsres[0]?.share_customer,
            step_complete: wostepitem?.step_complete || 0,
            series_number: workflowstepsres[0].series_number, //added newly
            line_number: workflowstepsres[0]?.line_number, //added newly
            isWfStepsRemaining: false,
            signature_attribute: workflowstepsres[0]?.signature_attributes ? workflowstepsres[0]?.signature_attributes : {},
          });
        });

        await Promise.all(setPromises);

        // Fetch tags and flag in parallel
        const [workflowtagdetails, flag] = await Promise.all([
          gettagDetails(woworkflowitem.work_order_workflow_id),
          findByRecordeRcentViewExists(
            10,
            woworkflowitem.work_order_workflow_id,
            workflowReferenceTypes().workflow,
            sono,
          ),
        ]);

        // Push to response
        workorderWorkflowResponse.push({
          workflow_id: workflows.workflow_id,
          sponsor_id: workflows.sponsor_id,
          work_order_workflow_id: woworkflowitem.work_order_workflow_id,
          workflow_name: workflows?.name
            ? workflows?.name
            : workflows?.workflow_name,
          workflow_notification_email_list: workflows?.notification_email_list
            ? workflows?.notification_email_list
            : [],
          workflow_team_id_list: workflows.team_id_list,
          workflow_category: workflows?.category ? workflows?.category : 0,
          work_order_label: woworkflowitem.label_workflow,
          workflow_note: woworkflowitem.note,
          isInMemoryBoard: flag,
          line_number: woworkflowitem?.line_number,
          tags: workflowtagdetails.map(tagdetail => ({
            id: tagdetail.tag_id || '',
            workorder_id: sono || '',
            workflow_id: workflows.workflow_id || '',
            workorder_workflow_id: tagdetail.workorder_workflow_id || '',
            workorder_step_id: tagdetail.workorder_step_id || '',
            name: tagdetail.tag_data || '',
            color: tagdetail.color || '',
          })),
          // work_order_steps: work_order_step, //not using anywhere that's why commented
          Workflows_steps: HandleSeriesSubArr(workflow_steps)?.sort((a,b)=>a?.line_number - b?.line_number),
          Equipments: woEquipment,
          intial_Workflows_steps: workflow_steps?.sort((a,b)=>a?.line_number - b?.line_number),
          workflow_complete: woworkflowitem.workflow_complete,
        });

        return workorderWorkflowResponse;
      }),
    );

    return results[0];
  } catch (error) {
    throw error;
  }
};

export const woresponseNonComplited = async (sono, stepCompleted, stepRequired) => {
  try {
    let workorderWorkflowResponse = [];
    let workordworkflowarray = [];
 
    await getWoWorkFlow(MathTruncHandler(sono))
      .then(result => {
        workordworkflowarray = result;
      })
      .catch(error => {});
 
    const results = await Promise.all(
      workordworkflowarray.map(async woworkflowitem => {
        let work_order_step = [];
        let workflow_steps = [];
        let workorderstep = [];
        if (stepRequired) {
          await getRequiredNonCompletedSeriesSteps(
            MathTruncHandler(sono),
            woworkflowitem.work_order_workflow_id,
            stepCompleted,
            stepRequired
          ).then(woworkflowstepRes => {
            workorderstep = woworkflowstepRes;
          });
        } else {
          await getwoworkflowstepNon(
            MathTruncHandler(sono),
            woworkflowitem.work_order_workflow_id,
            stepCompleted
          ).then(woworkflowstepRes => {
            workorderstep = woworkflowstepRes;
          });
        }

        if (workorderstep.length > 0) {
          let workflows = [];
          let woEquipment = [];
          woEquipment = await fetchWOEquipmentDetails(
            woworkflowitem.work_order_workflow_id,
          );

          await getworkflows(woworkflowitem.workflow_id).then(
            workflowresult => {
              workflows = workflowresult[0];
            },
          );

          const setPromises = workorderstep.map(async wostepitem => {
            let workflowsteps = [];
            let workflow_choice = [];

            const fetchWorkflowSteps = getworkflowsteps(
              wostepitem.workflow_step_id,
            );
            const fetchWorkflowChoice = getworkflowstepchoice(
              wostepitem.workflow_step_id,
              wostepitem.sponsor_id,
              workflows.workflow_id,
            );

            const fetchnotesDetails = getnotesDetails(
              MathTruncHandler(sono),
              wostepitem.workorder_workflow_id,
              wostepitem.work_order_workflow_step_id,
            );

            const fetchattachmentDetails = getAttachmentDetails(
              MathTruncHandler(sono),
              wostepitem.workorder_workflow_id,
              wostepitem.work_order_workflow_step_id,
            );

            const workflowstepsres = JSON.parse(wostepitem?.attribute);
            const choiceRes = JSON.parse(wostepitem?.choice_attribute) || [];

            const [
              // workflowstepsres,
              // choiceRes,
              notesDetails,
              attachmentDetails,
            ] = await Promise.all([
              // fetchWorkflowSteps,
              // fetchWorkflowChoice,
              fetchnotesDetails,
              fetchattachmentDetails,
            ]);

            workflowsteps = workflowstepsres[0];
            workflow_choice = choiceRes;

            let step_choice = [];

            if (workflow_choice.length > 0) {
              step_choice = workflow_choice.map(choice => ({
                choice_id: choice.workflow_step_choice_id,
                step_id: choice.workflow_step_id,
                response_workflow_id: choice.response_workflow_id,
                response: choice.response,
                contact_list: choice.contact_list,
                created_by: choice.created_by,
                modified_by: choice.modified_by,
                created_date: choice.created_date,
                modified_date: choice.modified_date,
                image_required: choice.image_required,
                note_required: choice.note_required,
              }));
            }
            // work_order_step.push({
            //   work_order_step_id: wostepitem.work_order_workflow_step_id || '',
            //   content_note: wostepitem.content_note || '',
            //   attachment_list: '',
            // });
            const choiceResdata = JSON.parse(wostepitem?.choice_result) || {};
            workflow_steps.push({
              workflow_step_id: workflowsteps.workflow_step_id,
              workflow_id: workflowsteps.workflow_id,
              work_order_workflow_id: wostepitem.work_order_workflow_id,
              workorder_step_id: wostepitem.work_order_workflow_step_id,
              workorder_step_content_note: wostepitem.content_note,
              name: workflowsteps.step_name,
              location: workflowsteps.step_location,
              type: workflowsteps.step_type,
              step_choice,
              numeric_type: workflowsteps.numeric_type,
              numeric_unit: workflowsteps.numeric_unit,
              equipment_required: workflowsteps.equipment_required,
              image_required: workflowsteps.image_required,
              note_required: workflowsteps.note_required,
              transcript_required: workflowsteps.transcript_required,
              step_question: workflowsteps.step_question,
              step_instructions: workflowsteps.step_instructions,
              step_attachments: workflowsteps.step_attachments,
              share_customer: workflowsteps.share_customer,
              share_knowledge_base: workflowsteps.share_knowledge_base,
              read_data_plate: workflowsteps.read_data_plate,
              transcribe_video: workflowsteps.transcribe_video,
              allow_live_recording: workflowsteps.allow_live_recording,
              category: workflowsteps.category,
              group_number: workflowsteps.group_number,
              group_sub_number: workflowsteps.group_sub_number,
              integration_field: workflowsteps.integration_field,
              notification_contacts: workflowsteps.notification_contacts,
              attachment_list: attachmentDetails,
              notes: notesDetails,
              content_note: wostepitem.content_note,
              // choice_result: wostepitem.choice_result,
              choice_result: choiceResdata?.choice_result,
              automation_work_flow_ids: choiceResdata?.work_order_workflow_ids || [],
              automation_workflows_name: choiceResdata?.workflows_name,
              step_required: workflowsteps.step_required,
              resallowNote:
                notesDetails.workorder_workflow_step_notes.length > 0
                  ? true
                  : false,
              resallowAttachment: attachmentDetails.length > 0 ? true : false,
              resallowCustomerView: workflowsteps?.share_customer,
              step_complete: wostepitem?.step_complete,
              series_number: workflowsteps?.series_number, //added newly
              line_number: workflowsteps?.line_number, //added newly
              isWfStepsRemaining: false,
              signature_attribute: workflowsteps?.signature_attributes ? workflowsteps?.signature_attributes : {},
            });
          });

          await Promise.all(setPromises);
          // ... (Rest of your code)

          const workflowtagdetails = await gettagDetails(
            woworkflowitem.work_order_workflow_id,
          );
          const flag = await findByRecordeRcentViewExists(
            10,
            woworkflowitem.work_order_workflow_id,
            workflowReferenceTypes().workflow,
            MathTruncHandler(sono),
          );
          workorderWorkflowResponse.push({
            workflow_id: workflows.workflow_id,
            sponsor_id: workflows.sponsor_id,
            work_order_workflow_id: woworkflowitem.work_order_workflow_id,
            workflow_name: workflows.workflow_name,
            workflow_notification_email_list: workflows.notification_email_list,
            workflow_team_id_list: workflows.team_id_list,
            workflow_category: workflows.category,
            work_order_label: woworkflowitem.label,
            workflow_note: woworkflowitem.note,
            isInMemoryBoard: flag,
            // eslint-disable-next-line no-undef
            tags: workflowtagdetails.map(tagdetail => ({
              id: tagdetail.tag_id || '',
              workorder_id: MathTruncHandler(sono) || '',
              workflow_id: workflows.workflow_id || '',
              workorder_workflow_id: tagdetail.workorder_workflow_id || '',
              workorder_step_id: tagdetail.workorder_step_id || '',
              name: tagdetail.tag_data || '',
              color: tagdetail.color || '',
            })),
            // work_order_steps: work_order_step, //not using anywhere that's why commented
            Workflows_steps: HandleSeriesSubArr(workflow_steps).flat()?.sort((a,b)=>a?.line_number - b?.line_number),
            Equipments: woEquipment,
            workflow_complete: woworkflowitem.workflow_complete,
          });
        }
        return workorderWorkflowResponse;
      }),
    );

    return results;
  } catch (error) {
    throw error;
  }
};

export const getIncompleteStepsByWorkOrderAndWorkflow = async (
  workOrderID,
  workflowItemID,
  stepCompleted,
  stepRequired,
) => {
  try {
    let workorderWorkflowResponse = [];
    let workordworkflowarray = [];

    await getWoWorkFlowbasedonId(workOrderID, workflowItemID)
      .then(result => {
        workordworkflowarray = result;
      })
      .catch(error => {});

    const results = await Promise.all(
      workordworkflowarray.map(async woworkflowitem => {
        let work_order_step = [];
        let workflow_steps = [];
        let workorderstep = [];
        await getRequiredNonCompletedSeriesSteps(
          workOrderID,
          woworkflowitem.work_order_workflow_id,
          stepCompleted,
          stepRequired,
        ).then(woworkflowstepRes => {
          workorderstep = woworkflowstepRes;
        });

        if (workorderstep.length > 0) {
          let workflows = [];
          let woEquipment = [];
          woEquipment = await fetchWOEquipmentDetails(
            woworkflowitem.work_order_workflow_id,
          );

          await getworkflows(woworkflowitem.workflow_id).then(
            workflowresult => {
              workflows = workflowresult[0];
            },
          );

          const setPromises = workorderstep.map(async wostepitem => {
            let workflowsteps = [];
            let workflow_choice = [];

            const fetchWorkflowSteps = await getworkflowsteps(
              wostepitem.workflow_step_id,
            );
            const fetchWorkflowChoice = getworkflowstepchoice(
              wostepitem.workflow_step_id,
              wostepitem.sponsor_id,
              workflows.workflow_id, //added
            );

            const fetchnotesDetails = getnotesDetails(
              workOrderID,
              wostepitem.workorder_workflow_id,
              wostepitem.work_order_workflow_step_id,
            );

            const fetchattachmentDetails = getAttachmentDetails(
              workOrderID,
              wostepitem.workorder_workflow_id,
              wostepitem.work_order_workflow_step_id,
            );

            const workflowstepsres = JSON.parse(wostepitem?.attribute);
            const choiceRes = JSON.parse(wostepitem?.choice_attribute) || [];

            const [
              // workflowstepsres,
              // choiceRes,
              notesDetails,
              attachmentDetails,
            ] = await Promise.all([
              // fetchWorkflowSteps,
              // fetchWorkflowChoice,
              fetchnotesDetails,
              fetchattachmentDetails,
            ]);

            workflowsteps = workflowstepsres[0];
            workflow_choice = choiceRes;

            let step_choice = [];

            if (workflow_choice.length > 0) {
              step_choice = workflow_choice.map(choice => ({
                choice_id: choice.workflow_step_choice_id,
                step_id: choice.workflow_step_id,
                response_workflow_id: choice.response_workflow_id,
                response: choice.response,
                contact_list: choice.contact_list,
                created_by: choice.created_by,
                modified_by: choice.modified_by,
                created_date: choice.created_date,
                modified_date: choice.modified_date,
                image_required: choice.image_required,
                note_required: choice.note_required,
              }));
            }
            work_order_step.push({
              work_order_step_id: wostepitem.work_order_workflow_step_id || '',
              content_note: wostepitem.content_note || '',
              attachment_list: '',
            });
         const choiceResdata = JSON.parse(wostepitem?.choice_result) || {};
            workflow_steps.push({
              workflow_step_id: workflowsteps.workflow_step_id,
              workflow_id: workflowsteps.workflow_id,
              work_order_workflow_id: wostepitem.work_order_workflow_id,
              workorder_step_id: wostepitem.work_order_workflow_step_id,
              workorder_step_content_note: wostepitem.content_note,
              name: workflowsteps.step_name,
              location: workflowsteps.step_location,
              type: workflowsteps.step_type,
              step_choice,
              numeric_type: workflowsteps.numeric_type,
              numeric_unit: workflowsteps.numeric_unit,
              equipment_required: workflowsteps.equipment_required,
              image_required: workflowsteps.image_required,
              note_required: workflowsteps.note_required,
              transcript_required: workflowsteps.transcript_required,
              step_question: workflowsteps.step_question,
              step_instructions: workflowsteps.step_instructions,
              step_attachments: workflowsteps.step_attachments,
              share_customer: workflowsteps.share_customer,
              share_knowledge_base: workflowsteps.share_knowledge_base,
              read_data_plate: workflowsteps.read_data_plate,
              transcribe_video: workflowsteps.transcribe_video,
              allow_live_recording: workflowsteps.allow_live_recording,
              category: workflowsteps.category,
              group_number: workflowsteps.group_number,
              group_sub_number: workflowsteps.group_sub_number,
              integration_field: workflowsteps.integration_field,
              notification_contacts: workflowsteps.notification_contacts,
              attachment_list: attachmentDetails,
              notes: notesDetails,
              content_note: wostepitem.content_note,
              // choice_result: wostepitem.choice_result,
              choice_result: choiceResdata?.choice_result,
              automation_work_flow_ids: choiceResdata?.work_order_workflow_ids || [],
              automation_workflows_name: choiceResdata?.workflows_name,
              step_required: workflowsteps.step_required,
              resallowNote:
                notesDetails.workorder_workflow_step_notes.length > 0
                  ? true
                  : false,
              resallowAttachment: attachmentDetails.length > 0 ? true : false,
              resallowCustomerView: workflowsteps?.share_customer,
              step_complete: wostepitem?.step_complete
                ? wostepitem?.step_complete
                : 0,
              series_number: workflowsteps?.series_number, //added newly
              line_number: wostepitem?.line_number, //added newly
              isWfStepsRemaining: [0, false, null, undefined].includes(
                wostepitem?.step_complete,
              ),
              signature_attribute: workflowsteps?.signature_attributes ? workflowsteps?.signature_attributes : {},
            });
          });

          await Promise.all(setPromises);
          // ... (Rest of your code)

          const workflowtagdetails = await gettagDetails(
            woworkflowitem.work_order_workflow_id,
          );
          const flag = await findByRecordeRcentViewExists(
            10, //viewtype
            woworkflowitem.work_order_workflow_id, //refid
            workflowReferenceTypes().workflow, //reftype
            workOrderID,
          );

          workorderWorkflowResponse.push({
            workflow_id: workflows.workflow_id,
            sponsor_id: workflows.sponsor_id,
            work_order_workflow_id: woworkflowitem.work_order_workflow_id,
            workflow_name: workflows.workflow_name,
            workflow_notification_email_list: workflows.notification_email_list,
            workflow_team_id_list: workflows.team_id_list,
            workflow_category: workflows.category,
            work_order_label: woworkflowitem.label,
            workflow_note: woworkflowitem.note,
            isInMemoryBoard: flag,
            // eslint-disable-next-line no-undef
            tags: workflowtagdetails.map(tagdetail => ({
              id: tagdetail.tag_id || '',
              workorder_id: workOrderID || '',
              workflow_id: workflows.workflow_id || '',
              workorder_workflow_id: tagdetail.workorder_workflow_id || '',
              workorder_step_id: tagdetail.workorder_step_id || '',
              name: tagdetail.tag_data || '',
              color: tagdetail.color || '',
            })),
            // work_order_steps: work_order_step, 
            intial_Workflows_steps: workflow_steps?.sort((a,b)=>a?.line_number - b?.line_number),
            // Workflows_steps: workflow_steps,
            Workflows_steps: (() => {
              const steps = HandleSeriesSubArr(workflow_steps)?.sort((a,b)=>a?.line_number - b?.line_number);
              return Array.isArray(steps) &&
                steps.some(item => Array.isArray(item))
                ? steps.flat()
                : steps;
            })(),
            Equipments: woEquipment,
            workflow_complete: woworkflowitem.workflow_complete,
          });
        }

        return workorderWorkflowResponse;
      }),
    );

    return results;
  } catch (error) {
    throw error;
  }
};

export const getIncompleteStepsBySeriesNumber = async (
  sono,
  WoWorkflowId,
  series_number,
  val,
) => {
  try {
    const workorderSteps = await getNonCompletedWorkflowStepLevel(
      sono,
      WoWorkflowId,
      false, // stepCompleted condition
      val, // stepRequired condition
      series_number,
    );

    if (workorderSteps.length === 0) {
      return []; // Return empty array if no steps found
    }

    const workflowSteps = await Promise.all(
      workorderSteps.map(async step => {
        const workflowstepsres = JSON.parse(step?.attribute);
        const choiceRes = JSON.parse(step?.choice_attribute) || [];
        const [
          notesDetails,
          attachmentDetails,
        ] = await Promise.all([
          getnotesDetails(
            sono,
            step.workorder_workflow_id,
            step.work_order_workflow_step_id,
          ),
          getAttachmentDetails(
            sono,
            step.workorder_workflow_id,
            step.work_order_workflow_step_id,
          ),
        ]);
        const workflowStepDetails = workflowstepsres[0];
        const stepChoices = choiceRes;

        const step_choice = stepChoices.map(choice => ({
          choice_id: choice.workflow_step_choice_id,
          step_id: choice.workflow_step_id,
          response_workflow_id: choice.response_workflow_id,
          response: choice.response,
          contact_list: choice.contact_list,
          created_by: choice.created_by,
          modified_by: choice.modified_by,
          created_date: choice.created_date,
          modified_date: choice.modified_date,
          image_required: choice.image_required,
          note_required: choice.note_required,
        }));

        const choiceResdata = JSON.parse(step?.choice_result) || {};

        return {
          workflow_step_id: workflowStepDetails?.workflow_step_id,
          workflow_id: workflowStepDetails?.workflow_id,
          work_order_workflow_id: step.work_order_workflow_id,
          workorder_step_id: step.work_order_workflow_step_id,
          workorder_step_content_note: step.content_note,
          name: workflowStepDetails?.step_name,
          location: workflowStepDetails?.step_location,
          type: workflowStepDetails?.step_type,
          step_choice,
          numeric_type: workflowStepDetails?.numeric_type,
          numeric_unit: workflowStepDetails?.numeric_unit,
          equipment_required: workflowStepDetails?.equipment_required,
          image_required: workflowStepDetails?.image_required,
          note_required: workflowStepDetails?.note_required,
          transcript_required: workflowStepDetails?.transcript_required,
          step_question: workflowStepDetails?.step_question,
          step_instructions: workflowStepDetails?.step_instructions,
          step_attachments: workflowStepDetails?.step_attachments,
          share_customer: workflowStepDetails?.share_customer,
          share_knowledge_base: workflowStepDetails?.share_knowledge_base,
          read_data_plate: workflowStepDetails?.read_data_plate,
          transcribe_video: workflowStepDetails?.transcribe_video,
          allow_live_recording: workflowStepDetails?.allow_live_recording,
          category: workflowStepDetails?.category,
          group_number: workflowStepDetails?.group_number,
          group_sub_number: workflowStepDetails?.group_sub_number,
          integration_field: workflowStepDetails?.integration_field,
          notification_contacts: workflowStepDetails?.notification_contacts,
          attachment_list: attachmentDetails,
          notes: notesDetails,
          content_note: step.content_note,
          // choice_result: step.choice_result,
          choice_result: choiceResdata?.choice_result,
          automation_work_flow_ids:choiceResdata?.work_order_workflow_ids || [],
          automation_workflows_name:choiceResdata?.workflows_name,
          step_required: workflowStepDetails?.step_required,
          resallowNote: notesDetails.workorder_workflow_step_notes.length > 0,
          resallowAttachment: attachmentDetails.length > 0,
          resallowCustomerView: workflowStepDetails?.share_customer,
          step_complete: step.step_complete ?? 0,
          series_number: workflowStepDetails?.series_number,
          line_number: workflowStepDetails?.line_number,
          isWfStepsRemaining: [0, false, null, undefined].includes(
            step?.step_complete,
          ),
          signature_attribute: workflowStepDetails?.signature_attributes ? workflowStepDetails?.signature_attributes : {},
        };
      }),
    );

    return HandleSeriesSubArrChildrenOnly(workflowSteps)?.sort((a,b)=> a?.line_number - b?.line_number); // Apply handling for series data
  } catch (error) {
    console.error('Error in getIncompleteStepsByStepIdAndWorkflow:', error);
    throw error;
  }
};

export const HandleSeriesSubArrChildrenOnly = data => {
  if (!Array.isArray(data) || data.length === 0) return [];

  const groupedData = data.reduce(
    (acc, item) => {
      if (item?.series_number === null || item?.series_number === undefined) {
        acc.nullSeries.push(item);
      } else {
        if (!acc.grouped[item.series_number]) {
          acc.grouped[item.series_number] = [];
        }
        acc.grouped[item.series_number].push(item);
      }
      return acc;
    },
    {grouped: {}, nullSeries: []},
  );

  const groupedResult = Object.values(groupedData.grouped).map(group => {
    const parent = group.find(item => item?.type === 'Create Series');

    // If parent exists, return its children; otherwise, return entire group
    const children = parent
      ? group.filter(
          item =>
            item?.type !== 'Create Series' &&
            item.series_number === parent.series_number,
        )?.sort((a,b)=>a?.line_number - b?.line_number)
      : group;

    return children;
  });

  // Convert null series items to empty arrays (if that's the desired behavior)
  const nullSeriesResult = groupedData.nullSeries.map(item => []);

  // Combine and flatten the results
  return [...groupedResult, ...nullSeriesResult].flat();
};




export const getWoFlowStepAndType = async (sono, WoWfId) => {
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

  // Minimal SQL: no CTEs, no JSON1 functions.
  const sql = `SELECT
      wows.work_order_workflow_step_id,
      wows.workflow_step_id,
      wows.choice_attribute,
      wows.step_complete,
      wows.line_number AS wows_line_number,
      wows.attribute,

      -- Base fallback values from workflow_step (if workflow_step_id is present)
      ws.step_name      AS base_step_name,
      ws.step_type      AS base_step_type,
      ws.step_required  AS base_step_required,
      ws.series_number  AS base_series_number

    FROM work_order_workflow_step wows
    LEFT JOIN workflow_step ws
      ON ws.workflow_step_id = wows.workflow_step_id
    WHERE wows.work_order_id = ?
      AND wows.work_order_workflow_id = ?
      AND wows.sponsor_id = ?
    ORDER BY wows.line_number ASC, wows.work_order_workflow_step_id ASC;`;

  const params = [
    MathTruncHandler(sono),
    MathTruncHandler(WoWfId),
    MathTruncHandler(loggedInSponsor),
  ];

  return new Promise((resolve) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          sql,
          params,
          (_, { rows }) => {
            // Helpers
            const toInt = (v, d = 0) => {
              const n = Number(v);
              return Number.isFinite(n) ? n : d;
            };
            const normalizeRequiredInt = (v, d = 0) => {
              // Accept true/false, 'true'/'false', '1'/'0', 1/0; default d
              if (v === true || v === 'true' || v === 1 || v === '1') return 1;
              if (v === false || v === 'false' || v === 0 || v === '0') return 0;
              return toInt(v, d) ? 1 : 0;
            };
            const parseAttr = (attribute) => {
              if (!attribute) return {};
              try {
                const obj = JSON.parse(attribute);
                if (Array.isArray(obj)) return obj[0] || {};
                return obj || {};
              } catch {
                return {};
              }
            };

            // Pass 1 — collect template IDs of automation-nested steps.
            // Parent steps encode nested sub-step template IDs inside
            // choice_attribute as reference_object entries with referencetype 51.
            // These sub-steps are not directly completable and must not appear
            // in the "Open Steps Remaining" modal.
            const nestedWorkflowStepIds = new Set();
            for (let j = 0; j < rows.length; j++) {
              const r = rows.item(j);
              try {
                const choiceAttr = JSON.parse(r.choice_attribute);
                if (!Array.isArray(choiceAttr)) continue;
                for (const choice of choiceAttr) {
                  if (!Array.isArray(choice.reference_object)) continue;
                  for (const ref of choice.reference_object) {
                    if (ref.referencetype === 51 && Array.isArray(ref.reference_ids)) {
                      for (const id of ref.reference_ids) {
                        nestedWorkflowStepIds.add(Number(id));
                      }
                    }
                  }
                }
              } catch {}
            }

            // Pass 2 — collect normalized rows, skipping automation sub-steps
            const normalized = [];
            for (let i = 0; i < rows.length; i++) {
              const r = rows.item(i);

              // Skip steps whose template ID was declared as a nested automation
              // sub-step by a parent step's choice_attribute (referencetype 51).
              if (nestedWorkflowStepIds.size > 0 &&
                  nestedWorkflowStepIds.has(Number(r.workflow_step_id))) {
                continue;
              }

              const a = parseAttr(r.attribute);

              const step_name =
                (a.step_name ?? r.base_step_name ?? '') || '';

              const step_type =
                (a.step_type ?? r.base_step_type ?? '') || '';

              // Top-level: we’ll use boolean (!!) later; keep base int here
              const step_required_int =
                normalizeRequiredInt(a.step_required, r.base_step_required ?? 0);

              const series_number =
                toInt(a.series_number ?? r.base_series_number ?? 0, 0);

              const line_number =
                toInt(a.line_number ?? r.wows_line_number ?? 0, 0);

              normalized.push({
                work_order_workflow_step_id: r.work_order_workflow_step_id,
                step_name,
                step_type,
                step_required_int,
                series_number,
                step_complete: r.step_complete || 0,
                line_number,
              });
            }

            // Build result: parents (CREATE SERIES) + series_number=0 items
            const result = [];
            const seriesMap = new Map(); // series_number -> { parents: [], children: [] }

            // First pass: bucket by series_number and type
            for (const n of normalized) {
              const typeU = (n.step_type || '').trim().toUpperCase();

              if ((n.series_number || 0) === 0) {
                // Non-series top-level
                result.push({
                  workorder_step_id: n.work_order_workflow_step_id,
                  step_name: n.step_name || '',
                  step_type: n.step_type || '',
                  step_required: !!n.step_required_int, // boolean at top-level (unchanged)
                  series_number: 0,
                  step_complete: n.step_complete || 0,
                  line_number: n.line_number || 0,
                  children: [],
                });
                continue;
              }

              // Series rows
              if (!seriesMap.has(n.series_number)) {
                seriesMap.set(n.series_number, { parents: [], children: [] });
              }
              const bucket = seriesMap.get(n.series_number);

              if (typeU === 'CREATE SERIES') {
                bucket.parents.push(n);
              } else {
                bucket.children.push(n);
              }
            }

            // Ensure deterministic order: sort children + parents by line_number, then id
            const sortByLineAndId = (arr) =>
              arr.sort((a, b) =>
                a.line_number - b.line_number ||
                a.work_order_workflow_step_id - b.work_order_workflow_step_id
              );

            for (const [seriesNo, bucket] of seriesMap.entries()) {
              sortByLineAndId(bucket.children);
              sortByLineAndId(bucket.parents);

              const childObjs = bucket.children.map((c) => ({
                work_order_workflow_step_id: c.work_order_workflow_step_id,
                step_name: c.step_name || '',
                step_type: c.step_type || '',
                step_required: c.step_required_int, // children keep 0/1 (unchanged)
                line_number: c.line_number || 0,
                step_complete: c.step_complete || 0,
              }));

              for (const p of bucket.parents) {
                result.push({
                  workorder_step_id: p.work_order_workflow_step_id,
                  step_name: p.step_name || '',
                  step_type: p.step_type || '',
                  step_required: !!p.step_required_int, // boolean at top-level (unchanged)
                  series_number: seriesNo,
                  step_complete: p.step_complete || 0,
                  line_number: p.line_number || 0,
                  children: childObjs,
                });
              }
            }

            // Final: enforce overall order for returned array (line_number, id)
            // result.sort((a, b) =>
            //   (a.children?.length ? a.children[0]?.line_number || a.series_number || 0 : a.series_number || a.step_complete || a.series_number || 0), // no-op; keep deterministic but mainly using push order
            // );

            // If you prefer strict ordering by parent line_number:
            // result.sort((a, b) =>
            //   (a.series_number === 0 ? a.children.length ? a.children[0].line_number : 0 : normalized.find(r => r.work_order_workflow_step_id === a.workorder_step_id)?.line_number || 0)
            //   -
            //   (b.series_number === 0 ? b.children.length ? b.children[0].line_number : 0 : normalized.find(r => r.work_order_workflow_step_id === b.workorder_step_id)?.line_number || 0)
            // );

            resolve(result);
          },
          (tx, error) => {
            console.error('SQL ERROR in getWoFlowStepAndType →', {
              message: error?.message || String(error),
              code: error?.code,
              sql,
              params,
            });
            resolve([]); // keep app alive
          }
        );
      },
      (transactionError) => {
        console.error('Transaction error in getWoFlowStepAndType', transactionError);
        resolve([]);
      }
    );
  });
};




export const checkWorkflowCompletion = async (sono, workflowId) => {
  try {
    //  Fetch workflow steps
    const workorderstep = await getwoworkflowstep(sono, workflowId).catch(
      () => [],
    );

    //  Extract only required fields
    const workflowData = {
      Workflows_steps: workorderstep.map(step => ({
        workflow_id: step.workflow_id,
        step_complete: step.step_complete,
        work_order_workflow_step_id: step.work_order_workflow_step_id,
        work_order_workflow_id: step.work_order_workflow_id,
        work_order_id: step.work_order_id,
      })),
    };

    return workflowData; //  Return true only if all steps are 1
  } catch (error) {
    console.error('Error checking workflow completion:', error);
    return false; //  Return false if there's an error
  }
};

export const HandleSeriesSubChildrenOnly = data => {
  //  Group steps by `series_number`
  const groupedData = data.reduce((acc, item) => {
    if (!acc[item.series_number]) {
      acc[item.series_number] = [];
    }
    acc[item.series_number].push(item);
    return acc;
  }, {});

  //  Extract only child steps by removing items where `step_type === 'Create Series'`
  const groupedResult = Object.values(groupedData).flatMap(group => {
    const parent = group.find(item => item?.step_type === 'Create Series'); // Identify parent step
    const children = group.filter(item => item?.step_type !== 'Create Series'); // Keep only children

    return parent ? children : []; // Return children if a parent exists
  });

  return groupedResult; //  Returns only child steps
};

export const getSeriesCompletedstepsFormatted = async (step, sono) => {
  const {series_number, work_order_workflow_id} = step;
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    const isNested = Number(work_order_workflow_id) === 0;

    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT
              ws.workflow_step_id, ws.workflow_id, ws.series_number, ws.step_name,
              ws.step_required, ws.image_required, ws.note_required, ws.step_type,
              wows.work_order_workflow_step_id, wows.work_order_workflow_id,
              wows.work_order_id, wows.step_complete
           FROM workflow_step ws
           JOIN work_order_workflow_step wows
               ON ws.workflow_step_id = wows.workflow_step_id
           WHERE ws.series_number = ? AND ${isNested ? 'wows.work_order_id = ?' : 'wows.work_order_workflow_id = ?'}
                 AND wows.sponsor_id = ?
           ORDER BY ws.line_number ASC`,
          [series_number, isNested ? MathTruncStringHandler(sono) : work_order_workflow_id, loggedInSponsor],
          (innerTx, res) => {
            if (res.rows.length === 0) {
              console.warn('No workflow steps found for:', {
                series_number,
                work_order_workflow_id,
              });
              return resolve({Workflows_steps: []});
            }

            const workflowsteps = Array.from(
              {length: res.rows.length},
              (_, i) => res.rows.item(i),
            );

            //  Filter out child steps only
            const filteredSteps = HandleSeriesSubChildrenOnly(workflowsteps);

            //  Format output to match expected structure, including `step_type`
            resolve({
              Workflows_steps: filteredSteps.map(step => ({
                workflow_id: step.workflow_id,
                step_complete: step.step_complete,
                work_order_workflow_id: step.work_order_workflow_id,
                workorder_step_id: step.work_order_workflow_step_id,
                work_order_id: step.work_order_id,
                step_type: step.step_type, //  Added step_type here
              })),
            });
          },
          (_tx, error) => {
            console.error('SQL Error:>>>>', error);
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    console.error('Error fetching workflow steps:', error);
    throw error;
  }
};


export const getNonCompletedWorkflowStepLevelForCheck = async (
  step,
  stepChoice,
  sono,
) => {
  const { work_order_workflow_id, series_number } = step;

  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        const query = `
          SELECT
            work_order_workflow_step_id,
            step_complete,
            line_number,
            attribute
          FROM work_order_workflow_step
          WHERE work_order_id = ?
            AND work_order_workflow_id = ?
            AND sponsor_id = ?
            AND (attribute IS NULL OR attribute NOT LIKE '%"step_type":"Create Series"%')
          ORDER BY CAST(line_number AS INTEGER) ASC, work_order_workflow_step_id ASC;
        `;

        const params = [
          MathTruncStringHandler(sono),
          MathTruncStringHandler(work_order_workflow_id),
          loggedInSponsor,
        ];

        tx.executeSql(
          query,
          params,
          (_tx, res) => {
            const rows = [];
            for (let i = 0; i < res.rows.length; i++) rows.push(res.rows.item(i));

            const parsed = [];
            for (const row of rows) {
              let a = {};
              try {
                const raw = JSON.parse(row.attribute);
                a = Array.isArray(raw) ? (raw[0] ?? {}) : (raw ?? {});
              } catch (error) {
                continue;
              }

              const typeU = String(a?.step_type ?? '').trim().toUpperCase();
              if (typeU === 'CREATE SERIES') continue;

              const attrSeries = Number(a?.series_number ?? 0) || 0;
              if (attrSeries !== Number(series_number) || Number.isNaN(attrSeries)) continue;

              const safeLine =
                Number(a?.line_number) ?? (Number(row?.line_number) || 2147483647);

              parsed.push({
                safeLine,
                step_name: a?.step_name ?? '',
                step_type: a?.step_type ?? '',
                step_required: a?.step_required ?? 0,
                step_complete: row.step_complete == 1 ? 1 : 0,
              });
            }

            parsed.sort((a, b) => a.safeLine - b.safeLine);
            const results = parsed.map(({ safeLine, ...rest }) => rest);

            resolve(results);
          },
          (_tx, err) => reject(err),
        );
      });
    });
  } catch (error) {
    console.error('Function error:', error);
    throw error;
  }
};



export const getResponseWorkflow = async (workflow_step_choice_id) => {
  if (!workflow_step_choice_id) return [];

  const query = 'SELECT response_workflow_id FROM workflow_step_choice WHERE workflow_step_choice_id = ?';
  const params = [Number(workflow_step_choice_id)];

  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          query,
          params,
          (_, results) => {
            const rows = results.rows;
            if (!rows.length) return resolve([]);

            const data = Array.from({ length: rows.length }, (_, i) => {
              const row = rows.item(i);
              let response_workflow_id = [];

              if (row.response_workflow_id) {
                try {
                  response_workflow_id = JSON.parse(row.response_workflow_id);
                } catch {
                  response_workflow_id = [];
                }
              }

              return { response_workflow_id };
            });

            resolve(data);
          },
          (_, error) => {
            reject(error);
            return false; // prevent default error logging
          }
        );
      });
    } catch (err) {
      reject(err);
    }
  });
};

// INSERT OR REPLACE the nested sub-step rows returned by the server after a Yes/No choice.
// Using INSERT OR REPLACE avoids PK conflicts on re-click (row already exists with that ID)
// and handles first-click (row doesn't exist yet) without needing template rows in the DB.
export const insertNestedWOSteps = (stepRows, parent) => {
  // Complete Form steps with no form linked are never stored on the device
  const { kept: steps } = splitUnlinkedCompleteFormSteps(stepRows, 'insertNestedWOSteps');
  if (!Array.isArray(steps) || steps.length === 0) { return Promise.resolve(); }
  return new Promise((resolve, reject) => {
    workflowDb(sqliteDb, parent).transaction(tx => {
      let done = 0;
      const total = steps.length;
      for (const data of steps) {
        tx.executeSql(
          `INSERT OR REPLACE INTO work_order_workflow_step (
            work_order_workflow_step_id, work_order_id, workflow_step_id,
            content_note, attachment_id_list, created_by, modified_by,
            created_date, modified_date, sponsor_id, work_order_workflow_id,
            choice_result, step_complete, line_number, workflow_id,
            exchangeId, uuid_id, attribute, choice_attribute
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            MathTruncStringHandler(data.work_order_workflow_step_id),
            MathTruncStringHandler(data.work_order_id),
            Number(data.workflow_step_id ?? null),
            data.content_note ?? null,
            data.attachment_id_list ?? null,
            Number(data.created_by ?? null),
            Number(data.modified_by ?? null),
            data.created_date ?? null,
            data.modified_date ?? null,
            Number(data.sponsor_id ?? null),
            MathTruncStringHandler(data.work_order_workflow_id ?? 0),
            data.choice_result ? JSON.stringify(data.choice_result) : null,
            Number(data.step_complete) ? 1 : 0,
            Number(data.line_number ?? null),
            Number(data.workflow_id ?? null),
            0,
            data.uuid ?? null,
            JSON.stringify(data.attribute ?? []),
            JSON.stringify(data.choice_attribute ?? []),
          ],
          () => { done++; if (done === total) { resolve(); } },
          (_, err) => { reject(err ?? new Error('insertNestedWOSteps SQL error')); return false; }
        );
      }
    });
  });
};

// Offline equivalent of the server's steps_inserted response: builds and inserts UUID-based
// wostep rows for a newly-selected choice's referencetype-51 template step ids, using the same
// template lookups (getworkflowsteps/getworkflowstepchoice) and insert path (insertNestedWOSteps)
// the rest of the codebase already relies on. Returns the generated uuids (the new wostepsids).
const getSeriesChildTemplateStepIds = (workflowId, seriesNumber) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT workflow_step_id FROM workflow_step
         WHERE workflow_id = ? AND series_number = ? AND step_type != 'Create Series'`,
        [MathTruncStringHandler(workflowId), Number(seriesNumber)],
        (_tx, RES) => {
          const ids = [];
          for (let i = 0; i < RES.rows.length; i++) {
            ids.push(Number(RES.rows.item(i).workflow_step_id));
          }
          resolve(ids);
        },
        (_tx, error) => reject(error),
      );
    });
  });

export const buildOfflineWosteps = async (sono, templateStepIds) => {
  if (!Array.isArray(templateStepIds) || templateStepIds.length === 0) { return []; }

  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const techId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  const today = new Date().toISOString();
  const newIds = [];
  const steps = [];

  // reference_ids only names a nested series' "Create Series" step. Its children
  // share its series_number and are not listed, so add them here, the way the
  // server includes them in the parent's wostepsids.
  // A Set, so a template id listed twice (or a series child also listed
  // explicitly) yields one wostep, not a duplicate rendered twice.
  const uniqueTemplateStepIds = [...new Set(templateStepIds.map(Number))];
  const expandedTemplateStepIds = new Set(uniqueTemplateStepIds);
  for (const templateStepId of uniqueTemplateStepIds) {
    const templateRow = (await getworkflowsteps(templateStepId))?.[0];
    if (templateRow?.step_type === 'Create Series' && templateRow.series_number != null) {
      const childIds = await getSeriesChildTemplateStepIds(templateRow.workflow_id, templateRow.series_number);
      for (const childId of childIds) {
        expandedTemplateStepIds.add(childId);
      }
    }
  }

  for (const templateStepId of expandedTemplateStepIds) {
    const templateRows = await getworkflowsteps(templateStepId);
    const templateRow = templateRows?.[0];
    if (!templateRow) { continue; }

    let signatureAttributes = {};
    try {
      signatureAttributes = templateRow.signature_attributes ? JSON.parse(templateRow.signature_attributes) : {};
    } catch {
      signatureAttributes = {};
    }

    const normalizedTemplate = {
      ...templateRow,
      signature_attributes: signatureAttributes,
      step_required: templateRow.step_required === 1,
      note_required: templateRow.note_required === 1,
      image_required: templateRow.image_required === 1,
    };

    const templateChoices = await getworkflowstepchoice(templateStepId, sponsorId, templateRow.workflow_id);

    // Not generateUuiduuidv4: it repeats within a millisecond, so two nested
    // steps built in this loop could share an id and render as duplicates.
    const uuid = generateUniqueUuid32();
    newIds.push(uuid);
    steps.push({
      work_order_workflow_step_id: uuid,
      uuid: uuid,
      work_order_id: sono,
      workflow_step_id: templateRow.workflow_step_id,
      workflow_id: templateRow.workflow_id,
      content_note: '',
      attachment_id_list: null,
      created_by: techId,
      modified_by: techId,
      created_date: today,
      modified_date: today,
      sponsor_id: sponsorId,
      work_order_workflow_id: 0,
      choice_result: null,
      step_complete: 0,
      line_number: templateRow.line_number,
      attribute: [normalizedTemplate],
      choice_attribute: templateChoices,
    });
  }

  if (steps.length > 0) {
    await insertNestedWOSteps(steps);
  }

  return newIds;
};

// work_order_workflow_id intentionally removed from WHERE — the template step may be stored
// under a different work_order_workflow_id than what the server returns, causing 0 rows affected.
// Uniqueness is guaranteed by (work_order_id, sponsor_id, workflow_step_id) per work order.
export const syncNestedStepId = (sono, workflow_step_id, newWorkOrderStepId) => {
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE work_order_workflow_step SET work_order_workflow_step_id = ? WHERE workflow_step_id = ? AND work_order_id = ? AND sponsor_id = ?',
        [
          MathTruncStringHandler(newWorkOrderStepId),
          MathTruncStringHandler(workflow_step_id),
          MathTruncStringHandler(sono),
          Number(loggedInSponsor),
        ],
        (_, res) => { resolve(res); },
        (_, err) => { reject(err); return false; },
      );
    });
  });
};

export const checkForIncompletedSteps = async step => {
  try {
    const toId = value => {
      if (value === null || value === undefined || value === '') { return null; }
      const num = Number(value);
      return Number.isFinite(num) ? String(Math.trunc(num)) : String(value).trim();
    };

    const currentStepId = toId(step?.workorder_step_id);
    if (currentStepId === null) { return false; }

    const { stepsById } = useWorkflowDataStore.getState();
    const allSteps = Object.values(stepsById);

    const workflowId = toId(step?.work_order_workflow_id);
    const effectiveWorkflowId = workflowId && workflowId !== '0'
      ? workflowId
      : toId(step?.parent_work_order_workflow_id);

    if (effectiveWorkflowId === null) { return false; }

    const excludedStepIds = new Set([currentStepId]);
    let foundNewAncestor = true;
    while (foundNewAncestor) {
      foundNewAncestor = false;
      for (const s of allSteps) {
        const sId = toId(s?.workorder_step_id);
        if (sId === null || excludedStepIds.has(sId)) { continue; }
        if ((s?.wostepsids || []).some(id => excludedStepIds.has(toId(id)))) {
          excludedStepIds.add(sId);
          foundNewAncestor = true;
        }
      }
    }
 
    return allSteps.some(s => {
      const sId = toId(s?.workorder_step_id);
      if (excludedStepIds.has(sId)) { return false; }
      const inWorkflow =
        toId(s?.work_order_workflow_id) === effectiveWorkflowId ||
        toId(s?.parent_work_order_workflow_id) === effectiveWorkflowId;
      if (!inWorkflow) { return false; }
      return !!s?.step_required && s?.step_complete !== 1;
    });
  } catch (error) {
    console.error('checkForIncompletedSteps failed:', error);
  }
};
