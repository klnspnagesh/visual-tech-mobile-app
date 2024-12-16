import db from '../../sqlDatabase/SqliteMainDb';
import {getnotesDetails} from './DbNotes';
import {getAttachmentDetails} from './DbAttachments';
import {gettagDetails} from './DbTags';
import {findByRecordeRcentViewExists} from './MemoryBoardRepository';
import {notesTagsTypes} from '../../utils/constants';

export const getWoWorkFlow = sono => {
  return new Promise((resolve, reject) => {
    const workordworkflowarray = [];

    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM work_order_workflow WHERE work_order_id = ? ORDER BY work_order_workflow_id ASC',
        [sono],
        (_tx, res) => {
          for (let i = 0; i < res.rows.length; i++) {
            workordworkflowarray.push(res.rows.item(i));
          }

          resolve(workordworkflowarray);
        },
        (_tx, error) => {
          reject(error);
        },
      );
    });
  });
};

export const getWoWorkFlowbasedonId = (sono, WoWorkflowId) => {
  return new Promise((resolve, reject) => {
    const workordworkflowarray = [];

    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM work_order_workflow WHERE work_order_id=? and work_order_workflow_id=? ORDER BY work_order_workflow_id ASC',
        [sono, WoWorkflowId],
        (_tx, res) => {
          for (let i = 0; i < res.rows.length; i++) {
            workordworkflowarray.push(res.rows.item(i));
          }

          resolve(workordworkflowarray); // Resolve the promise with the data
        },
        (_tx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};

export const getwoworkflowstep = (sono, work_order_workflow_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM work_order_workflow_step WHERE work_order_id=? AND work_order_workflow_id=? ORDER BY workflow_step_id ASC',
        [sono, work_order_workflow_id],
        (_tx, RES) => {
          const workordersteparray = [];
          for (let i = 0; i < RES.rows.length; i++) {
            workordersteparray.push(RES.rows.item(i));
          }

          resolve(workordersteparray); // Resolve the promise with the data
        },
        (_tx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};

export const getwoworkflowstepNon = (
  sono,
  work_order_workflow_id,
  stepChoice,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM work_order_workflow_step wostep inner join workflow_step step on wostep.workflow_step_id = step.workflow_step_id WHERE wostep.work_order_id=? AND wostep.work_order_workflow_id=? and wostep.step_complete=? ORDER BY wostep.workflow_step_id ASC',
        [sono, work_order_workflow_id, stepChoice],
        (_tx, RES) => {
          const workordersteparray = [];
          for (let i = 0; i < RES.rows.length; i++) {
            workordersteparray.push(RES.rows.item(i));
          }

          resolve(workordersteparray); // Resolve the promise with the data
        },
        (_tx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};

export const getRequiredNonCompletedWorkflowSteps = (
  sono,
  work_order_workflow_id,
  stepChoice,
  steprequired,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM work_order_workflow_step wostep inner join workflow_step step on wostep.workflow_step_id = step.workflow_step_id WHERE wostep.work_order_id=? AND wostep.work_order_workflow_id=? and wostep.step_complete=? and step.step_required=? ORDER BY CAST(wostep.work_order_workflow_step_id AS INTEGER) ASC',
        [sono, work_order_workflow_id, stepChoice, steprequired],
        (_tx, RES) => {
          const workordersteparray = [];
          for (let i = 0; i < RES.rows.length; i++) {
            workordersteparray.push(RES.rows.item(i));
          }

          resolve(workordersteparray); // Resolve the promise with the data
        },
        (_tx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};

// 'SELECT * FROM work_order_workflow_step WHERE workflow_id=?,workorder_workflow_id=?,work_order_id=?',
// [workflow_id, work_order_workflow_id, sono],
export const getworkflows = workflow_id => {
  return new Promise((resolve, reject) => {
    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * from work_Flows WHERE workflow_id=?',
        [workflow_id],
        (innerTx, res) => {
          const workflows = [];
          for (let i = 0; i < res.rows.length; i++) {
            workflows.push(res.rows.item(i));
          }

          resolve(workflows); // Resolve the promise with the data
        },
        (innerTx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};

export const getworkflowsteps = step_id => {
  return new Promise((resolve, reject) => {
    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM workflow_step WHERE workflow_step_id=? ORDER BY workflow_step_id ASC ',
        [step_id],
        (innerTx, res) => {
          const workflowsteps = [];
          for (let i = 0; i < res.rows.length; i++) {
            workflowsteps.push(res.rows.item(i));
          }

          resolve(workflowsteps); // Resolve the promise with the data
        },
        (innerTx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};

export const getworkflowstepchoice = (step_id, sponsor_id, workflow_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM workflow_step_choice WHERE  workflow_step_id = ? AND sponsor_id = ? AND workflow_id = ?',
        [step_id, sponsor_id, workflow_id],
        (_tx, res) => {
          const workflowstepchoice = [];
          for (let i = 0; i < res.rows.length; i++) {
            workflowstepchoice.push(res.rows.item(i));
          }
          resolve(workflowstepchoice); // Resolve the promise with the data
        },
        (_tx, error) => {
          reject(error); // Reject the promise if there's an error
        },
      );
    });
  });
};
export const fetchWOEquipmentDetails = workorderworkflow => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM equipment eq inner join work_order_workflow woflow on woflow.equipment_id=eq.equipment_id Where woflow.work_order_workflow_id=?',
          [workorderworkflow],
          async (_, res) => {
            const equipments = [];
            for (let i = 0; i < res.rows.length; i++) {
              equipments.push(res.rows.item(i));
            }
            resolve(equipments);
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
        // Transaction completed successfully if needed
      },
    );
  });
};

export const HandleSeriesSubArr = data => {
  const groupedData = data.reduce(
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
    );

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

  // setIsStepdata(result);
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
        const [workorderstep, woEquipment, workflows] = await Promise.all([
          getwoworkflowstep(sono, woworkflowitem.work_order_workflow_id),
          fetchWOEquipmentDetails(woworkflowitem.work_order_workflow_id),
          getworkflows(woworkflowitem.workflow_id).then(res => res[0]),
        ]);

        // Use `Promise.all` to handle nested async calls in a batch
        const setPromises = workorderstep.map(async wostepitem => {
          const [workflowstepsres, choiceRes, notesDetails, attachmentDetails] =
            await Promise.all([
              getworkflowsteps(wostepitem.workflow_step_id),
              getworkflowstepchoice(
                wostepitem.workflow_step_id,
                wostepitem.sponsor_id,
                workflows.workflow_id,
              ),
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
            choice_id: choice.workflow_step_choice_id,
            step_id: choice.workflow_step_id,
            response_workflow_id: choice.response_workflow_id,
            response: choice.response,
            contact_list: choice.contact_list,
            created_by: choice.created_by,
            modified_by: choice.modified_by,
            created_date: choice.created_date,
            modified_date: choice.modified_date,
          }));

          // Push data to work_order_step and workflow_steps arrays
          work_order_step.push({
            work_order_step_id: wostepitem.work_order_workflow_step_id || '',
            content_note: wostepitem.content_note || '',
            attachment_list: '',
          });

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
            choice_result: wostepitem.choice_result,
            step_required: workflowstepsres[0].step_required === 1,
            resallowNote: notesDetails.workorder_workflow_step_notes.length > 0,
            resallowAttachment: attachmentDetails.length > 0,
            resallowCustomerView: true,
            step_complete: wostepitem?.step_complete || 0,
            series_number: workflowstepsres[0].series_number, //added newly
            line_number: workflowstepsres[0].line_number, //added newly
          });
        });

        await Promise.all(setPromises);

        // Fetch tags and flag in parallel
        const [workflowtagdetails, flag] = await Promise.all([
          gettagDetails(sono, woworkflowitem.workflow_id),
          findByRecordeRcentViewExists(
            10,
            woworkflowitem.work_order_workflow_id,
            notesTagsTypes.work_order_work_flow,
            sono,
          ),
        ]);

        // Push to response
        workorderWorkflowResponse.push({
          workflow_id: workflows.workflow_id,
          sponsor_id: workflows.sponsor_id,
          work_order_workflow_id: woworkflowitem.work_order_workflow_id,
          workflow_name: workflows.workflow_name,
          workflow_notification_email_list: workflows.notification_email_list,
          workflow_team_id_list: workflows.team_id_list,
          workflow_category: workflows.category,
          work_order_label: woworkflowitem.label_workflow,
          workflow_note: woworkflowitem.notes,
          isInMemoryBoard: flag,
          tags: workflowtagdetails.map(tagdetail => ({
            id: tagdetail.tag_id || '',
            workorder_id: sono || '',
            workflow_id: workflows.workflow_id || '',
            workorder_workflow_id: tagdetail.workorder_workflow_id || '',
            workorder_step_id: tagdetail.workorder_step_id || '',
            name: tagdetail.tag_data || '',
            color: tagdetail.color || '',
          })),
          work_order_steps: work_order_step,
          Workflows_steps: HandleSeriesSubArr(workflow_steps),
          Equipments: woEquipment,
          intial_Workflows_steps: workflow_steps,
        });

        return workorderWorkflowResponse;
      }),
    );

    return results;
  } catch (error) {
    throw error;
  }
};

