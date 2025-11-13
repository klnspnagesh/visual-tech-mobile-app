// ──────────────────────────────────────────────────────────────────────
//  fetchNormalizedWorkflows – FULL REPLACEMENT
// ──────────────────────────────────────────────────────────────────────
import { MathTruncHandler } from "../../../../components/MathTruncHandler";
import { getAttachmentDetails } from "../../../../sqlDatabase/LocalDbComponents/DbAttachments";
import { getnotesDetails } from "../../../../sqlDatabase/LocalDbComponents/DbNotes";
import { gettagDetails } from "../../../../sqlDatabase/LocalDbComponents/DbTags";
import {
  fetchWOEquipmentDetails,
  getWoWorkFlow,
  getwoworkflowstep,
} from "../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes";
import { findByRecordeRcentViewExists } from "../../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository";
import { notesTagsTypes } from "../../../../utils/constants";

const safeParse = (str, fallback) => {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
};

export const fetchNormalizedWorkflows = async (sono) => {
  try {
    const workordworkflowarray = (await getWoWorkFlow(sono).catch(() => [])) || [];

    const workflows = [];
    const stepsById = {};
    const stepsByWorkflowId = {};

    await Promise.all(
      workordworkflowarray.map(async (woworkflowitem) => {
        const [workorderstep, woEquipment] = await Promise.all([
          getwoworkflowstep(sono, woworkflowitem.work_order_workflow_id),
          fetchWOEquipmentDetails(woworkflowitem.work_order_workflow_id),
        ]);

        const workflow_parse = safeParse(woworkflowitem.attribute, [{}])[0] || {};
        const wfId = woworkflowitem.work_order_workflow_id;

        // -----------------------------------------------------------------
        // 1. Initialise the workflow entry
        // -----------------------------------------------------------------
        stepsByWorkflowId[wfId] = []; // will contain **only top-level** step IDs

        // -----------------------------------------------------------------
        // 2. Normalise every step into stepsById
        // -----------------------------------------------------------------
        await Promise.all(
          workorderstep.map(async (wostepitem) => {
            const attributeParse = safeParse(wostepitem?.attribute, []);
            const workflowstepsres = attributeParse || [];
            const choiceRes = safeParse(wostepitem?.choice_attribute, []);
            const choiceResdata = safeParse(wostepitem?.choice_result, {});

            const [notesDetails, attachmentDetails] = await Promise.all([
              getnotesDetails(
                sono,
                wostepitem.work_order_workflow_id,
                wostepitem.work_order_workflow_step_id
              ),
              getAttachmentDetails(
                sono,
                wostepitem.work_order_workflow_id,
                wostepitem.work_order_workflow_step_id
              ),
            ]);

            const step_choice = choiceRes.map((choice) => ({
              choice_id: choice?.workflow_step_choice_id,
              step_id: choice.workflow_step_id,
              response_workflow_id: choice.response_workflow_id,
              response: choice.response,
              contact_list: choice.contact_list,
              created_by: choice.created_by,
              modified_by: choice.modified_by,
              created_date: choice.created_date,
              modified_date: choice.modified_date,
              image_required: choice.image_required,
              note_required: choice.note_required,
            }));

            const stepId = wostepitem.work_order_workflow_step_id;

            const step = {
              workflow_step_id: workflowstepsres[0]?.workflow_step_id,
              workflow_id: workflowstepsres[0]?.workflow_id,
              work_order_workflow_id: wostepitem.work_order_workflow_id,
              workorder_step_id: stepId,
              workorder_step_content_note: wostepitem.content_note,
              name: workflowstepsres[0]?.step_name,
              location: workflowstepsres[0]?.step_location,
              type: workflowstepsres[0]?.step_type,
              step_choice,
              numeric_type: workflowstepsres[0]?.numeric_type,
              numeric_unit: workflowstepsres[0]?.numeric_unit,
              equipment_required: workflowstepsres[0]?.equipment_required,
              image_required: workflowstepsres[0]?.image_required,
              note_required: workflowstepsres[0]?.note_required,
              transcript_required: workflowstepsres[0]?.transcript_required,
              step_question: workflowstepsres[0]?.step_question,
              step_instructions: workflowstepsres[0]?.step_instructions,
              step_attachments: workflowstepsres[0]?.step_attachments,
              share_customer: workflowstepsres[0]?.share_customer,
              share_knowledge_base: workflowstepsres[0]?.share_knowledge_base,
              read_data_plate: workflowstepsres[0]?.read_data_plate,
              transcribe_video: workflowstepsres[0]?.transcribe_video,
              allow_live_recording: workflowstepsres[0]?.allow_live_recording,
              category: workflowstepsres[0]?.category,
              group_number: workflowstepsres[0]?.group_number,
              group_sub_number: workflowstepsres[0]?.group_sub_number,
              integration_field: workflowstepsres[0]?.integration_field,
              notification_contacts: workflowstepsres[0]?.notification_contacts,
              attachment_list: attachmentDetails,
              notes: notesDetails,
              content_note: wostepitem.content_note,
              choice_result: choiceResdata?.choice_result,
              automation_work_flow_ids: choiceResdata?.work_order_workflow_ids || [],
              automation_workflows_name: choiceResdata?.workflows_name,
              step_required: workflowstepsres[0]?.step_required,
              resallowNote: notesDetails.workorder_workflow_step_notes?.length > 0,
              resallowAttachment: attachmentDetails?.length > 0,
              resallowCustomerView: workflowstepsres[0]?.share_customer,
              step_complete: wostepitem?.step_complete || 0,
              series_number: workflowstepsres[0]?.series_number,
              line_number: workflowstepsres[0]?.line_number,
              isWfStepsRemaining: false,
              signature_attribute: workflowstepsres[0]?.signature_attributes || {},

              // ---- NEW ----
              childrenIds: [],          // will be filled in the next block
            };

            stepsById[stepId] = step;
            stepsByWorkflowId[wfId].push(stepId); // temporary – will be trimmed later
          })
        );

        // -----------------------------------------------------------------
        // 3. Build hierarchy (childrenIds) and top-level order
        // -----------------------------------------------------------------
        const allStepIds = stepsByWorkflowId[wfId]; // every step ID in this workflow

        // ---- 3a. childrenIds ------------------------------------------------
        allStepIds.forEach((stepId) => {
          const step = stepsById[stepId];

          // parent steps have series_number == null
          // child steps have series_number == parent's line_number
if (step.series_number != null) {
  const parentId = allStepIds.find(
    (id) =>
      id !== stepId && // ✅ exclude self
      stepsById[id].series_number === step.series_number &&
      stepsById[id].type === "Create Series"
  );

  if (parentId) {
    if (!stepsById[parentId].childrenIds) {
      stepsById[parentId].childrenIds = [];
    }
    stepsById[parentId].childrenIds.push(stepId);
  }
} else {
  if (!step.childrenIds) step.childrenIds = [];
}

        });

        // ---- 3b. optional: auto-expand series on first load -----------------
        allStepIds.forEach((id) => {
          const s = stepsById[id];
          if (s.childrenIds?.length) s._expanded = true;
        });

        // ---- 3c. top-level order (only parents) -----------------------------
        stepsByWorkflowId[wfId] = allStepIds.filter(
  (id) =>
    stepsById[id].series_number == null ||
    stepsById[id].type === "Create Series"
)


        // -----------------------------------------------------------------
        // 4. Tags + memory-board flag
        // -----------------------------------------------------------------
        const [workflowtagdetails, flag] = await Promise.all([
          gettagDetails(sono, wfId),
          findByRecordeRcentViewExists(
            10,
            wfId,
            notesTagsTypes.work_order_work_flow,
            sono
          ),
        ]);

        // -----------------------------------------------------------------
        // 5. Push the final workflow object
        // -----------------------------------------------------------------
        workflows.push({
          workflow_id: workflow_parse?.workflow_id,
          sponsor_id: workflow_parse?.sponsor_id,
          work_order_workflow_id: wfId,
          workflow_name:
            workflow_parse?.name || workflow_parse?.workflow_name || "",
          workflow_notification_email_list:
            workflow_parse?.notification_email_list || [],
          workflow_team_id_list: workflow_parse?.team_id_list || [],
          workflow_category: workflow_parse?.category || 0,
          work_order_label: woworkflowitem?.label_workflow,
          workflow_note: woworkflowitem?.note,
          isInMemoryBoard: flag,
          line_number: woworkflowitem?.line_number,
          tags: workflowtagdetails.map((tagdetail) => ({
            id: tagdetail?.tag_id || "",
            workorder_id: MathTruncHandler(sono) || "",
            workflow_id: workflow_parse?.workflow_id || "",
            workorder_workflow_id: tagdetail?.workorder_workflow_id || "",
            workorder_step_id: tagdetail?.workorder_step_id || "",
            name: tagdetail?.tag_data || "",
            color: tagdetail?.color || "",
          })),
          Equipments: woEquipment,
          workflow_complete: woworkflowitem.workflow_complete,
        });
      })
    );

    return { workflows, stepsById, stepsByWorkflowId };
  } catch (error) {
    console.error("fetchNormalizedWorkflows error:", error);
    throw error;
  }
};


