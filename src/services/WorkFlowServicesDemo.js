import { Platform } from "react-native";
import DeviceInfo from "react-native-device-info";

const { default: db } = require("../sqlDatabase/SqliteMainDb");

export const  addWorkflowSummaryFromUuid = async(body, token ,sono ,selOptions) => {
    let mobileTranslog;
    let workflowData = [];
    let uuidResponse;

    console.log(body,"check999t");
    console.log(token,"check999t");
    console.log(selOptions,"check999t");
    console.log(sono,"check999t");
 
    try {
        // 1. Add workflows with steps
        workflowData = await addWorkflow(selOptions, token,body?.uuid , sono);
 
        // 2. Insert transaction log
        const createdDate = new Date().toISOString();
        const transactionId = await insertMobileTransLog(
            body.device_local_db_id, 
            body.device_id, 
            body.action, 
            token.id, 
            body.reference_type, 
            body.data, 
            createdDate, 
            createdDate, 
            token.sponsor
        );
 
        // 3. Update transaction log record_id with workflow IDs
        if (transactionId) {
            const workflowIds = workflowData.map(wf => wf.workflow_id).join(",");
            await updateMobileTransLog(transactionId, workflowIds);
        } else {
            throw new Error("Transaction log creation failed.");
        }
 
        // 4. Insert UUID entry
        uuidResponse = await insertUUIDEntry(
            token.sponsor,
            body.uuid,
            createdDate,
            createdDate,
            token.id,
            workflowData.map(wf => wf.workflow_id).join(","),
            transactionId
        );
 
    } catch (error) {
        console.error("Error adding workflow:", error);
    }
 
    return {
        workflowData,
        uuidResponse,
        mobileTranslog,
    };
}

const generateUuid = async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    let res = await DeviceInfo.getUniqueId();
    // UUID format: device id, dd-mm-yy, hr-min-sec
    if (Platform.OS === 'ios') {
      res = res.replace(/-/g, '');
    }
    return `${res}${day}${month}${year}${hours}${minutes}${seconds}`;
  };
 
  async function addWorkflow(data, token ,uuid , sono) {
    console.log(data,"main999t")
    const today = new Date().toISOString();
    const workflowData = [];
    const uuidSet = new Set();

    for (const workflow of data) {
        try {
            const workflowEntry = await insertWorkflow(
                workflow?.workflow_id, 
                sono, 
                workflow?.sponsor_id, 
                workflow?.workflow_name, 
                workflow.note, 
                token.id, 
                today, 
                today,
                workflow?.uuid_id
            );
            
            const workflowId = workflowEntry.insertId;

            const steps = await getWorkflowSteps( workflow?.workflow_id);
            console.log(steps, "ooo999t");

            const stepEntries = await Promise.all(
                steps.map(async (step) => {
                    let uuid_workflowstepresults;
                    do {
                        uuid_workflowstepresults = await generateUuid();
                    } while (uuidSet.has(uuid_workflowstepresults)); // Ensure it's unique

                    uuidSet.add(uuid_workflowstepresults);

                    return {
                        sponsor_id: token.sponsor,
                        work_order_id: sono,
                        workflow_step_id: step.workflow_step_id,
                        content_note: step.step_type,
                        workflow_id:  workflow?.workflow_id,
                        line_number: 0,
                        work_order_workflow_id: workflow?.uuid_id,
                        created_by: token?.id,
                        modified_by: token?.id,
                        created_date: today,
                        modified_date: today,
                        step_complete: '0',
                        work_order_workflow_step_id: uuid_workflowstepresults,
                    };
                })
            );

            console.log(stepEntries, "ooo999t");
            await insertSteps(stepEntries);
            workflowData.push({ workflow_id: workflowId, steps: stepEntries });
        } catch (error) {
            console.error("Error adding workflow:", error);
        }
    }

    return workflowData;
}