// const woresponse = async sono => {
//   try {
//     let workorderWorkflowResponse = [];
//     let workordworkflowarray = [];

//     await getWoWorkFlow(sono)
//       .then(result => {
//         workordworkflowarray = result;
//       })
//       .catch(error => {});

//     const results = await Promise.all(
//       workordworkflowarray.map(async woworkflowitem => {
//         let work_order_step = [];
//         let workflow_steps = [];
//         let workorderstep = [];
//         await getwoworkflowstep(
//           sono,
//           woworkflowitem.work_order_workflow_id,
//         ).then(woworkflowstepRes => {
//           workorderstep = woworkflowstepRes;
//         });
//         let workflows = [];
//         let woEquipment = [];
//         woEquipment = await fetchWOEquipmentDetails(
//           woworkflowitem.work_order_workflow_id,
//         );

//         await getworkflows(woworkflowitem.workflow_id).then(workflowresult => {
//           workflows = workflowresult[0];
//         });

//         const setPromises = workorderstep.map(async wostepitem => {
//           let workflowsteps = [];
//           let workflow_choice = [];

//           const fetchWorkflowSteps = getworkflowsteps(
//             wostepitem.workflow_step_id,
//           );

//           const fetchWorkflowChoice = getworkflowstepchoice(
//             wostepitem.workflow_step_id,
//             wostepitem.sponsor_id,
//             workflows.workflow_id, //added
//           );