// workflowDbService.js

export const fetchSingleNormalizedWorkflow = async (sono, workflowId) => {
  try {
    const { workflows, stepsById, stepsByWorkflowId } = await fetchNormalizedWorkflows(sono);

    // Normalize workflowId as string for consistent comparison
    const wfIdStr = String(workflowId);
    const wfIdNum = Number(workflowId);

    // Find the workflow
    const workflow = workflows.find(
      (w) => String(w.work_order_workflow_id) === wfIdStr
    );
    if (!workflow) throw new Error('Workflow not found');

    // Get step IDs safely
    const stepIds = stepsByWorkflowId[wfIdStr] || stepsByWorkflowId[wfIdNum] || [];

    // Filter steps that belong to this workflow
    const filteredStepsById = Object.fromEntries(
      Object.entries(stepsById).filter(
        ([, step]) =>
          String(step.work_order_workflow_id) === wfIdStr ||
          Number(step.work_order_workflow_id) === wfIdNum
      )
    );

    return {
      workflows: [workflow],
      stepsById: filteredStepsById,
      stepsByWorkflowId: { [wfIdStr]: stepIds },
    };
  } catch (e) {
    console.error('fetchSingleNormalizedWorkflow error:', e);
    return {
      workflows: [],
      stepsById: {},
      stepsByWorkflowId: {},
    };
  }
};

