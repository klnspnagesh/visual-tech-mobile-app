import db from '../../sqlDatabase/SqliteMainDb';

const getWoWorkFlow = async sono => {
  const workordworkflowarray = [];
  console.log(sono, 'apple');
  await db.transaction(function (tx) {
    tx.executeSql(
      'SELECT * FROM work_order_workflow WHERE work_order_id=?',
      [sono],
      (tx, res) => {
        console.log(res, 'woline11');
        for (let i = 0; i < res.rows.length; i++) {
          // console.log('LINE199' + i + ':', RES.rows.item(i));
          workordworkflowarray.push(res.rows.item(i));
          console.log(workordworkflowarray, 'line15');
        }
        console.log(workordworkflowarray, 'line17');
        return workordworkflowarray;
      },
    );
  });
};

const getwoworkflowstep = async (sono, workflow_id, work_order_workflow_id) => {
  console.log(sono, workflow_id, work_order_workflow_id, 'line30');
  db.transaction(function (tx) {
    tx.executeSql(
      'SELECT * FROM work_order_step WHERE work_order_id=?,workflow_id=?,workorder_workflow_id=?',
      [sono, workflow_id, work_order_workflow_id],
      (tx, RES) => {
        console.log(RES, 'stepline29');
        const workordersteparray = [];
        for (let i = 0; i < RES.rows.length; i++) {
          // console.log('LINE199' + i + ':', RES.rows.item(i));
          workordersteparray.push(RES.rows.item(i));
          // console.log(RES, 'WOSTEPRESULTS');
        }
        console.log(workordersteparray, 'wostepsArray');

        return workordersteparray;
      },
    );
  });
};
const getworkflows = async workflow_id => {
  db.transaction(function (tx) {
    tx.executeSql(
      'SELECT * from work_Flows  WHERE workflow_id=?',
      [workflow_id],
      (tx, res) => {
        const workflows = [];
        for (let i = 0; i < res.rows.length; i++) {
          // console.log('LINE199' + i + ':', RES.rows.item(i));
          workflows.push(res.rows.item(i));
          console.log(workflows, 'kenya');
        }
        return workflows;
      },
    );
  });
};

const getworkflowsteps = async (workflow_id, step_id) => {
  db.transaction(function (tx) {
    tx.executeSql(
      'SELECT * FROM workflow_step WHERE workflow_id=?,step_id= ?',
      [workflow_id, step_id],
      (tx, res) => {
        console.log(res, 'line66');
        const workflowsteps = [];
        for (let i = 0; i < res.rows.length; i++) {
          // console.log('LINE199' + i + ':', RES.rows.item(i));
          workflowsteps.push(res.rows.item(i));
          console.log(workflowsteps, 'israel');
        }
        return workflowsteps;
      },
    );
  });
};