//           const fetchnotesDetails = getnotesDetails(
//             sono,
//             wostepitem.work_order_workflow_id,
//             wostepitem.work_order_workflow_step_id,
//           );

//           const fetchattachmentDetails = getAttachmentDetails(
//             sono,
//             wostepitem.work_order_workflow_id,
//             wostepitem.work_order_workflow_step_id,
//           );

//           const [workflowstepsres, choiceRes, notesDetails, attachmentDetails] =
//             await Promise.all([
//               fetchWorkflowSteps,
//               fetchWorkflowChoice,
//               fetchnotesDetails,
//               fetchattachmentDetails,
//             ]);

//           workflowsteps = workflowstepsres[0];
//           workflow_choice = choiceRes;

//           let step_choice = [];

//           if (workflow_choice.length > 0) {
//             step_choice = workflow_choice.map(choice => ({
//               choice_id: choice.workflow_step_choice_id,
//               step_id: choice.workflow_step_id,
//               response_workflow_id: choice.response_workflow_id,
//               response: choice.response,
//               contact_list: choice.contact_list,
//               created_by: choice.created_by,
//               modified_by: choice.modified_by,
//               created_date: choice.created_date,
//               modified_date: choice.modified_date,
//             }));
//           }

//           //further functionality need to be implemented
//           // let queryAttachment = {
//           //   workorder: sono,
//           //   workflow: woworkflowitem.work_order_workflow_id,
//           //   step: wostepitem.work_order_step_id,
//           //   customer: 0,
//           // };
//           // let queryNotes = {
//           //   workorder: sono,
//           //   workorder_workflow: wostepitem.workorder_workflow_id,
//           //   workorder_step: wostepitem.work_order_step_id,
//           // };
//           work_order_step.push({
//             work_order_step_id: wostepitem.work_order_workflow_step_id || '',
//             content_note: wostepitem.content_note || '',
//             attachment_list: '',
//           });
//           workflow_steps.push({
//             workflow_step_id: workflowsteps.workflow_step_id,
//             workflow_id: workflowsteps.workflow_id,
//             work_order_workflow_id: wostepitem.work_order_workflow_id,
//             workorder_step_id: wostepitem.work_order_workflow_step_id,
//             workorder_step_content_note: wostepitem.content_note,
//             name: workflowsteps.step_name,
//             location: workflowsteps.step_location,
//             type: workflowsteps.step_type,
//             step_choice,
//             numeric_type: workflowsteps.numeric_type,
//             numeric_unit: workflowsteps.numeric_unit,
//             equipment_required: workflowsteps.equipment_required,
//             image_required: workflowsteps.image_required,
//             note_required: workflowsteps.note_required,
//             transcript_required: workflowsteps.transcript_required,
//             step_question: workflowsteps.step_question,
//             step_instructions: workflowsteps.step_instructions,
//             step_attachments: workflowsteps.step_attachments,
//             share_customer: workflowsteps.share_customer,
//             share_knowledge_base: workflowsteps.share_knowledge_base,
//             read_data_plate: workflowsteps.read_data_plate,
//             transcribe_video: workflowsteps.transcribe_video,
//             allow_live_recording: workflowsteps.allow_live_recording,
//             category: workflowsteps.category,
//             group_number: workflowsteps.group_number,
//             group_sub_number: workflowsteps.group_sub_number,
//             integration_field: workflowsteps.integration_field,
//             notification_contacts: workflowsteps.notification_contacts,
//             attachment_list: attachmentDetails,
//             notes: notesDetails,
//             // attachment_list: [],
//             // notes: [],
//             content_note: wostepitem.content_note,
//             choice_result: wostepitem.choice_result,
//             step_required: workflowsteps.step_required === 1 ? true : false,
//             resallowNote:
//               notesDetails.workorder_workflow_step_notes.length > 0
//                 ? true
//                 : false,

