import {Platform,Alert} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {v4 as uuidv4} from 'uuid';

const {default: db} = require('../sqlDatabase/SqliteMainDb');

export const addWorkflowSummaryFromUuid = async (
  body,
  token,
  sono,
  selOptions,
  uuid,
  isConnected,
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
  }

  return {
    workflowData,
    uuidResponse,
    mobileTranslog,
  };
};

   
// const generateUuid = async () => {
//  let id = await DeviceInfo.getUniqueId();
//         if (Platform.OS === 'ios') {
//           id = id.replace(/-/g, '');
//         }
      
//         const now = new Date();
//         const parts = [
//           now.getDate().toString().padStart(2, '0'),
//           (now.getMonth() + 1).toString().padStart(2, '0'),
//           now.getFullYear().toString().slice(-2),
//           now.getHours().toString().padStart(2, '0'),
//           now.getMinutes().toString().padStart(2, '0'),
//           now.getSeconds().toString().padStart(2, '0'),
//           now.getMilliseconds().toString().padStart(3, '0'),
//         ];
      
//         const timestamp = parts.join('');
//         let combined = (id + timestamp).replace(/-/g, '');
      
//         // Ensure exactly 32 characters
//         if (combined.length > 32) {
//           combined = combined.slice(0, 32);
//         } else if (combined.length < 32) {
//           const randomDigit = Math.floor(Math.random() * 10);
//           combined = combined.padEnd(32,`${randomDigit}`);
//         }
//       console.log(combined,"lllllllllll98765456789")
//       console.log(combined.length,"lllllllllll98765456789")
//         return combined;
// };

// const generateUuid = async () => {
//   // Retrieve the current date and time components
//   const now = new Date();
//   const year = now.getFullYear();
//   const month = now.getMonth() + 1; // Note: Month is zero-indexed in JavaScript.
//   const day = now.getDate();
//   const hours = now.getHours();
//   const minutes = now.getMinutes();
//   const seconds = now.getSeconds();
//   const milliseconds = now.getMilliseconds();

//   // Get the device unique ID
//   let deviceId = await DeviceInfo.getUniqueId();
//   if (Platform.OS === 'ios') {
//     // Remove dashes from the iOS device ID if present
//     deviceId = deviceId.replace(/-/g, '');
//   }

//   // Generate a base UUID using uuidv4 (ensuring a new UUID on every call)
//   const baseUuid = uuidv4();
//   // Combine the device id, timestamp, and generated UUID to create a unique identifier.
//   return `${deviceId}-${day}${month}${year}-${hours}${minutes}${seconds}${milliseconds}-${baseUuid}`;
// };

const generateUuid = () => {
  return uuidv4().replace(/-/g, '');
};

async function addWorkflow(data, token, uuid, sono) {
  
  const today = new Date().toISOString();
  const workflowData = [];
  const uuidSet = new Set();
  



  for (const workflow of data) {
    try {
        let attributesWorkFlow = [];
        attributesWorkFlow = await getAttributeWorkFlowWithWfId(workflow?.workflow_id);
        console.log(attributesWorkFlow, "attributesWorkFlow999tttttttttttttttt");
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
        attributesWorkFlow
      );

      const workflowId = workflowEntry.insertId;

      const steps = await getWorkflowSteps(workflow?.workflow_id);

      console.log(steps, "steps999ttttt");

      const stepEntries = await Promise.all(
        steps.map(async step => {
          console.log(step, "step9999tttttttttttttttttt");
          const attributeSteps = await getAttributeWorkFlowStepWithWfId(step?.workflow_id, step.workflow_step_id);
          const attributeStepsChoice = await getAttributeWorkFlowStepChoiceWithWfId(step?.workflow_id ,step.workflow_step_id);
          console.log(attributeSteps, "attributesWorkFlow999tttttttttttttttt");
          console.log(attributeStepsChoice, "chioceattributesWorkFlow999tttttttttttttttt");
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
            attributes:attributeSteps,
            choice_attribute:attributeStepsChoice,
          };
        }),
      );

  

      await insertSteps(stepEntries);
      workflowData.push({
        workflow_id: workflowId,
        steps: stepEntries,
        work_order_workflow_id: workflow?.uuid_id,
      });
    } catch (error) {}
  }

  return workflowData;
}

// Database Helper Functions
function insertMobileTransLog(
  device_local_db_id,
  device_id,
  action,
  technician_code,
  reference,
  data,
  created_date,
  modified_date,
  sponsor_id,
) {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO MobileTransLog (device_local_db_id, device_id, action, record_id, technician_code, reference, data, created_date, modified_date, created_by, modified_by, sponsor_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          device_local_db_id,
          device_id,
          action,
          0,
          technician_code,
          reference,
          JSON.stringify(data),
          created_date,
          modified_date,
          technician_code,
          technician_code,
          sponsor_id,
        ],
        (_, result) => resolve(result.insertId),
        (_, error) => reject(error),
      );
    });
  });
}

