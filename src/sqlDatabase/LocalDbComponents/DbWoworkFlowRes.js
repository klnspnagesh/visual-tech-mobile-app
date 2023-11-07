import db from '../../sqlDatabase/SqliteMainDb';
import React from 'react';
import {getnotesDetails} from './DbNotes';
import {getworkFlowsAttachments} from '../../services/WorkFlowService';
import {getAttachmentDetails} from './DbAttachments';

// export const getworkFlowsAttachments = React.useCallback(async () => {
// }, [sono, custNo]);

export const getWoWorkFlow = sono => {
  return new Promise((resolve, reject) => {
    const workordworkflowarray = [];

    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM work_order_workflow WHERE work_order_id=?',
        [sono],
        (tx, res) => {
          for (let i = 0; i < res.rows.length; i++) {
            workordworkflowarray.push(res.rows.item(i));
          }
          console.log(workordworkflowarray, 'line15');
          resolve(workordworkflowarray); // Resolve the promise with the data
        },
        (tx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};

export const getwoworkflowstep = (
  sono,
  workflow_id,
  work_order_workflow_id,
) => {
  console.log(sono, workflow_id, work_order_workflow_id, 'line32');
  return new Promise((resolve, reject) => {
    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM work_order_step WHERE work_order_id=? AND workorder_workflow_id=? AND workflow_id=?',
        [sono, work_order_workflow_id, workflow_id],
        (tx, RES) => {
          console.log(RES, 'LINE38');
          const workordersteparray = [];
          for (let i = 0; i < RES.rows.length; i++) {
            workordersteparray.push(RES.rows.item(i));
          }
          console.log(workordersteparray, 'line40');
          resolve(workordersteparray); // Resolve the promise with the data
        },
        (tx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};

// 'SELECT * FROM work_order_step WHERE workflow_id=?,workorder_workflow_id=?,work_order_id=?',
// [workflow_id, work_order_workflow_id, sono],
export const getworkflows = workflow_id => {
  return new Promise((resolve, reject) => {
    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * from work_Flows WHERE workflow_id=?',
        [workflow_id],
        (tx, res) => {
          const workflows = [];
          for (let i = 0; i < res.rows.length; i++) {
            workflows.push(res.rows.item(i));
          }
          console.log(workflows, 'line69linesteps');
          resolve(workflows); // Resolve the promise with the data
        },
        (tx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};

// Example usage of the function
//   getworkflows(workflowIdValue)
//     .then(result => {
//       console.log(result); // Use the result here
//     })
//     .catch(error => {
//       console.error('Error:', error);
//     });

export const getworkflowsteps = (workflow_id, step_id) => {
  console.log(workflow_id, step_id, 'line89wfsteps');
  return new Promise((resolve, reject) => {
    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM workflow_step WHERE workflow_id=? AND step_id=?',
        [workflow_id, step_id],
        (tx, res) => {
          const workflowsteps = [];
          for (let i = 0; i < res.rows.length; i++) {
            workflowsteps.push(res.rows.item(i));
          }
          console.log(workflowsteps, 'linesteps99');
          resolve(workflowsteps); // Resolve the promise with the data
        },
        (tx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};

// Example usage of the function
//   getworkflowsteps(workflowIdValue, stepIdValue)
//     .then(result => {
//       console.log(result); // Use the result here
//     })
//     .catch(error => {
//       console.error('Error:', error);
//     });

export const getworkflowstepchoice = (workflow_id, step_id, sponsor_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM workflow_step_choice WHERE workflow_id = ? AND step_id = ? AND sponsor_id = ?',
        [workflow_id, step_id, sponsor_id],
        (tx, res) => {
          const workflowstepchoice = [];
          for (let i = 0; i < res.rows.length; i++) {
            workflowstepchoice.push(res.rows.item(i));
          }
          resolve(workflowstepchoice); // Resolve the promise with the data
        },
        (tx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};

// Example usage of the function
//   getworkflowstepchoice(workflowIdValue, stepIdValue, sponsorIdValue)
//     .then(result => {
//       console.log(result); // Use the result here
//     })
//     .catch(error => {
//       console.error('Error:', error);
//     });

const woresponse = async sono => {
  console.log('woresponsecalled');
  let workorderWorkflowResponse = [];
  let workordworkflowarray = [];

  console.log(sono, 'line98');

  await getWoWorkFlow(sono)
    .then(result => {
      console.log(result, 'line142'); // Use the result here
      workordworkflowarray = result;
      console.log(workordworkflowarray, 'line149');
    })
    .catch(error => {
      console.error('Error:', error);
    });

  const results = await Promise.all(
    workordworkflowarray.map(async woworkflowitem => {
      let work_order_step = [];
      let workflow_steps = [];
      let workorderstep = [];
      await getwoworkflowstep(
        sono,
        woworkflowitem.workflow_id,
        woworkflowitem.work_order_workflow_id,
      ).then(woworkflowstepRes => {
        workorderstep = woworkflowstepRes;
        console.log(workorderstep, 'wostep');
      });
      let workflows = [];
      await getworkflows(woworkflowitem.workflow_id).then(workflowresult => {
        workflows = workflowresult[0];
        console.log(workflowresult, 'line176');
      });
      console.log('line329');
      const setPromises = workorderstep.map(async wostepitem => {
        let workflowsteps = [];
        let workflow_choice = [];

        console.log(wostepitem, 'log334');

        const fetchWorkflowSteps = getworkflowsteps(
          wostepitem.workflow_id,
          wostepitem.step_id,
        );
        const fetchWorkflowChoice = getworkflowstepchoice(
          wostepitem.workflow_id,
          wostepitem.step_id,
          wostepitem.sponsor_id,
        );

        const fetchnotesDetails = getnotesDetails(
          sono,
          wostepitem.workorder_workflow_id,
          wostepitem.work_order_step_id,
        );

        const fetchattachmentDetails = getAttachmentDetails(
          sono,
          wostepitem.workorder_workflow_id,
          wostepitem.work_order_step_id,
        );
        console.log(fetchattachmentDetails, 'fetchattachmentDetails');
        const [workflowstepsres, choiceRes, notesDetails, attachmentDetails] =
          await Promise.all([
            fetchWorkflowSteps,
            fetchWorkflowChoice,
            fetchnotesDetails,
            fetchattachmentDetails,
          ]);

        workflowsteps = workflowstepsres[0];
        workflow_choice = choiceRes;

        console.log(workflowsteps, 'line341');
        console.log(workflow_choice, 'line342');
        console.log(notesDetails, 'line217');

        let step_choice = [];

        if (workflow_choice.length > 0) {
          step_choice = workflow_choice.map(choice => ({
            choice_id: choice.choice_id,
            step_id: choice.step_id,
            response_workflow_id: choice.response_workflow_id,
            response: choice.response,
            contact_list: choice.contact_list,
            created_by: choice.created_by,
            modified_by: choice.modified_by,
            created_date: choice.created_date,
            modified_date: choice.modified_date,
          }));
        }

        console.log(step_choice, 'reschoicessssss');
        let queryAttachment = {
          workorder: sono,
          workflow: woworkflowitem.work_order_workflow_id,
          step: wostepitem.work_order_step_id,
          customer: 0,
        };
        let queryNotes = {
          workorder: sono,
          workorder_workflow: wostepitem.workorder_workflow_id,
          workorder_step: wostepitem.work_order_step_id,
        };
        work_order_step.push({
          work_order_step_id: wostepitem.work_order_step_id || '',
          content_note: wostepitem.content_note || '',
          attachment_list: '',
        });

        // let attachments = [];

        // const attachment = await getworkFlowsAttachments(
        //   sono,
        //   wostepitem.workorder_workflow_id,
        //   wostepitem.work_order_step_id,
        // );
        console.log(attachmentDetails, 'line267woflowattachments');
        workflow_steps.push({
          workflow_step_id: workflowsteps.step_id,
          workflow_id: workflowsteps.workflow_id,
          work_order_workflow_id: wostepitem.workorder_workflow_id,
          workorder_step_id: wostepitem.work_order_step_id,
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
          required: true,
          resallowNote: notesDetails.length > 0 ? true : false,
          resallowAttachment: attachmentDetails.length > 0 ? true : false,
          resallowCustomerView: true,
        });

        console.log(workflow_steps, 'resresult');
      });
      await Promise.all(setPromises);
      // ... (Rest of your code)

      workorderWorkflowResponse.push({
        workflow_id: workflows.workflow_id,
        sponsor_id: workflows.sponsor_id,
        work_order_workflow_id: woworkflowitem.work_order_workflow_id,
        workflow_name: workflows.workflow_name,
        workflow_notification_email_list: workflows.notification_email_list,
        workflow_team_id_list: workflows.team_id_list,
        workflow_category: workflows.category,
        work_order_label: woworkflowitem.label,
        work_order_notes: woworkflowitem.notes,
        tags: [],

        // notes:
        //   tags: tag.map(tagdetail => ({
        //     id: tagdetail['tag_id'] || '',
        //     workorder_id: id || '',
        //     workflow_id: workflows['workflow_id'] || '',
        //     workorder_workflow_id: tagdetail['workorder_workflow_id'] || '',
        //     workorder_step_id: tagdetail['workorder_step_id'] || '',
        //     name: tagdetail['tag_data'] || '',
        //     color: tagdetail['color'] || '',
        //   })),
        work_order_steps: work_order_step,
        Workflows_steps: workflow_steps,
      });
      console.log(workorderWorkflowResponse, 'finaloutput');
      return workorderWorkflowResponse;
    }),
  );

  return results;
};
export default woresponse;