//             resallowAttachment: attachmentDetails.length > 0 ? true : false,
//             // resallowNote: false,
//             // resallowAttachment: true,
//             resallowCustomerView: true,
//             step_complete: wostepitem?.step_complete
//               ? wostepitem?.step_complete
//               : 0,
//           });
//         });

//         await Promise.all(setPromises);
//         // ... (Rest of your code)

//         const workflowtagdetails = await gettagDetails(
//           sono,
//           woworkflowitem.workflow_id,
//         );

//         const flag = await findByRecordeRcentViewExists(
//           10,
//           woworkflowitem.work_order_workflow_id,
//           notesTagsTypes.work_order_work_flow,
//           sono,
//         );
//         // const flag = false;

//         workorderWorkflowResponse.push({
//           workflow_id: workflows.workflow_id,
//           sponsor_id: workflows.sponsor_id,
//           work_order_workflow_id: woworkflowitem.work_order_workflow_id,
//           workflow_name: workflows.workflow_name,
//           workflow_notification_email_list: workflows.notification_email_list,
//           workflow_team_id_list: workflows.team_id_list,
//           workflow_category: workflows.category,
//           work_order_label: woworkflowitem.label_workflow,
//           workflow_note: woworkflowitem.notes,
//           isInMemoryBoard: flag,
//           // eslint-disable-next-line no-undef
//           tags: workflowtagdetails.map(tagdetail => ({
//             id: tagdetail.tag_id || '',
//             workorder_id: sono || '',
//             workflow_id: workflows.workflow_id || '',
//             workorder_workflow_id: tagdetail.workorder_workflow_id || '',
//             workorder_step_id: tagdetail.workorder_step_id || '',
//             name: tagdetail.tag_data || '',
//             color: tagdetail.color || '',
//           })),
//           // tags: [],
//           work_order_steps: work_order_step,
//           Workflows_steps: workflow_steps,
//           Equipments: woEquipment,
//         });

//         return workorderWorkflowResponse;
//       }),
//     );

