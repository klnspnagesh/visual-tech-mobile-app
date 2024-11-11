const { default: db } = require("../sqlDatabase/SqliteMainDb");

export const  addWorkflowSummaryFromUuid = async(body, token) => {
    let mobileTranslog;
    let workflowData = [];
    let uuidResponse;

    console.log(body,"check999t");
    console.log(token,"check999t");
 
    try {
        // 1. Add workflows with steps
        workflowData = await addWorkflow(body.data, token);
 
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
 
async function addWorkflow(data, token) {
    const today = new Date().toISOString();
    const workflowData = [];
 
    for (const workflow of data.workflows) {
        try {
            const workflowEntry = await insertWorkflow(
                workflow.workflow, 
                data.workorder_id, 
                token.sponsor, 
                workflow.label, 
                workflow.note, 
                token.techcode, 
                today, 
                today
            );
            const workflowId = workflowEntry.insertId;
 
            const steps = await getWorkflowSteps(workflow.workflow);
            const stepEntries = steps.map(step => ({
                sponsor_id: token.sponsor,
                work_order_id: data.workorder_id,
                workflow_step_id: step.workflow_step_id,
                content_note: step.step_type,
                workflow_id: workflow.workflow,
                line_number: 0,
                work_order_workflow_id: workflowId,
                created_by: token.techcode,
                modified_by: token.techcode,
                created_date: today,
                modified_date: today,
                step_complete: '0'
            }));
 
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
                `INSERT INTO UUID (sponsor_id, uuid_uuid, created_date, modified_date, created_by, modified_by, reference_id, reference_type, interface_number, interface_sub_number, transaction_id) 
                VALUES (?, ?, ?, ?, ?, ?, ?, 101, 0, 0, ?)`,
                [sponsor_id, uuid, created_date, modified_date, created_by, created_by, reference_id, transaction_id],
                (_, result) => resolve(result.insertId),
                (_, error) => reject(error)
            );
        });
    });
}
 
function insertWorkflow(workflow_id, workorder_id, sponsor_id, label, notes, created_by, created_date, modified_date) {
    return new Promise((resolve, reject) => {
        db.transaction(tx => {
            tx.executeSql(
                `INSERT INTO WoWorkflow (workflow_id, work_order_id, sponsor_id, label_workflow, notes, created_by, modified_by, created_date, modified_date) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [workflow_id, workorder_id, sponsor_id, label, notes, created_by, created_by, created_date, modified_date],
                (_, result) => resolve(result),
                (_, error) => reject(error)
            );
        });
    });
}
 
function getWorkflowSteps(workflow_id) {
    return new Promise((resolve, reject) => {
        db.transaction(tx => {
            tx.executeSql(
                `SELECT workflow_step_id, step_type FROM WorkflowSteps WHERE workflow_id = ?`,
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
    return new Promise((resolve, reject) => {
        db.transaction(tx => {
            stepEntries.forEach(step => {
                tx.executeSql(
                    `INSERT INTO WoWorkflowStep (sponsor_id, work_order_id, workflow_step_id, content_note, workflow_id, line_number, work_order_workflow_id, created_by, modified_by, created_date, modified_date, step_complete) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [step.sponsor_id, step.work_order_id, step.workflow_step_id, step.content_note, step.workflow_id, step.line_number, step.work_order_workflow_id, step.created_by, step.modified_by, step.created_date, step.modified_date, step.step_complete]
                );
            });
            resolve();
        }, error => reject(error));
    });
}