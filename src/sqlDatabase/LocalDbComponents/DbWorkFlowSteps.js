import db from '../SqliteMainDb';
import {getStepsSummary} from '../../services/WorkFlowService';

export const localdbStepSummary = async () => {
  // console.log('dbsteps');
  const workOrderStepsSummary = await getStepsSummary();
  // console.log(workOrderStepsSummary.data.stepsSummary, 'Summary');
  workOrderStepsSummary.data.stepsSummary.map(item => {
    // console.log(item, 'index1');
    try {
      db.transaction(_tx => {
        try {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step where step_id=?',
              [item.step_id],
              (tx, results) => {
                if (results.rows.length === 0) {
                  tx.executeSql(
                    'INSERT INTO workflow_step(sponsor_id,workflow_id, step_id, step_name , step_location , step_type , numeric_type , numeric_unit, equipment_required, step_question, step_instructions , step_attachments , share_customer , share_knowledge_base, image_required, note_required, transcript_allowed, read_data_plate, transcribe_video , allow_live_recording, category , group_number , group_sub_number , integration_field , notification_contacts,template) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                    [
                      item.sponsor_id ? item.sponsor_id : 0,
                      item.workflow_id ? item.workflow_id : 0,
                      item.step_id ? item.step_id : 0,
                      item.step_name,
                      item.step_location,
                      item.step_type ? item.step_type : 0,
                      item.numeric_type,
                      item.numeric_unit,
                      item.equipment_required,
                      item.step_question,
                      item.step_instructions,
                      item.step_attachments,
                      item.share_customer,
                      item.share_knowledge_base,
                      item.image_required,
                      item.note_required,
                      item.transcript_allowed,
                      item.read_data_plate,
                      item.transcribe_video,
                      item.allow_live_recording,
                      item.category ? item.category : 0,
                      item.group_number,
                      item.group_sub_number,
                      item.integration_field,
                      item.notification_contacts,
                      item.template,
                    ],
                    (_tx, results) => {
                      // console.log('Results', results);
                      if (results.rowsAffected > 0) {
                        // console.log('Data insertion into work_flow succeeded');
                      }
                    },
                  );
                }

                // tx.executeSql(
                //   'UPDATE  work_Flows SET workflow_name=? WHERE workflow_id=?',
                //   [item.workflow_name, item.workflow_id],
                //   async (_tx, results) => {
                //     // console.log('Workflowinserted', results);
                //     // console.log(results, 'testresults');

                //     // 'UPDATE notes SET content = ? WHERE wrk_ord_nbr = ? AND workorder_workflow_id = ? AND workorder_step_id = ?',
                //     resolve(results);
                //   },
                // );
                else {
                  // if (results.rows.length === 0) {
                  tx.executeSql(
                    'UPDATE  workflow_step SET  step_name =? , step_location=? , step_type=? , numeric_type=? , numeric_unit=?, equipment_required=?, step_question=?, step_instructions=? , step_attachments=? , share_customer=? , share_knowledge_base=?, image_required=?, note_required=?, transcript_allowed=?, read_data_plate=?, transcribe_video=? , allow_live_recording=?, category=?, group_number=?, group_sub_number=? , integration_field=? , notification_contacts=?,template=?   WHERE sponsor_id=?,workflow_id=?, step_id=?',
                    [
                      item.step_name,
                      item.step_location,
                      item.step_type ? item.step_type : 0,
                      item.numeric_type,
                      item.numeric_unit,
                      item.equipment_required,
                      item.step_question,
                      item.step_instructions,
                      item.step_attachments,
                      item.share_customer,
                      item.share_knowledge_base,
                      item.image_required,
                      item.note_required,
                      item.transcript_allowed,
                      item.read_data_plate,
                      item.transcribe_video,
                      item.allow_live_recording,
                      item.category ? item.category : 0,
                      item.group_number,
                      item.group_sub_number,
                      item.integration_field,
                      item.notification_contacts,
                      item.template,
                      item.sponsor_id ? item.sponsor_id : 0,
                      item.workflow_id ? item.workflow_id : 0,
                      item.step_id ? item.step_id : 0,
                    ],
                    (_tx, results) => {
                      // console.log('Results', results);
                      if (results.rowsAffected > 0) {
                        // console.log('Data insertion into work_flow succeeded');
                      }
                    },
                  );
                }
              },
            );
          });
        } catch (error) {
          // console.log(error, 'error at line305');
        }
      });
    } catch (error) {
      // console.log(error, 'error at line305');
    }
  });
};
export const getWoWorkFlowsCount = async () => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT COUNT(*) AS count FROM work_order_workflow',
          [],
          (tx, results) => {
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
    });
  } catch (error) {
    // console.log(error);
  }
};
