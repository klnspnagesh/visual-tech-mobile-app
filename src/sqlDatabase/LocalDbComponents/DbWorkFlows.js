import db from '../../sqlDatabase/SqliteMainDb';
import {
  getSpecificWorkFlowsAsync,
  getwoWorkflowSummary,
  getwoWorkflowStepSummary,
} from '../../services/WorkFlowService';

export const insertWorkFlowlistFn = async () => {
  const workflowres = await getSpecificWorkFlowsAsync();
  console.log(workflowres, 'linres');

  const workflowPromises = workflowres.data.workflow.map(
    async (item, index) => {
      console.log(item, 'lineitem');
      return new Promise(async (resolve, reject) => {
        try {
          db.transaction(async tx => {
            tx.executeSql(
              'SELECT * FROM work_Flows where workflow_id=? ',
              [item.workflow_id],
              (innertx, results) => {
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
                    async (_tx, txresults) => {
                      console.log(txresults, 'insertwork_Flows');
                      resolve(txresults);
                    },
                  );
                } else {
                  // results.rows.length === 0;
                  tx.executeSql(
                    'UPDATE  work_Flows SET workflow_name=? WHERE workflow_id=?',
                    [item.workflow_name, item.workflow_id],
                    async (_tx, txresults) => {
                      console.log(txresults, 'line43update');
                      // 'UPDATE notes SET content = ? WHERE wrk_ord_nbr = ? AND workorder_workflow_id = ? AND workorder_step_id = ?',
                      resolve(txresults);
                    },
                  );
                }
              },
            );
          });
        } catch (error) {
          reject(error);
        }
      });
    },
  );
  return Promise.all(workflowPromises);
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
              [item.work_order_workflow_id],
              (innertx, results) => {
                if (results.rows.length === 0) {
                  tx.executeSql(
                    'INSERT INTO work_order_workflow(workflow_id,work_order_workflow_id, work_order_id, sponsor_id, label_workflow, notes, created_by, created_date) VALUES (?,?,?,?,?,?,?,?)',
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
                    async (_tx, woresults) => {
                      resolve(woresults);
                    },
                  );
                }
                const count = results.rows.item(0).count; // Retrieve the count value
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
              'SELECT * FROM work_order_step where work_order_step_id=?',
              [it.work_order_step_id],
              (wotx, results) => {
                if (results.rows.length === 0) {
                  wotx.executeSql(
                    'INSERT INTO work_order_step(choice_result,sponsor_id, work_order_step_id, work_order_id, step_id, content_note, attachment_id_list,work_order_workflow_id, created_by, created_date,step_complete,line_number) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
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
                const count = results.rows.item(0).count; // Retrieve the count value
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
  console.log('deleteWorkorderWorkflows', work_order_workflow_id);
  return new Promise(async (resolve, reject) => {
    try {
      db.transaction(async tx => {
        tx.executeSql(
          'DELETE FROM work_order_step WHERE work_order_workflow_id = ?',
          [work_order_workflow_id],
          async (_tx, results) => {
            console.log('deleteWorkorderWorkflows results', results);

            _tx.executeSql(
              'DELETE FROM notes WHERE reference_type = 40 AND reference_id = ?',
              [work_order_workflow_id],
              async (__steptx, notesres) => {
                console.log('Deleted notes', notesres);
                // Deleting records from notes table

                _tx.executeSql(
                  'DELETE FROM attachment WHERE workorder_workflow_id = ?',
                  [work_order_workflow_id],
                  async (__attachmenttx, attachmentres) => {
                    console.log('Deleted attachments', attachmentres);
                    // Deleting records from attachment table

                    resolve(true); // Resolve with true when all deletions are successful
                  },
                  (_attachmenttx, attachmenterror) => {
                    console.error(
                      'Error deleting attachments',
                      attachmenterror,
                    );
                    reject(false); // Reject with false if there's an error deleting attachments
                  },
                );
              },
              (_steptx, noteserror) => {
                console.error('Error deleting notes', noteserror);
                reject(false); // Reject with false if there's an error deleting notes
              },
            );
          },
          (_tx, error) => {
            console.error('Error deleting steps', error);
            reject(false); // Reject with false if there's an error deleting steps
          },
        );
      });
    } catch (error) {
      console.error('Transaction error', error);
      reject(false); // Reject with false if there's an error in the transaction
    }
  });
};

export const deleteWorkorderWorkflowBasedOnId =
  async work_order_workflow_id => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM work_order_workflow WHERE work_order_workflow_id = ?',
          [work_order_workflow_id],
          (_tx, results) => {
            if (results.rowsAffected > 0) {
              resolve(true);
            } else {
              reject(new Error('No rows affected by deletion.'));
            }
          },
          (_, error) => {
            console.error('Error deleting work order workflow:', error);
            reject(error);
            return true; // Prevent further error handling by transaction
          },
        );
      });
    });
  };