function updateMobileTransLog(transaction_id, record_id) {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE MobileTransLog SET record_id = ? WHERE transaction_id = ?`,
        [record_id, transaction_id],
        (_, result) => resolve(result.rowsAffected),
        (_, error) => reject(error),
      );
    });
  });
}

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
  attributes 
) {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO work_order_workflow (workflow_id, work_order_id, sponsor_id, label_workflow, note, created_by, modified_by, created_date, modified_date, work_order_workflow_id, exchangeId , uuid_id ,attribute)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ? , ?)`,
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
        ],
        (_, result) => resolve(result),
        (_, error) => reject(error),
      );
    });
  });
}

function getWorkflowSteps(workflow_id) {
  console.log(workflow_id, "workflow_idingetWorkflowSteps999t");
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT workflow_step_id, step_type , workflow_id FROM workflow_step WHERE workflow_id = ?`,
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
function insertSteps(stepEntries) {
  console.log('Inserting steps:', stepEntries);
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
          step?.choice_attribute ? JSON.stringify(step.choice_attribute) : null
        ]);


        tx.executeSql(
          `INSERT INTO work_order_workflow_step 
          (sponsor_id, work_order_id, workflow_step_id, content_note, workflow_id, line_number, 
          work_order_workflow_id, created_by, modified_by, created_date, modified_date, step_complete, 
          work_order_workflow_step_id, exchangeId , uuid_id,attribute,choice_attribute) VALUES ${placeholders}`,
          values,
          (_, result) => resolve(result),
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



// function insertSteps(stepEntries) {
//   console.log('Inserting steps:', stepEntries);
//   Alert.alert('Debug', `Starting step insert. Count: ${stepEntries?.length ?? 0}`);

//   return new Promise((resolve, reject) => {
//     if (!stepEntries || stepEntries.length === 0) {
//       console.log('No step entries to insert.');
//       Alert.alert('Info', 'No steps to insert.');
//       return resolve();
//     }

//     db.transaction(
//       tx => {
//         const placeholders = stepEntries
//           .map(() => `(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? )`)
//           .join(', '); // Create batch placeholders

//         const values = stepEntries.flatMap(step => [
//           step.sponsor_id,
//           step.work_order_id,
//           step.workflow_step_id,
//           step.content_note,
//           step.workflow_id,
//           step.line_number,
//           step.work_order_workflow_id,
//           step.created_by,
//           step.modified_by,
//           step.created_date,
//           step.modified_date,
//           step.step_complete,
//           step.work_order_workflow_step_id,
//           false,
//           step?.uuid_id,
//         ]);

//         console.log('Step placeholders:', placeholders);
//         console.log('Step values:', values);
//         Alert.alert('Debug', `Prepared SQL insert for ${stepEntries.length} steps`);

//         tx.executeSql(
//           `INSERT INTO work_order_workflow_step 
//           (sponsor_id, work_order_id, workflow_step_id, content_note, workflow_id, line_number, 
//           work_order_workflow_id, created_by, modified_by, created_date, modified_date, step_complete, 
//           work_order_workflow_step_id, exchangeId , uuid_id) VALUES ${placeholders}`,
//           values,
//           (_, result) => {
//             console.log('Step insert success:', result);
//             Alert.alert('Success', 'Steps inserted successfully');
//             resolve(result);
//           },
//           (_, error) => {
//             console.error('Step insert error:', error);
//             Alert.alert('Error', `Insert failed: ${error.message}`);
//             reject(error);
//             return false; // required to abort tx
//           }
//         );
//       },
//       error => {
//         console.error('Transaction error inserting steps:', error);
//         Alert.alert('Transaction Error', error.message);
//         reject(error);
//       }
//     );
//   });
// }



export const insertStepsCommon = (stepEntries) => {
  return new Promise((resolve, reject) => {
    if (!stepEntries || stepEntries.length === 0) {
      return resolve("No entries to insert.");
    }

    db.transaction(
      async (tx) => {
        try {
          const insertPromises = stepEntries.map((step) => {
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
                  console.error("Error inserting step:", error);
                  rej(error);
                }
              );
            });
          });

          await Promise.all(insertPromises);
          resolve("All steps inserted successfully!");
        } catch (error) {
          reject(error);
        }
      },
      (error) => reject(error)
    );
  });
};


const getAttributeWorkFlowWithWfId = (workflow_id) => {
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
}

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


const getAttributeWorkFlowStepWithWfId = (workflow_id,workflow_step_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM workflow_step WHERE workflow_id = ? AND workflow_step_id = ? `,
        [workflow_id,workflow_step_id],
        (_, { rows }) => {
          let attributes = [];
          for (let i = 0; i < rows.length; i++) {
            let item = rows.item(i);
            attributes.push({
              ...item,
              step_required: item.step_required === 1,
              note_required: item.note_required === 1,
              image_required: item.image_required === 1,
            });
          }
          console.log(attributes, "attributesWorkFlowStepWithWfId");
          resolve(attributes);
        },
        (_, error) => reject(error),
      );
    });
  });
}

const getAttributeWorkFlowStepChoiceWithWfId = (workflow_id,workflow_step_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM workflow_step_choice WHERE workflow_id = ? AND workflow_step_id = ?`,
        [workflow_id,workflow_step_id],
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
}