// Database Helper Functions
function insertMobileTransLog(device_local_db_id, device_id, action, technician_code, reference, data, created_date, modified_date, sponsor_id) {
    return new Promise((resolve, reject) => {
        db.transaction(tx => {
            tx.executeSql(
                `INSERT INTO MobileTransLog (device_local_db_id, device_id, action, record_id, technician_code, reference, data, created_date, modified_date, created_by, modified_by, sponsor_id) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [device_local_db_id, device_id, action, 0, technician_code, reference, JSON.stringify(data), created_date, modified_date, technician_code, technician_code, sponsor_id],
                (_, result) => resolve(result.insertId),
                (_, error) => reject(error)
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
                (_, error) => reject(error)
            );
        });
    });
}
 
function insertUUIDEntry(sponsor_id, uuid, created_date, modified_date, created_by, reference_id, transaction_id) {
    return new Promise((resolve, reject) => {
        db.transaction(tx => {
            tx.executeSql(
                `INSERT INTO uuid (sponsor_id, uuid_uuid, created_date, modified_date, created_by, modified_by, reference_id, reference_type, interface_number, interface_sub_number, transaction_id) 
                VALUES (?, ?, ?, ?, ?, ?, ?, 101, 0, 0, ?)`,
                [sponsor_id, uuid, created_date, modified_date, created_by, created_by, reference_id, transaction_id],
                (_, result) => resolve(result.insertId),
                (_, error) => reject(error)
            );
        });
    });
}

function insertWorkflow(workflow_id, workorder_id, sponsor_id, label, notes, created_by, created_date, modified_date, uuid) {
    console.log(workflow_id,"nine999t")
    console.log(workorder_id,"nine999t")
    console.log(sponsor_id,"nine999t")
    console.log(label,"nine999t")
    console.log(notes,"nine999t")
    console.log(created_by,"nine999t")
    console.log(created_date,"nine999t")
    console.log(modified_date,"nine999t")
    console.log(uuid,"nine999t")
    return new Promise((resolve, reject) => {
        db.transaction(tx => {
            tx.executeSql(
                `INSERT INTO work_order_workflow (workflow_id, work_order_id, sponsor_id, label_workflow, notes, created_by, modified_by, created_date, modified_date, work_order_workflow_id, exchangeId) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? )`,
                [workflow_id, workorder_id, sponsor_id, label, notes, created_by, created_by, created_date, modified_date, uuid, false],
                (_, result) => resolve(result),
                (_, error) => reject(error)
            );
        });
    });
}

 
function getWorkflowSteps(workflow_id) {
    console.log(workflow_id,"idcheck999t")
    return new Promise((resolve, reject) => {
        db.transaction(tx => {
            tx.executeSql(
                `SELECT workflow_step_id, step_type FROM workflow_step WHERE workflow_id = ?`,
                [workflow_id],
                (_, { rows }) => {
                    let steps = [];
                    for (let i = 0; i < rows.length; i++) {
                        steps.push(rows.item(i));
                    }
                    resolve(steps);
                },
                (_, error) => reject(error)
            );
        });
    });
}
 
function insertSteps(stepEntries) {
    console.log(stepEntries, "yyyy999t");
    return new Promise((resolve, reject) => {
        db.transaction(
            tx => {
                stepEntries.forEach(step => {
                    tx.executeSql(
                        `INSERT INTO work_order_workflow_step (sponsor_id, work_order_id, workflow_step_id, content_note, workflow_id, line_number, work_order_workflow_id, created_by, modified_by, created_date, modified_date, step_complete, work_order_workflow_step_id, exchangeId) 
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? )`,
                        [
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
                            false
                        ],
                        (_, result) => {
                            console.log("Insert successful:", result);
                        },
                        (_, error) => {
                            console.error("Error executing SQL for step:", step, error);
                            return false;  // Stops further execution of this specific query on failure
                        }
                    );
                });
            },
            error => {
                console.error("Transaction error:", error);
                reject(error);
            },
            () => {
                console.log("Transaction complete.");
                resolve();
            }
        );
    });
}

