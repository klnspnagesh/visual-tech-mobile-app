import db from '../../sqlDatabase/SqliteMainDb';
import {
  getSpecificWorkFlowsAsync,
  getwoWorkflowSummary,
  getwoWorkflowStepSummary,
} from '../../services/WorkFlowService';

export const insertWorkFlowlistFn = async () => {
  const workflowres = await getSpecificWorkFlowsAsync();
  // console.log(workflowres, 'test9');

  const workflowPromises = workflowres.data.workflow.map(
    async (item, index) => {
      // console.log(item, 'line14');
      return new Promise(async (resolve, reject) => {
        try {
          db.transaction(async tx => {
            tx.executeSql(
              'SELECT * FROM work_Flows where workflow_id=? ',
              [item.workflow_id],
              (tx, results) => {
                if (results.rows.length === 0) {
                  tx.executeSql(
                    'INSERT INTO work_Flows(workflow_id,sponsor_id,workflow_name,local_id,server_id) VALUES (?,?,?,?,?)',
                    [
                      item.workflow_id,
                      item.sponsor_id,
                      item.workflow_name,
                      0,
                      0,
                    ],
                    async (_tx, results) => {
                      // console.log('Workflowinserted', results);
                      // console.log(results, 'testresults');
                      resolve(results);
                    },
                  );
                } else {
                  // results.rows.length === 0;
                  tx.executeSql(
                    'UPDATE  work_Flows SET workflow_name=? WHERE workflow_id=?',
                    [item.workflow_name, item.workflow_id],
                    async (_tx, results) => {
                      // console.log('Workflowinserted', results);
                      // console.log(results, 'testresults');

                      // 'UPDATE notes SET content = ? WHERE wrk_ord_nbr = ? AND workorder_workflow_id = ? AND workorder_step_id = ?',
                      resolve(results);
                    },
                  );
                }
              },
            );
          });
        } catch (error) {
          // console.log('Error in insertWorkflowlistFn', error);
          reject(error);
        }
      });
    },
  );
  // console.log(workflowPromises, 'WORKFLOWPROMISES');
  return Promise.all(workflowPromises);
};

export const insertWorkorderWorkflows = async () => {
  const woWorkflowsSummary = await getwoWorkflowSummary();
  const workflowSummaryPromises = woWorkflowsSummary.data.woWorkflowSummary.map(
    async (item, index) => {
      // console.log(item, 'line47');
      return new Promise(async (resolve, reject) => {
        try {
          db.transaction(async tx => {
            tx.executeSql(
              'SELECT * FROM work_order_workflow where work_order_workflow_id=?',
              [item.work_order_workflow_id],
              (tx, results) => {
                if (results.rows.length === 0) {
                  tx.executeSql(
                    'INSERT INTO work_order_workflow(workflow_id,work_order_workflow_id, work_order_id, sponsor_id, label, notes, created_by, created_date) VALUES (?,?,?,?,?,?,?,?)',
                    [
                      item.workflow_id,
                      item.work_order_workflow_id,
                      item.work_order_id,
                      item.sponsor_id,
                      item.label,
                      item.notes,
                      item.created_by,
                      item.created_date,
                    ],
                    async (_tx, results) => {
                      // console.log('Workflowsummaryinserted', results);
                      // console.log(results, 'testresults');
                      resolve(results);
                    },
                  );
                }
                const count = results.rows.item(0).count; // Retrieve the count value
                console.log(count, 'line52 count'); // Log the count
                resolve(count);
              },
              error => {
                // console.log('Error counting rows', error);
                reject(error);
              },
            );
          });
        } catch (error) {
          // console.log('Error in insertWorkflowlistFn', error);
          reject(error);
        }
      });
    },
  );
  // console.log(workflowSummaryPromises, 'WORKFLOWPROMISES');
  return Promise.all(workflowSummaryPromises);
};

export const insertWorkorderWorkflowstep = async () => {
  const woWorkflowStepSummary = await getwoWorkflowStepSummary();
  const workflowstepSummaryPromises =
    woWorkflowStepSummary.data.woWorkflowStepSummary.map(async (it, index) => {
      // console.log(it, 'line47');
      return new Promise(async (resolve, reject) => {
        try {
          db.transaction(async tx => {
            tx.executeSql(
              'SELECT * FROM work_order_step where work_order_step_id=?',
              [it.work_order_step_id],
              (tx, results) => {
                if (results.rows.length === 0) {
                  tx.executeSql(
                    'INSERT INTO work_order_step(choice_result,sponsor_id, work_order_step_id, work_order_id, step_id, content_note, attachment_list, workorder_workflow_id, created_by, created_date) VALUES (?,?,?,?,?,?,?,?,?,?)',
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
                    ],
                    async (_tx, results) => {
                      // console.log('Workflowstepinserted', results);
                      // console.log(results, 'testresults');
                      resolve(results);
                    },
                  );
                }
                const count = results.rows.item(0).count; // Retrieve the count value
                // console.log(count, 'line69getcount'); // Log the count
                resolve(count);
              },
              error => {
                // console.log('Error counting rows', error);
                reject(error);
              },
            );
          });
        } catch (error) {
          // console.log('Error in insertWorkflowlistFn', error);
          reject(error);
        }
      });
    });
  // console.log(workflowstepSummaryPromises, 'WORKFLOWPROMISES');
  return Promise.all(workflowstepSummaryPromises);
};

export const deleteWorkorderWorkflows = async item => {
  return new Promise(async (resolve, reject) => {
    try {
      db.transaction(async tx => {
        tx.executeSql(
          'DELETE FROM work_order_workflow WHERE work_order_workflow_id = ?',
          [item],
          async (_tx, results) => {
            // console.log('WorkorderWorkflow deleted', results);
            if (results.rowsAffected > 0) {
              tx.executeSql(
                'DELETE FROM work_order_step WHERE workorder_workflow_id = ?',
                [item],
                async (_tx, res) => {
                  // console.log('line132', res);
                  tx.executeSql(
                    'DELETE FROM notes WHERE workorder_workflow_id = ?',
                    [item],
                    async (_tx, notesres) => {
                      // console.log('line138', notesres);
                      resolve(true);
                    },
                  );
                  tx.executeSql(
                    'DELETE FROM attachment WHERE workorder_workflow_id = ?',
                    [item],
                    async (_tx, notesres) => {
                      // console.log('line138', notesres);
                      resolve(true);
                    },
                  );
                  resolve(true);
                },
              );
            }
          },
        );
      });
    } catch (error) {
      // console.log('Error in deleteWorkorderWorkflows', error);
      reject(false);
    }
  });
};