//     return results;
//   } catch (error) {
//     throw error;
//   }
// }; // add try and catch block to return exception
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
        const [workorderstep, woEquipment, workflows] = await Promise.all([
          getwoworkflowstep(sono, woworkflowitem.work_order_workflow_id),
          fetchWOEquipmentDetails(woworkflowitem.work_order_workflow_id),
          getworkflows(woworkflowitem.workflow_id).then(res => res[0]),
        ]);

        // Use `Promise.all` to handle nested async calls in a batch
        const setPromises = workorderstep.map(async wostepitem => {
          const [workflowstepsres, choiceRes, notesDetails, attachmentDetails] =
            await Promise.all([
              getworkflowsteps(wostepitem.workflow_step_id),
              getworkflowstepchoice(
                wostepitem.workflow_step_id,
                wostepitem.sponsor_id,
                workflows.workflow_id,
              ),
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
            choice_id: choice.workflow_step_choice_id,
            step_id: choice.workflow_step_id,
            response_workflow_id: choice.response_workflow_id,
            response: choice.response,
            contact_list: choice.contact_list,
            created_by: choice.created_by,
            modified_by: choice.modified_by,
            created_date: choice.created_date,
            modified_date: choice.modified_date,
          }));

          // Push data to work_order_step and workflow_steps arrays
          work_order_step.push({
            work_order_step_id: wostepitem.work_order_workflow_step_id || '',
            content_note: wostepitem.content_note || '',
            attachment_list: '',
          });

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
            choice_result: wostepitem.choice_result,
            step_required: workflowstepsres[0].step_required === 1,
            resallowNote: notesDetails.workorder_workflow_step_notes.length > 0,
            resallowAttachment: attachmentDetails.length > 0,
            resallowCustomerView: true,
            step_complete: wostepitem?.step_complete || 0,
            series_number: workflowstepsres[0].series_number, //added newly
            line_number: workflowstepsres[0].line_number, //added newly
          });
        });

        await Promise.all(setPromises);

        // Fetch tags and flag in parallel
        const [workflowtagdetails, flag] = await Promise.all([
          gettagDetails(sono, woworkflowitem.workflow_id),
          findByRecordeRcentViewExists(
            10,
            woworkflowitem.work_order_workflow_id,
            notesTagsTypes.work_order_work_flow,
            sono,
          ),
        ]);

        // Push to response
        workorderWorkflowResponse.push({
          workflow_id: workflows.workflow_id,
          sponsor_id: workflows.sponsor_id,
          work_order_workflow_id: woworkflowitem.work_order_workflow_id,
          workflow_name: workflows.workflow_name,
          workflow_notification_email_list: workflows.notification_email_list,
          workflow_team_id_list: workflows.team_id_list,
          workflow_category: workflows.category,
          work_order_label: woworkflowitem.label_workflow,
          workflow_note: woworkflowitem.notes,
          isInMemoryBoard: flag,
          tags: workflowtagdetails.map(tagdetail => ({
            id: tagdetail.tag_id || '',
            workorder_id: sono || '',
            workflow_id: workflows.workflow_id || '',
            workorder_workflow_id: tagdetail.workorder_workflow_id || '',
            workorder_step_id: tagdetail.workorder_step_id || '',
            name: tagdetail.tag_data || '',
            color: tagdetail.color || '',
          })),
          work_order_steps: work_order_step,
          Workflows_steps: HandleSeriesSubArr(workflow_steps),
          Equipments: woEquipment,
          intial_Workflows_steps: workflow_steps,
        });

        return workorderWorkflowResponse;
      }),
    );

    return results[0];
  } catch (error) {
    throw error;
  }
};