const getworkflowstepchoice = async (workflow_id, step_id, sponsor_id) => {
  db.transaction(function (tx) {
    tx.executeSql(
      'SELECT * FROM workflow_step_choice WHERE workflow_id = ?,step_id=?,sponsor_id=?',
      [workflow_id, step_id, sponsor_id],
      (tx, res) => {
        console.log(res, 'line85');
        const workflowstepchoice = [];
        for (let i = 0; i < res.rows.length; i++) {
          // console.log('LINE199' + i + ':', RES.rows.item(i));
          workflowstepchoice.push(res.rows.item(i));
          console.log(workflowstepchoice, 'israel');
        }
        return workflowstepchoice;
      },
    );
  });
};
const woresponse = sono => {
  console.log(sono, 'line98');
  let workorderWorkflowResponse = [];
  const workordworkflowarray = getWoWorkFlow(sono);
  console.log(workordworkflowarray, 'line99');

  //   workordworkflowarray.map(woworkflowitem => {
  //     const work_order_step = [];
  //     const workflow_steps = [];
  //     let workorderstep = getwoworkflowstep(
  //       sono,
  //       woworkflowitem.workflow_id,
  //       woworkflowitem.work_order_workflow_id,
  //     );

  //     let workflows = getworkflows(woworkflowitem.workflow_id);
  //     //    let  workflowsteps = await getworkflowsteps(workflow_id, step_id)

  //     let workorderstepFunction = workorderstep.map(async wostepitem => {
  //       let workflowsteps = await getworkflowsteps(
  //         wostepitem.workflow_id,
  //         wostepitem.step_id,
  //       );
  //       let workflow_choice = await getworkflowstepchoice(
  //         wostepitem.workflow_id,
  //         wostepitem.step_id,
  //         wostepitem.sponsor_id,
  //       );
  //       let step_choice = [];
  //       if (workflow_choice.length > 0) {
  //         step_choice = workflow_choice.map(choice => ({
  //           choice_id: choice.choice_id,
  //           step_id: choice.step_id,
  //           response_workflow_id: choice.response_workflow_id,
  //           response: choice.response,
  //           contact_list: choice.contact_list,
  //           created_by: choice.created_by,
  //           modified_by: choice.modified_by,
  //           created_date: choice.created_date,
  //           modified_date: choice.modified_date,
  //         }));
  //       }
  //       let queryAttachment = {
  //         workorder: sono,
  //         workflow: woworkflowitem.work_order_workflow_id,
  //         step: wostepitem.work_order_step_id,
  //         customer: 0,
  //       };
  //       let queryNotes = {
  //         workorder: sono,
  //         workorder_workflow: wostepitem.workorder_workflow_id,
  //         workorder_step: wostepitem.work_order_step_id,
  //       };
  //       work_order_step.push({
  //         work_order_step_id: wostepitem.work_order_step_id || '',
  //         content_note: wostepitem.content_note || '',
  //         attachment_list: '',
  //       });

  //       workflow_steps.push({
  //         workflow_step_id: workflowsteps.step_id,
  //         workflow_id: workflowsteps.workflow_id,
  //         work_order_workflow_id: wostepitem.workorder_workflow_id,
  //         workorder_step_id: wostepitem.work_order_step_id,
  //         workorder_step_content_note: wostepitem.content_note,
  //         name: workflowsteps.step_name,
  //         location: workflowsteps.step_location,
  //         type: workflowsteps.step_type,
  //         step_choice,
  //         numeric_type: workflowsteps.numeric_type,
  //         numeric_unit: workflowsteps.numeric_unit,
  //         equipment_required: workflowsteps.equipment_required,
  //         image_required: workflowsteps.image_required,
  //         note_required: workflowsteps.note_required,
  //         transcript_required: workflowsteps.transcript_required,
  //         step_question: workflowsteps.step_question,
  //         step_instructions: workflowsteps.step_instructions,
  //         step_attachments: workflowsteps.step_attachments,
  //         share_customer: workflowsteps.share_customer,
  //         share_knowledge_base: workflowsteps.share_knowledge_base,
  //         read_data_plate: workflowsteps.read_data_plate,
  //         transcribe_video: workflowsteps.transcribe_video,
  //         allow_live_recording: workflowsteps.allow_live_recording,
  //         category: workflowsteps.category,
  //         group_number: workflowsteps.group_number,
  //         group_sub_number: workflowsteps.group_sub_number,
  //         integration_field: workflowsteps.integration_field,
  //         notification_contacts: workflowsteps.notification_contacts,
  //         attachment_list: '',
  //         notes: '',
  //         //   (await this.attachmentService.getAttachmentWoWorkflow(
  //         //     queryAttachment,
  //         //   )) || '',
  //         // notes: (await this.notesService.getNotes(queryNotes)) || '',
  //       });
  //     });
  //     workorderWorkflowResponse.push({
  //       workflow_id: workflows.workflow_id || '',
  //       sponsor_id: workflows.sponsor_id,
  //       work_order_workflow_id: woworkflowitem.work_order_workflow_id,
  //       workflow_name: workflows.name,
  //       workflow_notification_email_list: workflows.notification_email_list,
  //       workflow_team_id_list: workflows.team_id_list,
  //       workflow_category: workflows.category,
  //       work_order_label: woworkflowitem.label,
  //       work_order_notes: woworkflowitem.notes,
  //       tags: '',
  //       //   tags: tag.map(tagdetail => ({
  //       //     id: tagdetail['tag_id'] || '',
  //       //     workorder_id: id || '',
  //       //     workflow_id: workflows['workflow_id'] || '',
  //       //     workorder_workflow_id: tagdetail['workorder_workflow_id'] || '',
  //       //     workorder_step_id: tagdetail['workorder_step_id'] || '',
  //       //     name: tagdetail['tag_data'] || '',
  //       //     color: tagdetail['color'] || '',
  //       //   })),
  //       work_order_steps: work_order_step,
  //       Workflows_steps: workflow_steps,
  //     });
  //     console.log(workorderWorkflowResponse, 'line218');

  //     return workorderWorkflowResponse;
  //   });
};
export default woresponse;
