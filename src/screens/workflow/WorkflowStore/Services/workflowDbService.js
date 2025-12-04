// ──────────────────────────────────────────────────────────────────────
//  fetchNormalizedWorkflows – FULL REPLACEMENT
// ──────────────────────────────────────────────────────────────────────
import { MathTruncHandler } from "../../../../components/MathTruncHandler";
import { getAttachmentDetails } from "../../../../sqlDatabase/LocalDbComponents/DbAttachments";
import { getnotesDetails } from "../../../../sqlDatabase/LocalDbComponents/DbNotes";
import { gettagDetails } from "../../../../sqlDatabase/LocalDbComponents/DbTags";
import {
  fetchWOEquipmentDetails,
  getNonCompletedWorkflowStepLevel,
  getRequiredNonCompletedSeriesSteps,
  getWoWorkFlow,
  getWoWorkFlowbasedonId,
  getwoworkflowstep,
  getwoworkflowstepNon,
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

        const wfId = MathTruncHandler(woworkflowitem.work_order_workflow_id);

        const [workorderstep, woEquipment] = await Promise.all([
          getwoworkflowstep(sono, wfId),
          fetchWOEquipmentDetails(wfId),
        ]);
        const workflow_parse = safeParse(woworkflowitem.attribute, [{}])[0] || {};
        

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

            const stepId = MathTruncHandler(wostepitem.work_order_workflow_step_id);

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
        // 3. Build hierarchy and convert to CLEAN NODE TREE
        // -----------------------------------------------------------------
        const allStepIds = stepsByWorkflowId[wfId]; // every step ID

        // ---- 3a. Populate childrenIds (flat relationships) ----------------
        allStepIds.forEach((stepId) => {
          const step = stepsById[stepId];

          if (!step.childrenIds) step.childrenIds = [];

          // parent rule
          if (step.series_number != null) {
            const parent = allStepIds.find(
              (id) =>
                id !== stepId &&
                stepsById[id].series_number === step.series_number &&
                stepsById[id].type === "Create Series"
            );

            if (parent) {
              stepsById[parent].childrenIds.push(stepId);
            }
          }
        });

        // ---- 3b. Convert steps to a TREE NODE FORMAT ----------------------
        const convertToNode = (id) => {
          // NEW: Sort childrenIds by line_number before recursing
          const sortedChildrenIds = stepsById[id].childrenIds.sort((a, b) => {
            const lineA = stepsById[a]?.line_number ?? Infinity;
            const lineB = stepsById[b]?.line_number ?? Infinity;
            return lineA - lineB;
          });

          return {
            id,
            children: sortedChildrenIds.map(convertToNode),
          };
        };

        // ---- 3c. Collect TRUE TOP-LEVEL nodes only ------------------------
        const topLevelIds = allStepIds.filter(
          (id) =>
            stepsById[id].series_number == null ||
            stepsById[id].type === "Create Series"
        );

        // ---- 3d. Build final recursive tree -------------------------------

        // NEW: Sort topLevelIds by line_number
        const sortedTopLevelIds = topLevelIds.sort((a, b) => {
          const lineA = stepsById[a]?.line_number ?? Infinity;
          const lineB = stepsById[b]?.line_number ?? Infinity;
          return lineA - lineB;
        });

       stepsByWorkflowId[wfId] =  sortedTopLevelIds.map(convertToNode);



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
            workorder_workflow_id: tagdetail?.reference_id || "",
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
    const wfId = MathTruncHandler(workflowId);

    // -----------------------------------------------------------------------
    // STEP 1: Fetch base workflow entry
    // -----------------------------------------------------------------------
    const workordworkflowarray = await getWoWorkFlowbasedonId(
      sono,
      wfId
    ).catch(() => []);

    if (!workordworkflowarray.length) {
      throw new Error("Workflow not found");
    }

    const woworkflowitem = workordworkflowarray[0];

    // Parse workflow attributes
    const workflowParse = safeParse(woworkflowitem?.attribute, [{}])[0] || {};

    // -----------------------------------------------------------------------
    // STEP 2: Fetch steps + equipment for THIS workflow only
    // -----------------------------------------------------------------------
    const [workorderstep, woEquipment] = await Promise.all([
      getwoworkflowstep(sono, wfId),
      fetchWOEquipmentDetails(wfId),
    ]);

    const stepsById = {};
    const childrenMap = {}; // temp for parent/child resolution

    // Pre-register children list
    workorderstep.forEach((step) => {
      const stepId = step.work_order_workflow_step_id;
      childrenMap[stepId] = [];
    });

    // -----------------------------------------------------------------------
    // STEP 3: Fetch sub-data for each step (notes, attachments, choices)
    // -----------------------------------------------------------------------
    await Promise.all(
      workorderstep.map(async (wostepitem) => {
        const attributeParse = safeParse(wostepitem?.attribute, []);
        const stepMeta = attributeParse?.[0] || {};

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
          step_id: choice?.workflow_step_id,
          response_workflow_id: choice?.response_workflow_id,
          response: choice?.response,
          contact_list: choice?.contact_list,
          created_by: choice?.created_by,
          modified_by: choice?.modified_by,
          created_date: choice?.created_date,
          modified_date: choice?.modified_date,
          image_required: choice?.image_required,
          note_required: choice?.note_required,
        }));

        const stepId = wostepitem.work_order_workflow_step_id;

        stepsById[stepId] = {
          workflow_step_id: stepMeta?.workflow_step_id,
          workflow_id: stepMeta?.workflow_id,
          work_order_workflow_id: wostepitem.work_order_workflow_id,
          workorder_step_id: stepId,
          workorder_step_content_note: wostepitem?.content_note,
          name: stepMeta?.step_name,
          location: stepMeta?.step_location,
          type: stepMeta?.step_type,
          step_choice,
          numeric_type: stepMeta?.numeric_type,
          numeric_unit: stepMeta?.numeric_unit,
          equipment_required: stepMeta?.equipment_required,
          image_required: stepMeta?.image_required,
          note_required: stepMeta?.note_required,
          transcript_required: stepMeta?.transcript_required,
          step_question: stepMeta?.step_question,
          step_instructions: stepMeta?.step_instructions,
          step_attachments: stepMeta?.step_attachments,
          share_customer: stepMeta?.share_customer,
          share_knowledge_base: stepMeta?.share_knowledge_base,
          read_data_plate: stepMeta?.read_data_plate,
          transcribe_video: stepMeta?.transcribe_video,
          allow_live_recording: stepMeta?.allow_live_recording,
          category: stepMeta?.category,
          group_number: stepMeta?.group_number,
          group_sub_number: stepMeta?.group_sub_number,
          integration_field: stepMeta?.integration_field,
          notification_contacts: stepMeta?.notification_contacts,
          attachment_list: attachmentDetails,
          notes: notesDetails,
          content_note: wostepitem.content_note,
          choice_result: choiceResdata?.choice_result,
          automation_work_flow_ids: choiceResdata?.work_order_workflow_ids || [],
          automation_workflows_name: choiceResdata?.workflows_name,
          step_required: stepMeta?.step_required,
          resallowNote: notesDetails?.workorder_workflow_step_notes?.length > 0,
          resallowAttachment: attachmentDetails?.length > 0,
          resallowCustomerView: stepMeta?.share_customer,
          step_complete: wostepitem?.step_complete || 0,
          series_number: stepMeta?.series_number,
          line_number: stepMeta?.line_number,
          isWfStepsRemaining: false,
          signature_attribute: stepMeta?.signature_attributes || {},
          childrenIds: childrenMap[stepId],
        };
      })
    );

    // -----------------------------------------------------------------------
    // STEP 4: Build parent-child relationships
    // -----------------------------------------------------------------------
    const stepIds = Object.keys(stepsById).map(Number);

    stepIds.forEach((stepId) => {
      const step = stepsById[stepId];
      const { series_number, type } = step;

      if (series_number != null) {
        const parent = stepIds.find(
          (id) =>
            id !== stepId &&
            stepsById[id].series_number === series_number &&
            stepsById[id].type === "Create Series"
        );

        if (parent) {
          stepsById[parent].childrenIds.push(stepId);
        }
      }
    });

    // -----------------------------------------------------------------------
    // STEP 5: Build tree format (recursive)
    // -----------------------------------------------------------------------
    const convertToNode = (id) => {
      // NEW: Sort childrenIds by line_number before recursing
      const sortedChildrenIds = stepsById[id].childrenIds.sort((a, b) => {
        const lineA = stepsById[a]?.line_number ?? Infinity;
        const lineB = stepsById[b]?.line_number ?? Infinity;
        return lineA - lineB;
      });

      return {
        id,
        children: sortedChildrenIds.map(convertToNode),
      };
    };

    // top-level = steps with no parent OR type === "Create Series"
    const topLevelIds = stepIds.filter(
      (id) =>
        stepsById[id].series_number == null ||
        stepsById[id].type === "Create Series"
    );

    // NEW: Sort topLevelIds by line_number
    const sortedTopLevelIds = topLevelIds.sort((a, b) => {
      const lineA = stepsById[a]?.line_number ?? Infinity;
      const lineB = stepsById[b]?.line_number ?? Infinity;
      return lineA - lineB;
    });

    const stepsByWorkflowId = {
      [wfId]: sortedTopLevelIds.map(convertToNode),
    };

    // -----------------------------------------------------------------------
    // STEP 6: Tags + memory board
    // -----------------------------------------------------------------------
    const [workflowtagdetails, flag] = await Promise.all([
      gettagDetails(sono, wfId),
      findByRecordeRcentViewExists(
        10,
        wfId,
        notesTagsTypes.work_order_work_flow,
        sono
      ),
    ]);

    const workflowObj = {
      workflow_id: workflowParse?.workflow_id,
      sponsor_id: workflowParse?.sponsor_id,
      work_order_workflow_id: wfId,
      workflow_name:
        workflowParse?.name || workflowParse?.workflow_name || "",
      workflow_notification_email_list:
        workflowParse?.notification_email_list || [],
      workflow_team_id_list: workflowParse?.team_id_list || [],
      workflow_category: workflowParse?.category || 0,
      work_order_label: woworkflowitem?.label_workflow,
      workflow_note: woworkflowitem?.note,
      isInMemoryBoard: flag,
      line_number: woworkflowitem?.line_number,
      tags: workflowtagdetails.map((tagdetail) => ({
        id: tagdetail?.tag_id || "",
        workorder_id: sono || "",
        workflow_id: workflowParse?.workflow_id || "",
        workorder_workflow_id: tagdetail?.reference_id || "",
        workorder_step_id: tagdetail?.workorder_step_id || "",
        name: tagdetail?.tag_data || "",
        color: tagdetail?.color || "",
      })),
      Equipments: woEquipment,
      workflow_complete: woworkflowitem?.workflow_complete,
    };

    return {
      workflows: [workflowObj],
      stepsById,
      stepsByWorkflowId,
    };
  } catch (err) {
    console.error("fetchSingleNormalizedWorkflow error:", err);
    return {
      workflows: [],
      stepsById: {},
      stepsByWorkflowId: {},
    };
  }
};



