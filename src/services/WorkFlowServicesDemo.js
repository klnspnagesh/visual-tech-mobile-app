import {Platform, Alert} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {v4 as uuidv4} from 'uuid';
import db from '../sqlDatabase/SqliteMainDb';
import { ContentTypes, tableName, transactionType } from '../utils/constants';
import { generateUuidV32 } from './Uuid';
import { insertTransactionFromObject, priorityValc } from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import Environment from '../config/Environment';
import { MathTruncStringHandler, idVariants } from '../components/MathTruncHandler';
import { updateWorkflowNote } from '../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { isMultiFlag, parseList, renumberFormField, sameId } from './WorkFlowService';

export const addWorkflowSummaryFromUuid = async (
  body,
  token,
  sono,
  selOptions,
) => {
  let mobileTranslog;
  let workflowData = [];
  let uuidResponse;

  try {
    // 1. Add workflows with steps
    workflowData = await addWorkflow(selOptions, token, body?.uuid, sono);

    // 2. Insert transaction log
    //   if (isConnected) {
    //     const createdDate = new Date().toISOString();
    //     const transactionId = await insertMobileTransLog(
    //       body.device_local_db_id,
    //       body.device_id,
    //       body.action,
    //       token.id,
    //       body.reference_type,
    //       body.data,
    //       createdDate,
    //       createdDate,
    //       token.sponsor,
    //     );

    //   // 3. Update transaction log record_id with workflow IDs
    //   if (transactionId) {
    //     const workflowIds = workflowData.map(wf => wf.workflow_id).join(',');
    //     await updateMobileTransLog(transactionId, workflowIds);
    //   } else {
    //     throw new Error('Transaction log creation failed.');
    //   }

    //   // 4. Insert UUID entry
    //   uuidResponse = await insertUUIDEntry(
    //     token.sponsor,
    //     uuid,
    //     createdDate,
    //     createdDate,
    //     token.id,
    //     workflowData.map(wf => wf.workflow_id).join(','),
    //     transactionId,
    //   );
    // }
  } catch (error) {
    console.error('[WorkFlowCreationService] addWorkflowSummaryFromUuid failed:', error);
  }

  return {
    workflowData,
    uuidResponse,
    mobileTranslog,
  };
};

const generateUuid = () => {
  return uuidv4().replace(/-/g, '');
};