export const woresponseNonComplited = async (sono, stepCompleted) => {
  try {
    let workorderWorkflowResponse = [];
    let workordworkflowarray = [];

    await getWoWorkFlow(sono)
      .then(result => {
        workordworkflowarray = result;
      })
      .catch(error => {});

    const results = await Promise.all(
      workordworkflowarray.map(async woworkflowitem => {
        let work_order_step = [];
        let workflow_steps = [];
        let workorderstep = [];
        await getwoworkflowstepNon(
          sono,
          woworkflowitem.work_order_workflow_id,
          stepCompleted,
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

            const fetchWorkflowSteps = getworkflowsteps(
              wostepitem.workflow_step_id,
            );
            const fetchWorkflowChoice = getworkflowstepchoice(
              wostepitem.workflow_step_id,
              wostepitem.sponsor_id,
              workflows.workflow_id,
            );

            const fetchnotesDetails = getnotesDetails(
              sono,
              wostepitem.workorder_workflow_id,
              wostepitem.work_order_workflow_step_id,
            );

            const fetchattachmentDetails = getAttachmentDetails(
              sono,
              wostepitem.workorder_workflow_id,
              wostepitem.work_order_workflow_step_id,
            );

            const [
              workflowstepsres,
              choiceRes,
              notesDetails,
              attachmentDetails,
            ] = await Promise.all([
              fetchWorkflowSteps,
              fetchWorkflowChoice,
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
              }));
            }

            //further functionality need to be implemented
            // let queryAttachment = {
            //   workorder: sono,
            //   workflow: woworkflowitem.work_order_workflow_id,
            //   step: wostepitem.work_order_step_id,
            //   customer: 0,
            // };
            // let queryNotes = {
            //   workorder: sono,
            //   workorder_workflow: wostepitem.workorder_workflow_id,
            //   workorder_step: wostepitem.work_order_step_id,
            // };
            work_order_step.push({
              work_order_step_id: wostepitem.work_order_workflow_step_id || '',
              content_note: wostepitem.content_note || '',
              attachment_list: '',
            });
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
              choice_result: wostepitem.choice_result,
              step_required: workflowsteps.step_required === 1 ? true : false,
              resallowNote:
                notesDetails.workorder_workflow_step_notes.length > 0
                  ? true
                  : false,
              resallowAttachment: attachmentDetails.length > 0 ? true : false,
              resallowCustomerView: true,
              step_complete: wostepitem?.step_complete,
              series_number: wostepitem?.series_number, //added newly
              line_number: wostepitem?.line_number, //added newly
            });
          });

          await Promise.all(setPromises);
          // ... (Rest of your code)

          const workflowtagdetails = await gettagDetails(
            sono,
            woworkflowitem.workflow_id,
          );
          const flag = await findByRecordeRcentViewExists(
            10,
            woworkflowitem.work_order_workflow_id,
            40,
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
            workflow_note: woworkflowitem.notes,
            isInMemoryBoard: flag,
            // eslint-disable-next-line no-undef
            tags: workflowtagdetails.map(tagdetail => ({
              id: tagdetail.tag_id || '',
              workorder_id: sono || '',
              workflow_id: workflows.workflow_id || '',
              workorder_workflow_id: tagdetail.workorder_workflow_id || '',
              workorder_step_id: tagdetail.workorder_step_id || '',
              name: tagdetail.tag_data || '',
              color: tagdetail.color || '',
            })),
            work_order_steps: work_order_step,
            Workflows_steps: HandleSeriesSubArr(workflow_steps),
            Equipments: woEquipment,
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
        await getRequiredNonCompletedWorkflowSteps(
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

            const fetchWorkflowSteps = getworkflowsteps(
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

            const [
              workflowstepsres,
              choiceRes,
              notesDetails,
              attachmentDetails,
            ] = await Promise.all([
              fetchWorkflowSteps,
              fetchWorkflowChoice,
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
              }));
            }

            //further functionality need to be implemented
            // let queryAttachment = {
            //   workorder: sono,
            //   workflow: woworkflowitem.work_order_workflow_id,
            //   step: wostepitem.work_order_step_id,
            //   customer: 0,
            // };
            // let queryNotes = {
            //   workorder: sono,
            //   workorder_workflow: wostepitem.workorder_workflow_id,
            //   workorder_step: wostepitem.work_order_step_id,
            // };
            work_order_step.push({
              work_order_step_id: wostepitem.work_order_workflow_step_id || '',
              content_note: wostepitem.content_note || '',
              attachment_list: '',
            });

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
              choice_result: wostepitem.choice_result,
              step_required: workflowsteps.step_required === 1 ? true : false,
              resallowNote:
                notesDetails.workorder_workflow_step_notes.length > 0
                  ? true
                  : false,
              resallowAttachment: attachmentDetails.length > 0 ? true : false,
              resallowCustomerView: true,
              step_complete: wostepitem?.step_complete
                ? wostepitem?.step_complete
                : 0,
              series_number: wostepitem?.series_number, //added newly
              line_number: wostepitem?.line_number, //added newly
            });
          });

          await Promise.all(setPromises);
          // ... (Rest of your code)

          const workflowtagdetails = await gettagDetails(
            workOrderID,
            woworkflowitem.workflow_id,
          );
          const flag = await findByRecordeRcentViewExists(
            10, //viewtype
            woworkflowitem.work_order_workflow_id, //refid
            notesTagsTypes.work_order_work_flow, //reftype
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
            workflow_note: woworkflowitem.notes,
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
            work_order_steps: work_order_step,
            intial_Workflows_steps: workflow_steps,
            Workflows_steps: workflow_steps,
            Workflows_steps: HandleSeriesSubArr(workflow_steps),
            Equipments: woEquipment,
          });
        }
        console.log(workorderWorkflowResponse, 'line8786876');
        return workorderWorkflowResponse;
      }),
    );
    return results;
  } catch (error) {
    throw error;
  }
};
export default woresponse;