export const fetchIncompleteNormalizedWorkflows = async (
  workOrderID,
  workflowItemID,
  stepCompleted = false,
  stepRequired = true,
) => {
  try {
    const workordworkflowarray = await getWoWorkFlowbasedonId(workOrderID, workflowItemID);
    if (!workordworkflowarray?.length) {
      return { workflows: [], stepsById: {}, stepsByWorkflowId: {} };
    }

    const workflows = [];
    const stepsById = {};
    const stepsByWorkflowId = {};

    await Promise.all(
      workordworkflowarray.map(async (woworkflowitem) => {
        const wfId = MathTruncHandler(woworkflowitem.work_order_workflow_id);

        const incompleteSteps = await getRequiredNonCompletedSeriesSteps(
          workOrderID,
          wfId,
          stepCompleted,
          stepRequired
        );

        // CRITICAL: Skip workflow if no incomplete required steps
        if (!incompleteSteps?.length) return;

        const workflow_parse = safeParse(woworkflowitem.attribute, [{}])[0] || {};
        const [woEquipment, workflowtagdetails, flag] = await Promise.all([
          fetchWOEquipmentDetails(wfId),
          gettagDetails(workOrderID, wfId),
          findByRecordeRcentViewExists(10, wfId, notesTagsTypes.work_order_work_flow, workOrderID),
        ]);

        // Initialize for this workflow
        stepsByWorkflowId[wfId] = [];

        // Process only the incomplete required steps
        await Promise.all(
          incompleteSteps.map(async (wostepitem) => {
            const attributeParse = safeParse(wostepitem.attribute, [{}]);
            const stepAttr = attributeParse[0] || {};
            const choiceRes = safeParse(wostepitem.choice_attribute, []);
            const choiceResdata = safeParse(wostepitem.choice_result, {});

            const [notesDetails, attachmentDetails] = await Promise.all([
              getnotesDetails(workOrderID, wfId, wostepitem.work_order_workflow_step_id),
              getAttachmentDetails(workOrderID, wfId, wostepitem.work_order_workflow_step_id),
            ]);

            const step_choice = choiceRes.map(c => ({
              choice_id: c.workflow_step_choice_id,
              step_id: c.workflow_step_id,
              response_workflow_id: c.response_workflow_id,
              response: c.response,
              contact_list: c.contact_list,
              created_by: c.created_by,
              modified_by: c.modified_by,
              created_date: c.created_date,
              modified_date: c.modified_date,
              image_required: c.image_required,
              note_required: c.note_required,
            }));

            const stepId = wostepitem.work_order_workflow_step_id;

            // Mirror the full step shape used in fetchNormalizedWorkflows
            const step = {
              workflow_step_id: stepAttr.workflow_step_id,
              workflow_id: stepAttr.workflow_id,
              work_order_workflow_id: wfId,
              workorder_step_id: stepId,
              workorder_step_content_note: wostepitem.content_note,
              name: stepAttr.step_name,
              location: stepAttr.step_location,
              type: stepAttr.step_type,
              step_choice,
              numeric_type: stepAttr.numeric_type,
              numeric_unit: stepAttr.numeric_unit,
              equipment_required: stepAttr.equipment_required,
              image_required: stepAttr.image_required,
              note_required: stepAttr.note_required,
              transcript_required: stepAttr.transcript_required,
              step_question: stepAttr.step_question,
              step_instructions: stepAttr.step_instructions,
              step_attachments: stepAttr.step_attachments,
              share_customer: stepAttr.share_customer,
              share_knowledge_base: stepAttr.share_knowledge_base,
              read_data_plate: stepAttr.read_data_plate,
              transcribe_video: stepAttr.transcribe_video,
              allow_live_recording: stepAttr.allow_live_recording,
              category: stepAttr.category,
              group_number: stepAttr.group_number,
              group_sub_number: stepAttr.group_sub_number,
              integration_field: stepAttr.integration_field,
              notification_contacts: stepAttr.notification_contacts,
              attachment_list: attachmentDetails,
              notes: notesDetails,
              content_note: wostepitem.content_note,
              choice_result: choiceResdata?.choice_result,
              automation_work_flow_ids: choiceResdata?.work_order_workflow_ids || [],
              automation_workflows_name: choiceResdata?.workflows_name,
              step_required: stepAttr.step_required,
              resallowNote: notesDetails.workorder_workflow_step_notes?.length > 0,
              resallowAttachment: attachmentDetails?.length > 0,
              resallowCustomerView: stepAttr.share_customer,
              step_complete: wostepitem.step_complete || 0,
              series_number: stepAttr.series_number,
              line_number: stepAttr.line_number || wostepitem.line_number,
              isWfStepsRemaining: true, // preserve the semantics from the original function
              signature_attribute: stepAttr.signature_attributes || {},
              childrenIds: [],
            };

            stepsById[stepId] = step;
            stepsByWorkflowId[wfId].push(stepId);
          })
        );

        // Build hierarchy (same as fetchNormalizedWorkflows)
        const allStepIds = stepsByWorkflowId[wfId];

        // 1) populate childrenIds (flat relationships)
        allStepIds.forEach(id => {
          const s = stepsById[id];
          if (!s) return;
          if (s.series_number != null) {
            const parentId = allStepIds.find(p =>
              p !== id &&
              stepsById[p] &&
              stepsById[p].series_number === s.series_number &&
              stepsById[p].type === "Create Series"
            );
            if (parentId) {
              stepsById[parentId].childrenIds.push(id);
            }
          }
        });

        // 2) convert to tree nodes like fetchNormalizedWorkflows
        const convertToNode = (id) => {
          // NEW: Sort childrenIds by line_number before recursing
          const sortedChildrenIds = stepsById[id].childrenIds.sort((a, b) => {
            const lineA = stepsById[a]?.line_number ?? Infinity;
            const lineB = stepsById[b]?.line_number ?? Infinity;
            return lineA - lineB;
          });

          return {
            id,
            children: sortedChildrenIds.map(convertToNode),
          };
        };

        const topLevelIds = allStepIds.filter(id =>
          stepsById[id].series_number == null || stepsById[id].type === "Create Series"
        );

        // NEW: Sort topLevelIds by line_number
        const sortedTopLevelIds = topLevelIds.sort((a, b) => {
          const lineA = stepsById[a]?.line_number ?? Infinity;
          const lineB = stepsById[b]?.line_number ?? Infinity;
          return lineA - lineB;
        });

       stepsByWorkflowId[wfId] =  sortedTopLevelIds.map(convertToNode);

        // Push workflow (identical structure)
        workflows.push({
          workflow_id: workflow_parse.workflow_id,
          sponsor_id: workflow_parse.sponsor_id,
          work_order_workflow_id: wfId,
          workflow_name: workflow_parse.name || workflow_parse.workflow_name || "",
          workflow_notification_email_list: workflow_parse.notification_email_list || [],
          workflow_team_id_list: workflow_parse.team_id_list || [],
          workflow_category: workflow_parse.category || 0,
          work_order_label: woworkflowitem.label_workflow || woworkflowitem.label,
          workflow_note: woworkflowitem.note,
          isInMemoryBoard: flag,
          line_number: woworkflowitem.line_number,
          tags: (workflowtagdetails || []).map(t => ({
            id: t.tag_id || "",
            workorder_id: workOrderID || "",
            workflow_id: workflow_parse.workflow_id || "",
            workorder_workflow_id: t.reference_id || "",
            workorder_step_id: t.workorder_step_id || "",
            name: t.tag_data || "",
            color: t.color || "",
          })),
          Equipments: woEquipment,
          workflow_complete: woworkflowitem.workflow_complete,
        });
      })
    );

    return { workflows, stepsById, stepsByWorkflowId };
  } catch (error) {
    console.error("fetchIncompleteNormalizedWorkflows error:", error);
    return { workflows: [], stepsById: {}, stepsByWorkflowId: {} };
  }
};