async function addWorkflow(data, token, uuid, sono) {
  const today = new Date().toISOString();
  const workflowData = [];
  const uuidSet = new Set();
  const failures = [];
  const multiWorkflowForms = await getMultiWorkflowForms();

  for (const workflow of data) {
    try {
      let attributesWorkFlow = [];
      attributesWorkFlow = await getAttributeWorkFlowWithWfId(
        workflow?.workflow_id,
      );
      // Added from a step's "Multi Workflow" button: counted before this copy is inserted
      const copyNumber = isMultiFlag(workflow?.multi_workflow)
        ? Math.max(await countWorkOrderWorkflows(sono, workflow?.workflow_id), 1)
        : 0;
      // A "Multi Workflow" copy has no line number: last on the work order, like the API
      const lineNumber =
        copyNumber && workflow?.line_number == null
          ? (await getMaxWorkflowLineNumber(sono)) + 1
          : workflow?.line_number;
      const workflowEntry = await insertWorkflow(
        workflow?.workflow_id,
        sono,
        workflow?.sponsor_id,
        workflow?.workflow_name,
        workflow.note,
        token.id,
        today,
        today,
        workflow?.uuid_id,
        attributesWorkFlow,
        lineNumber
      );

      // if note added for the newly added workflows in offline
      if (workflow?.note?.trim()?.length > 0) {
        updateWorkflowNote(sono, workflow?.uuid_id, workflow?.note, true);
      }
      const workflowId = workflow?.workflow_id;

      const allSteps = await getWorkflowSteps(workflow?.workflow_id);
      const nestedStepIds = await getNestedStepTemplateIds(workflow?.workflow_id);

      const nestedSeriesNumbers = new Set(
        allSteps
          .filter(
            step =>
              step.step_type === 'Create Series' &&
              step.series_number != null &&
              nestedStepIds.has(Number(step.workflow_step_id)),
          )
          .map(step => Number(step.series_number)),
      );
      const steps = allSteps.filter(
        step =>
          !nestedStepIds.has(Number(step.workflow_step_id)) &&
          !(step.series_number != null && nestedSeriesNumbers.has(Number(step.series_number))),
      );

      const stepEntries = await Promise.all(
        steps.map(async step => {
          const attributeSteps = (
            await getAttributeWorkFlowStepWithWfId(
              step?.workflow_id,
              step.workflow_step_id,
            )
          ).map(stepAttr => withMultiWorkflowForms(stepAttr, multiWorkflowForms, copyNumber));
          const attributeStepsChoice =
            await getAttributeWorkFlowStepChoiceWithWfId(
              step?.workflow_id,
              step.workflow_step_id,
            );
          let uuid_workflowstepresults;
          uuid_workflowstepresults = await generateUuid();
          return {
            sponsor_id: token.sponsor,
            work_order_id: sono,
            workflow_step_id: step.workflow_step_id,
            content_note: '',
            workflow_id: workflow?.workflow_id,
            line_number: 0,
            work_order_workflow_id: workflow?.uuid_id,
            created_by: token?.id,
            modified_by: token?.id,
            created_date: today,
            modified_date: today,
            step_complete: '0',
            work_order_workflow_step_id: uuid_workflowstepresults,
            uuid_id: uuid_workflowstepresults,
            attributes: attributeSteps,
            choice_attribute: attributeStepsChoice,
          };
        }),
      );

      await insertSteps(stepEntries);
      workflowData.push({
        workflow_id: workflowId,
        steps: stepEntries,
        work_order_workflow_id: workflow?.uuid_id,
      });
    } catch (error) {
      failures.push({workflow: workflow?.workflow_id ?? workflow?.workflow_name ?? workflow?.uuid_id, error});
    }
  }

  if (failures.length) {
    console.error('[WorkFlowCreationService] addWorkflow: ' + failures.length + ' of ' + data.length + ' workflows failed:', failures);
  }

  return workflowData;
}

// master_form rows with their multi_workflow / associated_workflow. Empty when the
// device's master_form table doesn't have those columns yet; steps then stay as they are.
const getMultiWorkflowForms = () =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT master_form_id, multi_workflow, associated_workflow FROM master_form',
        [],
        (_, {rows}) => resolve(rows.raw()),
        () => {
          resolve([]);
          return false;
        },
      );
    });
  });

// Like the API's add workflow: each master_form entry gets its master form's
// multi_workflow / associated_workflow (the step's "Multi Workflow" dropdown), and a
// "Multi Workflow" copy's non Complete Form steps fill the next set of form fields.
const withMultiWorkflowForms = (stepAttr, multiWorkflowForms, copyNumber) => {
  let result = stepAttr;
  const masterForms = parseList(stepAttr?.master_form);
  const formRows = masterForms.map(form =>
    multiWorkflowForms.find(row => sameId(row?.master_form_id, form?.master_form_id)),
  );
  if (formRows.some(Boolean)) {
    result = {
      ...result,
      master_form: masterForms.map((form, index) =>
        formRows[index]
          ? {
              ...form,
              multi_workflow: isMultiFlag(formRows[index].multi_workflow) ? '1' : '0',
              associated_workflow: parseList(formRows[index].associated_workflow),
            }
          : form,
      ),
    };
  }
  if (copyNumber && result?.step_type !== ContentTypes.COMPLETEFORM && result?.master_form_field) {
    result = {...result, master_form_field: renumberFormField(result.master_form_field, copyNumber)};
  }
  return result;
};

// Workflows of this template already on the work order
const countWorkOrderWorkflows = (sono, workflowId) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT COUNT(*) AS count FROM work_order_workflow WHERE work_order_id IN (?, ?) AND workflow_id = ?',
        [...idVariants(sono), Number(workflowId)],
        (_, {rows}) => resolve(Number(rows.item(0)?.count) || 0),
        (_, error) => reject(error),
      );
    });
  });

