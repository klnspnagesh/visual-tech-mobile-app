import db from '../SqliteMainDb';
import {getStepsSummary} from '../../services/WorkFlowService';

export const localdbStepSummary = async stepsSummary => {
  let workOrderStepsSummary = {};
  if (stepsSummary === undefined) {
    workOrderStepsSummary = await getStepsSummary();

    console.log(workOrderStepsSummary,'workOrderStepsSummary');
  } else {
    workOrderStepsSummary = {
      data: {
        stepsSummary: stepsSummary,
      },
    };
  }
  workOrderStepsSummary.data.stepsSummary.map(item => {
    try {
      db.transaction(_tx => {
        try {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step where workflow_step_id=?',
              [item.workflow_step_id],
              (tx, results) => {
                if (results.rows.length === 0) {
                  tx.executeSql(
                    'INSERT INTO workflow_step(sponsor_id,step_required,workflow_id, workflow_step_id, step_name , step_location , step_type , numeric_type , numeric_unit, equipment_required, step_question, step_instructions , step_attachments , share_customer , share_knowledge_base, image_required, note_required, transcript_allowed, read_data_plate, transcribe_video , allow_live_recording, category , group_number , group_sub_number , integration_field , notification_contacts,template,master_form_field,master_form,line_number,series_number) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                    [
                      item.sponsor_id ? item.sponsor_id : 0,
                      item.step_required ? item.step_required : false,
                      item.workflow_id ? item.workflow_id : 0,
                      item.workflow_step_id ? item.workflow_step_id : 0,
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
                      Array.isArray(item.master_form_field)
                        ? JSON.stringify(item?.master_form_field)
                        : '',
                      Array.isArray(item.master_form)
                        ? JSON.stringify(item?.master_form)
                        : '',
                      item.line_number,
                      item.series_number,
                    ],
                    (_tx, results) => {
                      if (results.rowsAffected > 0) {
                        verifyData(item.workflow_step_id); // Verify after insertion
                      }
                    },
                  );
                } else {
                  tx.executeSql(
                    'UPDATE  workflow_step SET  step_name =? , step_location=? , step_type=? , numeric_type=? , numeric_unit=?, equipment_required=?, step_question=?, step_instructions=? , step_attachments=? , share_customer=? , share_knowledge_base=?, image_required=?, note_required=?, transcript_allowed=?, read_data_plate=?, transcribe_video=? , allow_live_recording=?, category=?, group_number=?, group_sub_number=? , integration_field=? , notification_contacts=?,template=?,master_form_field=?,master_form =?,line_number=?,series_number=?  WHERE sponsor_id=? AND workflow_id=? AND workflow_step_id=?',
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
                      
                      Array.isArray(item.master_form_field)
                        ? JSON.stringify(item?.master_form_field)
                        : '',
                      Array.isArray(item.master_form)
                        ? JSON.stringify(item?.master_form)
                        : '',
                      item.line_number,
                      item.series_number,
                      item.sponsor_id ? item.sponsor_id : 0,
                      item.workflow_id ? item.workflow_id : 0,
                      item.workflow_step_id ? item.workflow_step_id : 0,
                    ],
                    (_tx, results) => {
                      if (results.rowsAffected > 0) {
                      } else {
                      }
                    },
                    (_tx, error) => {
                    },
                  );
                }
              },
            );
          });
        } catch (error) {}
      });
    } catch (error) {}
  });
};

const verifyData = workflowStepId => {
  db.transaction(tx => {
    tx.executeSql(
      'SELECT * FROM workflow_step WHERE workflow_step_id=?',
      [workflowStepId],
      (_tx, results) => {
        if (results.rows.length > 0) {
          const step = results.rows.item(0);
          console.log('Full step result:', step);

          console.log('Raw step.master_form_field:', step.master_form_field);
          console.log('Type of step.master_form_field:', typeof step.master_form_field);

          // Optional: try parsing if it's a string
          if (typeof step.master_form_field === 'string') {
            try {
              const parsed = JSON.parse(step.master_form_field);
              console.log('Parsed master_form_field:', parsed);
            } catch (err) {
              console.error('Error parsing master_form_field:', err.message);
            }
          }
        } else {
          console.warn('No workflow step found for ID:', workflowStepId);
        }
      },
      (_tx, error) => {
        console.error('SQL error:', error);
      },
    );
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
            resolve(count);
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {}
};