export const fetchNonCompletedNormalizedWorkflows = async (
  sono,
  stepCompleted = false,
  stepRequired = false
) => {
  const workOrderID = MathTruncHandler(sono);

  try {
    const workflowArray = await getWoWorkFlow(workOrderID);
    if (!workflowArray?.length) {
      return { workflows: [], stepsById: {}, stepsByWorkflowId: {} };
    }

    const workflows = [];
    const stepsById = {};
    const stepsByWorkflowId = {};

    await Promise.all(
      workflowArray.map(async (wfItem) => {
        const wfId = MathTruncHandler(wfItem.work_order_workflow_id);

        // STEP SOURCE (your original logic — unchanged)
        const stepsRaw = stepRequired
          ? await getRequiredNonCompletedSeriesSteps(
              workOrderID,
              wfId,
              stepCompleted,
              stepRequired
            )
          : await getwoworkflowstepNon(workOrderID, wfId, stepCompleted);

        if (!stepsRaw?.length) return;

        const workflowMeta = safeParse(wfItem.attribute, [{}])[0] || {};

        const [equipment, tagDetails, recentViewFlag] = await Promise.all([
          fetchWOEquipmentDetails(wfId),
          gettagDetails(workOrderID, wfId),
          findByRecordeRcentViewExists(
            10,
            wfId,
            notesTagsTypes.work_order_work_flow,
            workOrderID
          ),
        ]);

        stepsByWorkflowId[wfId] = [];

        // BUILD STEPS (aligned with fetchNormalizedWorkflows)
        await Promise.all(
          stepsRaw.map(async (item) => {
            const stepAttr = safeParse(item.attribute, [{}])[0] || {};
            const choiceList = safeParse(item.choice_attribute, []);
            const choiceResult = safeParse(item.choice_result, {});

            const [notes, attachments] = await Promise.all([
              getnotesDetails(workOrderID, wfId, item.work_order_workflow_step_id),
              getAttachmentDetails(workOrderID, wfId, item.work_order_workflow_step_id),
            ]);

            const step_choice = choiceList.map((c) => ({
              choice_id: c.workflow_step_choice_id,
              step_id: c.workflow_step_id,
              response_workflow_id: c.response_workflow_id,
              response: c.response,
              contact_list: c.contact_list,
              created_by: c.created_by,
              modified_by: c.modified_by,
              created_date: c.created_date,
              modified_date: c.modified_date,
              image_required: c.image_required,
              note_required: c.note_required,
            }));

            const stepId = item.work_order_workflow_step_id;

            const step = {
              workflow_step_id: stepAttr.workflow_step_id,
              workflow_id: stepAttr.workflow_id,
              work_order_workflow_id: wfId,
              workorder_step_id: stepId,
              name: stepAttr.step_name,
              type: stepAttr.step_type,
              location: stepAttr.step_location,

              // Required common fields
              step_choice,
              numeric_type: stepAttr.numeric_type,
              numeric_unit: stepAttr.numeric_unit,
              equipment_required: stepAttr.equipment_required,
              image_required: stepAttr.image_required,
              note_required: stepAttr.note_required,
              transcript_required: stepAttr.transcript_required,

              step_question: stepAttr.step_question,
              step_instructions: stepAttr.step_instructions,
              step_attachments: stepAttr.step_attachments,

              share_customer: stepAttr.share_customer,
              share_knowledge_base: stepAttr.share_knowledge_base,
              read_data_plate: stepAttr.read_data_plate,
              transcribe_video: stepAttr.transcribe_video,
              allow_live_recording: stepAttr.allow_live_recording,

              category: stepAttr.category,
              group_number: stepAttr.group_number,
              group_sub_number: stepAttr.group_sub_number,
              integration_field: stepAttr.integration_field,
              notification_contacts: stepAttr.notification_contacts,

              notes,
              attachment_list: attachments,
              content_note: item.content_note,

              choice_result: choiceResult?.choice_result,
              automation_work_flow_ids: choiceResult?.work_order_workflow_ids || [],
              automation_workflows_name: choiceResult?.workflows_name || [],

              step_required: stepAttr.step_required,
              step_complete: item.step_complete || 0,

              series_number: stepAttr.series_number,
              line_number: stepAttr.line_number || item.line_number,
              isWfStepsRemaining: stepRequired ? true : false,

              signature_attribute: stepAttr.signature_attributes || {},

              resallowNote:
                notes?.workorder_workflow_step_notes?.length > 0,
              resallowAttachment: attachments?.length > 0,
              resallowCustomerView: stepAttr.share_customer,

              childrenIds: [],
            };

            stepsById[stepId] = step;
            stepsByWorkflowId[wfId].push(stepId);
          })
        );

        // HIERARCHY (100% identical to fetchNormalizedWorkflows)
        const allIds = stepsByWorkflowId[wfId];

        allIds.forEach((id) => {
          const s = stepsById[id];
          if (s.series_number != null) {
            const parentId = allIds.find(
              (p) =>
                p !== id &&
                stepsById[p]?.series_number === s.series_number &&
                stepsById[p]?.type === "Create Series"
            );
            if (parentId) stepsById[parentId].childrenIds.push(id);
          }
        });

        // Keep only top-level nodes
       // 2) convert to tree nodes like fetchNormalizedWorkflows
        const convertToNode = (id) => {
          // NEW: Sort childrenIds by line_number before recursing
          const sortedChildrenIds = stepsById[id].childrenIds.sort((a, b) => {
            const lineA = stepsById[a]?.line_number ?? Infinity;
            const lineB = stepsById[b]?.line_number ?? Infinity;
            return lineA - lineB;
          });

          return {
            id,
            children: sortedChildrenIds.map(convertToNode),
          };
        };

        const topLevelIds = allIds.filter(id =>
          stepsById[id].series_number == null || stepsById[id].type === "Create Series"
        );

        // NEW: Sort topLevelIds by line_number
        const sortedTopLevelIds = topLevelIds.sort((a, b) => {
          const lineA = stepsById[a]?.line_number ?? Infinity;
          const lineB = stepsById[b]?.line_number ?? Infinity;
          return lineA - lineB;
        });

       stepsByWorkflowId[wfId] =  sortedTopLevelIds.map(convertToNode);

        // PUSH WORKFLOW
        workflows.push({
          workflow_id: workflowMeta.workflow_id,
          sponsor_id: workflowMeta.sponsor_id,
          work_order_workflow_id: wfId,

          workflow_name:
            workflowMeta.name || workflowMeta.workflow_name || "",

          workflow_notification_email_list:
            workflowMeta.notification_email_list || [],
          workflow_team_id_list: workflowMeta.team_id_list || [],
          workflow_category: workflowMeta.category || 0,

          work_order_label: wfItem.label_workflow || wfItem.label,
          workflow_note: wfItem.note,
          line_number: wfItem.line_number,

          isInMemoryBoard: recentViewFlag,

          tags: tagDetails.map((t) => ({
            id: t.tag_id || "",
            workorder_id: workOrderID,
            workflow_id: workflowMeta.workflow_id || "",
            workorder_workflow_id: t.reference_id || "",
            workorder_step_id: t.workorder_step_id || "",
            name: t.tag_data || "",
            color: t.color || "",
          })),

          Equipments: equipment,
          workflow_complete: wfItem.workflow_complete,
        });
      })
    );

    return { workflows, stepsById, stepsByWorkflowId };
  } catch (err) {
    console.error("fetchNonCompletedNormalizedWorkflows error:", err);
    return { workflows: [], stepsById: {}, stepsByWorkflowId: {} };
  }
};