const getMaxWorkflowLineNumber = sono =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT MAX(line_number) AS max_line FROM work_order_workflow WHERE work_order_id IN (?, ?)',
        idVariants(sono),
        (_, {rows}) => resolve(Number(rows.item(0)?.max_line) || 0),
        (_, error) => reject(error),
      );
    });
  });


function insertUUIDEntry(
  sponsor_id,
  uuid,
  created_date,
  modified_date,
  created_by,
  reference_id,
  transaction_id,
) {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO uuid (sponsor_id, uuid_uuid, created_date, modified_date, created_by, modified_by, reference_id, reference_type, interface_number, interface_sub_number, transaction_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, 101, 0, 0, ?)`,
        [
          sponsor_id,
          uuid,
          created_date,
          modified_date,
          created_by,
          created_by,
          reference_id,
          transaction_id,
        ],
        (_, result) => resolve(result.insertId),
        (_, error) => reject(error),
      );
    });
  });
}

function insertWorkflow(
  workflow_id,
  workorder_id,
  sponsor_id,
  label,
  notes,
  created_by,
  created_date,
  modified_date,
  uuid,
  attributes,
  line_number,
) {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO work_order_workflow (workflow_id, work_order_id, sponsor_id, label_workflow, note, created_by, modified_by, created_date, modified_date, work_order_workflow_id, exchangeId , uuid_id , attribute, line_number)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ? , ? , ?)`,
        [
          workflow_id,
          workorder_id,
          sponsor_id,
          label,
          notes,
          created_by,
          created_by,
          created_date,
          modified_date,
          uuid,
          false,
          uuid,
          JSON.stringify(attributes), // Store attributes as JSON string
          line_number,
        ],
        (_, result) => resolve(result),
        (_, error) => reject(error),
      );
    });
  });
}

function getWorkflowSteps(workflow_id) {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT workflow_step_id, step_type , workflow_id, series_number FROM workflow_step WHERE workflow_id = ?`,
        [workflow_id],
        (_, {rows}) => {
          let steps = [];
          for (let i = 0; i < rows.length; i++) {
            steps.push(rows.item(i));
          }
          resolve(steps);
        },
        (_, error) => reject(error),
      );
    });
  });
}

// Collects template workflow_step_ids that are only meant to appear once a Yes/No
// choice reveals them (response_workflow_id entries with referencetype 51), so a
// freshly-created WF instance can exclude them from its initial top-level steps.
function getNestedStepTemplateIds(workflow_id) {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT response_workflow_id FROM workflow_step_choice WHERE workflow_id = ?`,
        [workflow_id],
        (_, {rows}) => {
          const nestedIds = new Set();
          for (let i = 0; i < rows.length; i++) {
            const raw = rows.item(i)?.response_workflow_id;
            if (!raw) continue;
            try {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) {
                for (const ref of parsed) {
                  if (ref?.referencetype === 51 && Array.isArray(ref?.reference_ids)) {
                    ref.reference_ids.forEach(id => nestedIds.add(Number(id)));
                  }
                }
              }
            } catch (e) {
              console.error('[WorkFlowCreationService] getNestedStepTemplateIds failed to parse response_workflow_id:', e);
            }
          }
          resolve(nestedIds);
        },
        (error) => reject(error),
      );
    });
  });
}

function insertSteps(stepEntries) {
  return new Promise((resolve, reject) => {
    if (!stepEntries || stepEntries.length === 0) {
      return resolve(); // No entries to insert
    }

    db.transaction(
      tx => {
        const placeholders = stepEntries
          .map(() => `(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? ,? , ?)`)
          .join(', '); // Create batch placeholders

        const values = stepEntries.flatMap(step => [
          step.sponsor_id,
          step.work_order_id,
          step.workflow_step_id,
          step.content_note,
          step.workflow_id,
          step.line_number,
          step.work_order_workflow_id,
          step.created_by,
          step.modified_by,
          step.created_date,
          step.modified_date,
          step.step_complete,
          step.work_order_workflow_step_id,
          false,
          step?.uuid_id,
          step?.attributes ? JSON.stringify(step.attributes) : null, // Store attributes as JSON string
          step?.choice_attribute ? JSON.stringify(step.choice_attribute) : null,
        ]);

        tx.executeSql(
          `INSERT INTO work_order_workflow_step 
          (sponsor_id, work_order_id, workflow_step_id, content_note, workflow_id, line_number, 
          work_order_workflow_id, created_by, modified_by, created_date, modified_date, step_complete, 
          work_order_workflow_step_id, exchangeId , uuid_id,attribute,choice_attribute) VALUES ${placeholders}`,
          values,
          (_, result) => {
            resolve(result);
          },
          (_, error) => {
            reject(error);
            return false;
          },
        );
      },
      error => reject(error),
    );
  });
}

export const insertStepsCommon = stepEntries => {
  return new Promise((resolve, reject) => {
    if (!stepEntries || stepEntries.length === 0) {
      return resolve('No entries to insert.');
    }

    db.transaction(
      async tx => {
        try {
          const insertPromises = stepEntries.map(step => {
            return new Promise((res, rej) => {
              tx.executeSql(
                `INSERT INTO work_order_workflow_step 
                (sponsor_id, work_order_id, workflow_step_id, content_note, workflow_id, line_number, 
                work_order_workflow_id, created_by, modified_by, created_date, modified_date, step_complete, 
                work_order_workflow_step_id, exchangeId, uuid_id) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                  step.sponsor_id || null,
                  step.work_order_id || null,
                  step.workflow_step_id || null,
                  step.content_note || null,
                  step.workflow_id || null,
                  step.line_number || null,
                  step.work_order_workflow_id || null,
                  step.created_by || null,
                  step.modified_by || null,
                  step.created_date || null,
                  step.modified_date || null,
                  step.step_complete || 0, // Assuming boolean (0 or 1)
                  step.work_order_workflow_step_id || null,
                  false, // exchangeId (constant value for now)
                  step.uuid_id || null,
                ],
                (_, result) => res(result),
                (_, error) => {
                  console.error('Error inserting step:', error);
                  rej(error);
                },
              );
            });
          });

          await Promise.all(insertPromises);
          resolve('All steps inserted successfully!');
        } catch (error) {
          reject(error);
        }
      },
      error => reject(error),
    );
  });
};

const getAttributeWorkFlowWithWfId = workflow_id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM work_Flows WHERE workflow_id = ?`,
        [workflow_id],
        (_, {rows}) => {
          let attributes = [];
          for (let i = 0; i < rows.length; i++) {
            attributes.push(rows.item(i));
          }
          resolve(attributes);
        },
        (_, error) => reject(error),
      );
    });
  });
};

// const getAttributeWorkFlowStepWithWfId = (workflow_id) => {
//   return new Promise((resolve, reject) => {
//     db.transaction(tx => {
//       tx.executeSql(
//         `SELECT * FROM workflow_step WHERE workflow_id = ? `,
//         [workflow_id],
//         (_, {rows}) => {
//           let attributes = [];
//           for (let i = 0; i < rows.length; i++) {
//             attributes.push(rows.item(i));
//           }
//           resolve(attributes);
//         },
//         (_, error) => reject(error),
//       );
//     });
//   });
// }

const getAttributeWorkFlowStepWithWfId = (workflow_id, workflow_step_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM workflow_step WHERE workflow_id = ? AND workflow_step_id = ? `,
        [workflow_id, workflow_step_id],
        (_, {rows}) => {
          let attributes = [];
          for (let i = 0; i < rows.length; i++) {
            let item = rows.item(i);
            attributes.push({
              ...item,
              signature_attributes: JSON.parse(item?.signature_attributes),
              step_required: item.step_required === 1,
              note_required: item.note_required === 1,
              image_required: item.image_required === 1,
            });
          }
          resolve(attributes);
        },
        (_, error) => reject(error),
      );
    });
  });
};

const getAttributeWorkFlowStepChoiceWithWfId = (
  workflow_id,
  workflow_step_id,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM workflow_step_choice WHERE workflow_id = ? AND workflow_step_id = ?`,
        [workflow_id, workflow_step_id],
        (_, {rows}) => {
          let attributes = [];
          for (let i = 0; i < rows.length; i++) {
            attributes.push(rows.item(i));
          }
          resolve(attributes);
        },
        (_, error) => reject(error),
      );
    });
  });
};