// workflowDbService.js
export const fetchSeriesChildrenNormalized = async (
  sono,
  workflowId,
  seriesNumber,
  stepRequiredOnly = true,
  parentStepId
) => {
  try {
    const workorderSteps = await getNonCompletedWorkflowStepLevel(
      sono,
      workflowId,
      false,
      stepRequiredOnly,
      seriesNumber
    );

    if (!workorderSteps?.length) {
      return { newSteps: {}, childIds: [] };
    }

    const newSteps = {};
    const childIds = [];

    // -------------------------------------------------------------
    // 1. Normalize like fetchNormalizedWorkflows()
    // -------------------------------------------------------------
    await Promise.all(
      workorderSteps.map(async (step) => {
        const attr = safeParse(step.attribute, [{}])[0] || {};
        const choiceRes = safeParse(step.choice_attribute, []);
        const choiceResult = safeParse(step.choice_result, {});

        const stepId = step.work_order_workflow_step_id;

        // ❌ Important: skip self-parent
        if (stepId === parentStepId) return;

        const [notesDetails, attachmentDetails] = await Promise.all([
          getnotesDetails(sono, workflowId, stepId),
          getAttachmentDetails(sono, workflowId, stepId)
        ]);

        const step_choice = choiceRes.map(c => ({
          choice_id: c.workflow_step_choice_id,
          step_id: c.workflow_step_id,
          response_workflow_id: c.response_workflow_id,
          response: c.response,
          contact_list: c.contact_list,
          created_by: c.created_by,
          modified_by: c.modified_by,
          created_date: c.created_date,
          modified_date: c.modified_date,
          image_required: c.image_required,
          note_required: c.note_required,
        }));

        // -------------------------------------------------------------
        // 2. CREATE NORMALIZED STEP (exactly same shape as main fetch)
        // -------------------------------------------------------------
        const normalizedStep = {
          workflow_step_id: attr.workflow_step_id,
          workflow_id: attr.workflow_id,
          work_order_workflow_id: workflowId,
          workorder_step_id: stepId,

          // meta
          workorder_step_content_note: step.content_note,
          name: attr.step_name,
          location: attr.step_location,
          type: attr.step_type,

          // choices
          step_choice,

          // numeric fields
          numeric_type: attr.numeric_type,
          numeric_unit: attr.numeric_unit,

          // requirements
          equipment_required: attr.equipment_required,
          image_required: attr.image_required,
          note_required: attr.note_required,
          transcript_required: attr.transcript_required,

          // text / instructions
          step_question: attr.step_question,
          step_instructions: attr.step_instructions,
          step_attachments: attr.step_attachments,

          // sharing
          share_customer: attr.share_customer,
          share_knowledge_base: attr.share_knowledge_base,

          // extra workflow fields
          read_data_plate: attr.read_data_plate,
          transcribe_video: attr.transcribe_video,
          allow_live_recording: attr.allow_live_recording,
          category: attr.category,
          group_number: attr.group_number,
          group_sub_number: attr.group_sub_number,
          integration_field: attr.integration_field,

          notification_contacts: attr.notification_contacts,

          // attachments + notes
          attachment_list: attachmentDetails,
          notes: notesDetails,
          content_note: step.content_note,

          // automation
          choice_result: choiceResult?.choice_result,
          automation_work_flow_ids: choiceResult?.work_order_workflow_ids || [],
          automation_workflows_name: choiceResult?.workflows_name,

          // flags
          step_required: attr.step_required,
          resallowNote: notesDetails.workorder_workflow_step_notes?.length > 0,
          resallowAttachment: attachmentDetails?.length > 0,
          resallowCustomerView: attr.share_customer,
          step_complete: step.step_complete || 0,

          // ordering
          series_number: attr.series_number,
          line_number: attr.line_number,

          // new flag same as main fetch
          isWfStepsRemaining: [0, false, null, undefined].includes(step.step_complete),

          signature_attribute: attr.signature_attributes || {},

          // 🚀 children containers (consistent with main)
          childrenIds: [],
        };

        newSteps[stepId] = normalizedStep;
        childIds.push(stepId);
      })
    );

    // -------------------------------------------------------------
    // 3. SORT children by line_number exactly like main fetch
    // -------------------------------------------------------------
    const sortedChildIds = childIds.sort((a, b) => {
      const la = newSteps[a]?.line_number || 0;
      const lb = newSteps[b]?.line_number || 0;
      return la - lb;
    });

    return {
      newSteps,
      childIds: sortedChildIds
    };

  } catch (error) {
    console.error("fetchSeriesChildrenNormalized error:", error);
    return { newSteps: {}, childIds: [] };
  }
};
