// ──────────────────────────────────────────────────────────────────────
//  fetchNormalizedWorkflows – FULL REPLACEMENT
// ──────────────────────────────────────────────────────────────────────
import { MathTruncHandler, MathTruncStringHandler } from "../../../../components/MathTruncHandler";
import { getIsStartedWfByWoWfId } from "../../../../services/StatusChangeService";
import { getAttachmentDetails, getStepInstructionAttachments } from "../../../../sqlDatabase/LocalDbComponents/DbAttachments";
import { getnotesDetails } from "../../../../sqlDatabase/LocalDbComponents/DbNotes";
import { gettagDetails } from "../../../../sqlDatabase/LocalDbComponents/DbTags";
import {
  fetchWOEquipmentDetails,
  getNonCompletedWorkflowStepLevel,
  getRequiredNonCompletedSeriesSteps,
  getSpecificWfStepByStepId,
  getWoWorkFlow,
  getWoStepContacts,
  getWoWorkFlowbasedonId,
  getwoworkflowstep,
  getwoworkflowstepNon,
} from "../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes";
import { findByRecordeRcentViewExists } from "../../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository";
import { notesTagsTypes } from "../../../../utils/constants";
import { workflowReferenceTypes } from '../../WorkflowParent';

const safeParse = (str, fallback) => {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
};

export const fetchNormalizedWorkflows = async (sono, assignmentId) => {
  try {
    const workordworkflowarray = (await getWoWorkFlow(sono).catch(() => [])) || [];
    const workflows = [];
    const stepsById = {};
    const stepsByWorkflowId = {};

    await Promise.all(
      workordworkflowarray.map(async (woworkflowitem, index) => {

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
        workorderstep.map((wostepitem) =>
          buildWOStepObject(sono, wostepitem).then((step) => {
            step.isParentStep = true;
            const stepId = step.workorder_step_id;
            stepsById[stepId] = step;
            stepsByWorkflowId[wfId].push(stepId);
          })
        )
      );

        // -----------------------------------------------------------------
        // 2.5. Worklist loop — fetch and register wostepsids nested steps
        // -----------------------------------------------------------------
        const processedInWf = new Set();
        const nestedChildStepIds = new Set();
        let wfWorklist = [...stepsByWorkflowId[wfId]];

        while (wfWorklist.length > 0) {
          const nextWfWorklist = [];

          for (const stepId of wfWorklist) {
            if (processedInWf.has(String(stepId))) continue;
            processedInWf.add(String(stepId));

            const step = stepsById[stepId];
            if (!step) continue;

            const stepWfId = step.work_order_workflow_id ?? wfId;
            for (const nestedId of (step.wostepsids || [])) {
              const nestedStep = await getSpecificWfStepByStepId(sono, stepWfId, nestedId);
              if (!nestedStep) continue;

              const nKey = nestedStep.workorder_step_id;

              nestedStep.isParentStep = nestedStep.type === "Create Series";
              if (!nestedStep.isParentStep) {
                nestedStep.parent_work_order_workflow_id = wfId;
              }
              nestedChildStepIds.add(String(nKey));

              stepsById[nKey] = nestedStep;
              nextWfWorklist.push(String(nKey));
            }
          }

          wfWorklist = nextWfWorklist;
        }

        // -----------------------------------------------------------------
        // 3. Build hierarchy and convert to CLEAN NODE TREE (safer version)
        // -----------------------------------------------------------------
        const allStepIds = stepsByWorkflowId[wfId];
        const stepIds = Object.keys(stepsById);

        // ---- 3a. Index parents by series_number and link children safely ----
        const seriesParentIndex = Object.create(null);

        // First pass: index "Create Series" parents (use the first one found)
        for (const stepId of stepIds) {
          const s = stepsById[stepId];
          if (!s) continue;

          if (s.type === "Create Series" && s.series_number != null) {
            // If duplicates exist, warn but keep the first one as the parent
            if (seriesParentIndex[s.series_number] && seriesParentIndex[s.series_number] !== stepId) {
              // Optional: log duplicate parents; this situation can form cycles if not handled
              // console.warn(`Duplicate 'Create Series' parent for series_number=${s.series_number}:`,
              //             seriesParentIndex[s.series_number], 'and', stepId);
            } else {
              seriesParentIndex[s.series_number] = stepId;
            }
          }
        }

        // Ensure childrenIds arrays exist
        for (const stepId of stepIds) {
          const s = stepsById[stepId];
          if (!s) continue;
          if (!Array.isArray(s.childrenIds)) s.childrenIds = [];
        }

        // Second pass: attach non-parent steps to their parent for the same series_number
        for (const stepId of stepIds) {
          const s = stepsById[stepId];
          if (!s) continue;

          // Only non-"Create Series" steps should be children
          if (s.series_number != null && s.type !== "Create Series") {
            const parentId = seriesParentIndex[s.series_number];
            if (parentId && parentId !== stepId) {
              const parentChildren = stepsById[parentId].childrenIds;

              // Avoid duplicates and self-links
              if (!parentChildren.includes(stepId) && stepId !== parentId) {
                parentChildren.push(stepId);
              }
            }
          }
        }

        for (const stepId of stepIds) {
          const s = stepsById[stepId];
          if (!s || !Array.isArray(s.wostepsids) || s.wostepsids.length === 0) continue;

          const wostepsidsSet = new Set(s.wostepsids.map(String));
          const filteredWostepsids = s.wostepsids.filter(wid => {
            const childStep = stepsById[wid] ?? stepsById[Number(wid)];
            if (!childStep || childStep.series_number == null || childStep.type === "Create Series") {
              return true;
            }
            const parentId = seriesParentIndex[childStep.series_number];
            return !(parentId != null && wostepsidsSet.has(String(parentId)));
          });

          if (filteredWostepsids.length !== s.wostepsids.length) {
            s.wostepsids = filteredWostepsids;
          }
        }

        // ---- 3b. Convert steps to a TREE NODE FORMAT with cycle guard ----
        const convertToNode = (id, path = new Set()) => {
          const step = stepsById[id];
          if (!step) return null;

          // Cycle detection: if we revisit any ID in the current recursion path, stop.
          if (path.has(id)) {
            return { id, children: [] };
          }

          // New path set for this branch (copy, not shared across siblings)
          const nextPath = new Set(path);
          nextPath.add(id);

          // Use a fresh array (don't mutate original), filter out bad/missing IDs and self
          const uniqueChildIds = Array.from(new Set(step.childrenIds || []))
            .filter((childId) => childId !== id && stepsById[childId]);

          // Sort by line_number before recursing
          uniqueChildIds.sort((a, b) => {
            const lineA = stepsById[a]?.line_number ?? Infinity;
            const lineB = stepsById[b]?.line_number ?? Infinity;
            return lineA - lineB;
          });

          const children = [];
          for (const childId of uniqueChildIds) {
            const childNode = convertToNode(childId, nextPath);
            if (childNode) children.push(childNode);
          }

          return { id, children };
        };

        // ---- 3c. Collect TRUE TOP-LEVEL nodes only ------------------------
        const topLevelIds = allStepIds.filter((id) => {
          if (nestedChildStepIds.has(String(id))) { return false; }
          const s = stepsById[id];
          if (!s) return false;

          // Top-level are either without series_number OR explicitly "Create Series"
          return s.series_number == null || s.type === "Create Series";
        });

        // ---- 3d. Build final recursive tree (sorted) ----------------------
        const sortedTopLevelIds = [...topLevelIds].sort((a, b) => {
          const lineA = stepsById[a]?.line_number ?? Infinity;
          const lineB = stepsById[b]?.line_number ?? Infinity;
          return lineA - lineB;
        });

        stepsByWorkflowId[wfId] = sortedTopLevelIds
          .map((id) => convertToNode(id))
          .filter(Boolean);


        // -----------------------------------------------------------------
        // 4. Tags + memory-board flag
        // -----------------------------------------------------------------
        const [workflowtagdetails, flag, isStartedWorkflow] = await Promise.all([
          gettagDetails(wfId),
          findByRecordeRcentViewExists(
            10,
            wfId,
            workflowReferenceTypes().workflow,
            sono
          ),
          assignmentId
            ? getIsStartedWfByWoWfId(sono, wfId, assignmentId)
            : Promise.resolve(false),
        ]);
        
        // -----------------------------------------------------------------
        // 5. Store the final workflow object at its query position, not in the
        //    order the parallel loads finish (ties on line_number keep query order)
        // -----------------------------------------------------------------
        workflows[index] = {
          workflow_id: workflow_parse?.workflow_id,
          sponsor_id: workflow_parse?.sponsor_id,
          work_order_workflow_id: wfId,
          workflow_name:
            workflow_parse?.name || workflow_parse?.workflow_name || "",
          workflow_notification_email_list:
            workflow_parse?.notification_email_list || [],
          workflow_team_id_list: workflow_parse?.team_id_list || [],
          workflow_category: workflow_parse?.category || 0,
          workflow_required: workflow_parse?.workflow_required === true,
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
          is_started_workflow: isStartedWorkflow || false,
        };
      })
    );

    return { workflows, stepsById, stepsByWorkflowId };
  } catch (error) {
    console.error("fetchNormalizedWorkflows error:", error);
    throw error;
  }
};


// workflowDbService.js
export const fetchSingleNormalizedWorkflow = async (sono, workflowId, assignmentId) => {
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

        const [notesDetails, attachmentDetails, instructionDetails, stepContacts] = await Promise.all([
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
          getStepInstructionAttachments(stepMeta?.workflow_step_id).catch(() => []),
          getWoStepContacts(wostepitem?.contact_id),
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
          step_instruction_list: instructionDetails,
          notes: notesDetails,
          content_note: wostepitem.content_note,
          choice_result: choiceResdata?.choice_result,
          automation_work_flow_ids: choiceResdata?.work_order_workflow_ids || [],
          automation_workflows_name: choiceResdata?.workflows_name,
          wostepsids: choiceResdata?.wostepsids || [],
          isParentStep: true,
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
          master_form: stepMeta?.master_form,
          multi_workflow: stepMeta?.multi_workflow,
          associated_workflow: stepMeta?.associated_workflow,
          warranty: stepMeta?.warranty,
          contact_id: wostepitem?.contact_id ?? null,
          contacts: stepContacts,
        };
      })
    );

    // -----------------------------------------------------------------------
    // STEP 3.5: Worklist loop — attach wostepsids + automation workflow steps
    // -----------------------------------------------------------------------
    const nestedChildStepIds = new Set();
    const processedStepIds = new Set();
    let worklist = Object.keys(stepsById);

    while (worklist.length > 0) {
      const nextWorklist = [];

      for (const stepId of worklist) {
        if (processedStepIds.has(stepId)) continue;
        processedStepIds.add(stepId);

        const step = stepsById[stepId];
        if (!step) continue;

        const nestedIds = step.wostepsids || [];
        const stepWfId = step.work_order_workflow_id ?? wfId;

        for (const nestedId of nestedIds) {
          const nestedStep = await getSpecificWfStepByStepId(sono, stepWfId, nestedId);

          if (!nestedStep) continue;

          const nKey = nestedStep.workorder_step_id;
          nestedStep.isParentStep = nestedStep.type === "Create Series";
          if (!nestedStep.isParentStep) {
            nestedStep.parent_work_order_workflow_id = wfId;
          }
          nestedChildStepIds.add(String(nKey));

          stepsById[nKey] = nestedStep;
          nextWorklist.push(String(nKey));
        }
      }

      worklist = nextWorklist;
    }

    // -----------------------------------------------------------------------
    // STEP 4: Build parent-child relationships (SAFE version)
    // -----------------------------------------------------------------------
    const stepIds = Object.keys(stepsById).map(MathTruncStringHandler);
    // Ensure all steps have children arrays
    for (const id of stepIds) {
      if (!Array.isArray(stepsById[id].childrenIds)) {
        stepsById[id].childrenIds = [];
      }
    }

    // Index the canonical parent per series_number (first 'Create Series' wins)
    const seriesParentIndex = Object.create(null);
    for (const id of stepIds) {
      const s = stepsById[id];
      if (!s) continue;

      // Make sure 'type' is present in stepsById entries
      // If your meta uses 'step_type', populate s.type when creating stepsById.
      if (s.type === "Create Series" && s.series_number != null) {
        if (!(s.series_number in seriesParentIndex)) {
          seriesParentIndex[s.series_number] = id;
        }
      }
    }

    // Attach non-parent steps to their series parent
    for (const id of stepIds) {
      const s = stepsById[id];
      if (!s) continue;

      if (s.series_number != null && s.type !== "Create Series") {
        const parentId = seriesParentIndex[s.series_number];
        if (parentId && parentId !== id) {
          const parentChildren = stepsById[parentId].childrenIds;

          if (!parentChildren.includes(id)) {
            parentChildren.push(id);
          }
        }
      }
    }
    for (const id of stepIds) {
      const s = stepsById[id];
      if (!s || !Array.isArray(s.wostepsids) || s.wostepsids.length === 0) continue;

      const wostepsidsSet = new Set(s.wostepsids.map(String));
      const filteredWostepsids = s.wostepsids.filter(wid => {
        const childStep = stepsById[wid] ?? stepsById[Number(wid)];
        if (!childStep || childStep.series_number == null || childStep.type === "Create Series") {
          return true;
        }
        const parentId = seriesParentIndex[childStep.series_number];
        return !(parentId != null && wostepsidsSet.has(String(parentId)));
      });

      if (filteredWostepsids.length !== s.wostepsids.length) {
        s.wostepsids = filteredWostepsids;
      }
    }

    // -----------------------------------------------------------------------
    // STEP 5: Build tree format (SAFE recursive with cycle guard)
    // -----------------------------------------------------------------------
    const convertToNode = (id, path = new Set()) => {
      const step = stepsById[id];
      if (!step) return null;

      // Cycle detection: if revisiting an ancestor, prune children to break the loop
      if (path.has(id)) {
        return { id, children: [] };
      }

      // Use a fresh path set per branch
      const nextPath = new Set(path);
      nextPath.add(id);

      // Dedupe and filter invalid/missing children and self references
      const uniqueChildIds = Array.from(new Set(step.childrenIds || []))
        .filter((childId) => childId !== id && stepsById[childId]);

      // Sort children by line_number (stable criteria)
      uniqueChildIds.sort((a, b) => {
        const lineA = stepsById[a]?.line_number ?? Infinity;
        const lineB = stepsById[b]?.line_number ?? Infinity;
        return lineA - lineB;
      });

      const children = [];
      for (const childId of uniqueChildIds) {
        const childNode = convertToNode(childId, nextPath);
        if (childNode) children.push(childNode);
      }

      return { id, children };
    };

    // Top-level = no series_number OR explicitly "Create Series", but never a nested child from step 3.5
    const topLevelIds = stepIds.filter((id) => {
      // nestedChildStepIds holds String keys, while stepIds are numbers on iOS
      // (MathTruncStringHandler -> Math.trunc). Compare via String(id) so the
      // exclusion matches — otherwise nested children leak into top-level and
      // render twice (once inline under the parent, once as a top-level sibling).
      if (nestedChildStepIds.has(String(id))) { return false; }
      const s = stepsById[id];
      if (!s) return false;
      return s.series_number == null || s.type === "Create Series";
    });

    // Sort top-level by line_number without mutating underlying step data
    const sortedTopLevelIds = [...topLevelIds].sort((a, b) => {
      const lineA = stepsById[a]?.line_number ?? Infinity;
      const lineB = stepsById[b]?.line_number ?? Infinity;
      return lineA - lineB;
    });

    const stepsByWorkflowId = {
      [wfId]: sortedTopLevelIds
        .map((id) => convertToNode(id))
        .filter(Boolean),
    };

    // -----------------------------------------------------------------------
    // STEP 6: Tags + memory board
    // -----------------------------------------------------------------------
    const [workflowtagdetails, flag, isStartedWorkflow] = await Promise.all([
      gettagDetails(wfId),
      findByRecordeRcentViewExists(
        10,
        wfId,
        workflowReferenceTypes().workflow,
        sono
      ),
      assignmentId
        ? getIsStartedWfByWoWfId(sono, wfId, assignmentId)
        : Promise.resolve(false),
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
      workflow_required: workflowParse?.workflow_required === true,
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
      is_started_workflow: isStartedWorkflow || false,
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
  assignmentId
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

        const incompleteStepsRaw = await getRequiredNonCompletedSeriesSteps(
          workOrderID,
          wfId,
          stepCompleted,
          stepRequired
        );

        // Filter out automation nested steps — same logic as getwoworkflowstep.
        // Nested step IDs live in choice_attribute → reference_object (referencetype 51).
        const nestedIds = new Set();
        for (const step of (incompleteStepsRaw || [])) {
          try {
            const choiceAttr = JSON.parse(step.choice_attribute);
            if (!Array.isArray(choiceAttr)) { continue; }
            for (const choice of choiceAttr) {
              if (!Array.isArray(choice.reference_object)) { continue; }
              for (const ref of choice.reference_object) {
                if (ref.referencetype === 51 && Array.isArray(ref.reference_ids)) {
                  for (const id of ref.reference_ids) { nestedIds.add(Number(id)); }
                }
              }
            }
          } catch {}
        }
        const incompleteSteps = nestedIds.size > 0
          ? incompleteStepsRaw.filter(s => !nestedIds.has(Number(s.workflow_step_id)))
          : incompleteStepsRaw;

        // CRITICAL: Skip workflow if no visible incomplete required steps
        if (!incompleteSteps?.length) return;

        const workflow_parse = safeParse(woworkflowitem.attribute, [{}])[0] || {};
        const [woEquipment, workflowtagdetails, flag, isStartedWorkflow] = await Promise.all([
          fetchWOEquipmentDetails(wfId),
          gettagDetails(wfId),
          findByRecordeRcentViewExists(10, wfId, workflowReferenceTypes().workflow, workOrderID),
          assignmentId
            ? getIsStartedWfByWoWfId(workOrderID, wfId, assignmentId)
            : Promise.resolve(false),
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

            const [notesDetails, attachmentDetails, instructionDetails, stepContacts] = await Promise.all([
              getnotesDetails(workOrderID, wfId, wostepitem.work_order_workflow_step_id),
              getAttachmentDetails(workOrderID, wfId, wostepitem.work_order_workflow_step_id),
              getStepInstructionAttachments(stepAttr?.workflow_step_id).catch(() => []),
              getWoStepContacts(wostepitem?.contact_id),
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
              step_instruction_list: instructionDetails,
              notes: notesDetails,
              content_note: wostepitem.content_note,
              choice_result: choiceResdata?.choice_result,
              automation_work_flow_ids: choiceResdata?.work_order_workflow_ids || [],
              automation_workflows_name: choiceResdata?.workflows_name,
              wostepsids: choiceResdata?.wostepsids || [],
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
              master_form: stepAttr?.master_form,
              multi_workflow: stepAttr?.multi_workflow,
              associated_workflow: stepAttr?.associated_workflow,
              warranty: stepAttr?.warranty,
              contact_id: wostepitem?.contact_id ?? null,
              contacts: stepContacts
            };

            stepsById[stepId] = step;
            stepsByWorkflowId[wfId].push(stepId);
          })
        );


        const processedInWf = new Set();
        let wfWorklist = [...stepsByWorkflowId[wfId]];


        while (wfWorklist.length > 0) {
          const nextWfWorklist = [];
          for (const stepId of wfWorklist) {
            if (processedInWf.has(String(stepId))) continue;
            processedInWf.add(String(stepId));
            const step = stepsById[stepId];
            if (!step) continue;
            const stepWfId = step.work_order_workflow_id ?? wfId;
            for (const nestedId of (step.wostepsids || [])) {
              const nestedStep = await getSpecificWfStepByStepId(workOrderID, stepWfId, nestedId);
              if (!nestedStep) continue;

              const nKey = nestedStep.workorder_step_id;
              if (nestedStep.type === "Create Series") {
                nestedStep.isParentStep = true;
              } else {
                nestedStep.isParentStep = false;
                nestedStep.parent_work_order_workflow_id = wfId;
              }

              stepsById[nKey] = nestedStep;
              nextWfWorklist.push(String(nKey));
            }
          }
          wfWorklist = nextWfWorklist;
        }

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
          workflow_required: workflow_parse?.workflow_required === true,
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
          is_started_workflow: isStartedWorkflow || false,
        });
      })
    );

    // Render-only hints for "view remaining" — snapshotted once here, at fetch
    // time, so checking a step off afterward doesn't live-prune it out of the
    // list you're actively working through. Real wostepsids/childrenIds untouched.
    for (const sid of Object.keys(stepsById)) {
      const s = stepsById[sid];
      if (!s) continue;
      if (Array.isArray(s.wostepsids) && s.wostepsids.length > 0) {
        s.visibleWostepsids = s.wostepsids.filter(wid => {
          const child = stepsById[wid] ?? stepsById[Number(wid)];
          return !child || child.step_complete !== 1;
        });
      }
      if (Array.isArray(s.childrenIds) && s.childrenIds.length > 0) {
        s.visibleChildrenIds = s.childrenIds.filter(cid => {
          const child = stepsById[cid] ?? stepsById[Number(cid)];
          return !child || child.step_complete !== 1;
        });
      }
    }

    return { workflows, stepsById, stepsByWorkflowId };
  } catch (error) {
    console.error("fetchIncompleteNormalizedWorkflows error:", error);
    return { workflows: [], stepsById: {}, stepsByWorkflowId: {} };
  }
};




export const fetchNonCompletedNormalizedWorkflows = async (
  sono,
  stepCompleted = false,
  stepRequired = false,
  assignmentId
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

        const stepsRaw = await getwoworkflowstepNon(workOrderID, wfId, stepCompleted);

        if (!stepsRaw?.length) return;

        const workflowMeta = safeParse(wfItem.attribute, [{}])[0] || {};

        const [equipment, tagDetails, recentViewFlag, isStartedWorkflow] = await Promise.all([
          fetchWOEquipmentDetails(wfId),
          gettagDetails(wfId),
          findByRecordeRcentViewExists(
            10,
            wfId,
            workflowReferenceTypes().workflow,
            workOrderID
          ),
          assignmentId
            ? getIsStartedWfByWoWfId(workOrderID, wfId, assignmentId)
            : Promise.resolve(false),
        ]);

        stepsByWorkflowId[wfId] = [];

        // BUILD STEPS (aligned with fetchNormalizedWorkflows)
        await Promise.all(
          stepsRaw.map(async (item) => {
            const stepAttr = safeParse(item.attribute, [{}])[0] || {};
            const choiceList = safeParse(item.choice_attribute, []);
            const choiceResult = safeParse(item.choice_result, {});

            const [notes, attachments, instructionDetails, stepContacts] = await Promise.all([
              getnotesDetails(workOrderID, wfId, item.work_order_workflow_step_id),
              getAttachmentDetails(workOrderID, wfId, item.work_order_workflow_step_id),
              getStepInstructionAttachments(stepAttr?.workflow_step_id).catch(() => []),
              getWoStepContacts(item?.contact_id),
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
              step_instruction_list: instructionDetails,
              content_note: item.content_note,

              choice_result: choiceResult?.choice_result,
              automation_work_flow_ids: choiceResult?.work_order_workflow_ids || [],
              automation_workflows_name: choiceResult?.workflows_name || [],
              wostepsids: choiceResult?.wostepsids || [],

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
              master_form: stepAttr?.master_form,
              multi_workflow: stepAttr?.multi_workflow,
              associated_workflow: stepAttr?.associated_workflow,
              warranty: stepAttr?.warranty,
              contact_id: item?.contact_id ?? null,
              contacts: stepContacts
            };

            stepsById[stepId] = step;
            stepsByWorkflowId[wfId].push(stepId);
          })
        );

        // When in required mode, discard steps that aren't marked required.
        // step_required comes from the attribute JSON (stored as boolean true/false),
        // so a truthy check is the same signal the UI uses everywhere.
        if (stepRequired) {
          stepsByWorkflowId[wfId] = stepsByWorkflowId[wfId].filter(id => {
            const s = stepsById[id];
            return s && !!s.step_required;
          });
          if (!stepsByWorkflowId[wfId].length) { return; }
        }

        // WOSTEPSIDS — fetch nested steps from Yes/No choices and register them
        // (same worklist pattern as fetchNormalizedWorkflows / fetchIncompleteNormalizedWorkflows)
        const processedInWf = new Set();
        const nestedChildStepIds = new Set();
        let wfWorklist = [...stepsByWorkflowId[wfId]];

        while (wfWorklist.length > 0) {
          const nextWfWorklist = [];
          for (const stepId of wfWorklist) {
            if (processedInWf.has(String(stepId))) continue;
            processedInWf.add(String(stepId));
            const step = stepsById[stepId];
            if (!step) continue;
            const stepWfId = step.work_order_workflow_id ?? wfId;
            for (const nestedId of (step.wostepsids || [])) {
              const nestedStep = await getSpecificWfStepByStepId(sono, stepWfId, nestedId);
              if (!nestedStep) continue;

              const nKey = nestedStep.workorder_step_id;

              nestedStep.isParentStep = nestedStep.type === "Create Series";
              if (!nestedStep.isParentStep) {
                nestedStep.parent_work_order_workflow_id = wfId;
              }
              nestedChildStepIds.add(String(nKey));

              stepsById[nKey] = nestedStep;
              nextWfWorklist.push(String(nKey));
            }
          }
          wfWorklist = nextWfWorklist;
        }

        const seriesParentIndexNonCompleted = Object.create(null);
        for (const stepId of Object.keys(stepsById)) {
          const s = stepsById[stepId];
          if (!s) continue;
          if (s.type === "Create Series" && s.series_number != null) {
            if (!(s.series_number in seriesParentIndexNonCompleted)) {
              seriesParentIndexNonCompleted[s.series_number] = stepId;
            }
          }
        }

        for (const stepId of Object.keys(stepsById)) {
          const s = stepsById[stepId];
          if (!s || !Array.isArray(s.wostepsids) || s.wostepsids.length === 0) continue;

          const wostepsidsSet = new Set(s.wostepsids.map(String));
          const filteredWostepsids = s.wostepsids.filter(wid => {
            const childStep = stepsById[wid] ?? stepsById[Number(wid)];
            if (!childStep || childStep.series_number == null || childStep.type === "Create Series") {
              return true;
            }
            const parentId = seriesParentIndexNonCompleted[childStep.series_number];
            return !(parentId != null && wostepsidsSet.has(String(parentId)));
          });
          if (filteredWostepsids.length !== s.wostepsids.length) {
            s.wostepsids = filteredWostepsids;
          }
        }

        // HIERARCHY (100% identical to fetchNormalizedWorkflows)
        const allIds = stepsByWorkflowId[wfId];
        const allStepIdsForHierarchy = Object.keys(stepsById);
        allStepIdsForHierarchy.forEach((id) => {
          const s = stepsById[id];
          if (s.series_number != null) {
            const parentId = allStepIdsForHierarchy.find(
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
          !nestedChildStepIds.has(String(id)) &&
          (stepsById[id].series_number == null || stepsById[id].type === "Create Series")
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

        const [notesDetails, attachmentDetails, instructionDetails, stepContacts] = await Promise.all([
          getnotesDetails(sono, workflowId, stepId),
          getAttachmentDetails(sono, workflowId, stepId),
          getStepInstructionAttachments(attr?.workflow_step_id).catch(() => []),
          getWoStepContacts(step?.contact_id),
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
          step_instruction_list: instructionDetails,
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
          master_form: attr?.master_form,
          multi_workflow: attr?.multi_workflow,
          associated_workflow: attr?.associated_workflow,
          warranty: attr?.warranty,
          contact_id: step?.contact_id ?? null,
          contacts: stepContacts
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




export const buildWOStepObject = async (
  sono,
  wostepitem
) => {
  const attributeParse = safeParse(wostepitem?.attribute, []);
  const workflowstepsres = attributeParse || [];
  const choiceRes = safeParse(wostepitem?.choice_attribute, []);
  const choiceResdata = safeParse(wostepitem?.choice_result, {});

  const [notesDetails, attachmentDetails, instructionDetails, stepContacts] = await Promise.all([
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
    getStepInstructionAttachments(workflowstepsres[0]?.workflow_step_id).catch(() => []),
    getWoStepContacts(wostepitem?.contact_id),
  ]);

  const step_choice = (Array.isArray(choiceRes) ? choiceRes : []).map((choice) => ({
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

  const stepId = MathTruncHandler(wostepitem.work_order_workflow_step_id);

  return {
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
    step_instruction_list: instructionDetails,
    notes: notesDetails,
    content_note: wostepitem.content_note,
    choice_result: choiceResdata?.choice_result,
    automation_work_flow_ids: choiceResdata?.work_order_workflow_ids || [],
    automation_workflows_name: choiceResdata?.workflows_name,
    wostepsids: choiceResdata?.wostepsids || [],
    step_required: workflowstepsres[0]?.step_required,
    resallowNote: notesDetails?.workorder_workflow_step_notes?.length > 0,
    resallowAttachment: Array.isArray(attachmentDetails) && attachmentDetails.length > 0,
    resallowCustomerView: workflowstepsres[0]?.share_customer,
    step_complete: wostepitem?.step_complete || 0,
    series_number: workflowstepsres[0]?.series_number,
    line_number: workflowstepsres[0]?.line_number ?? wostepitem?.line_number,
    isWfStepsRemaining: false,
    signature_attribute: workflowstepsres[0]?.signature_attributes || {},
    childrenIds: [],
    master_form: workflowstepsres[0]?.master_form,
    multi_workflow: workflowstepsres[0]?.multi_workflow,
    associated_workflow: workflowstepsres[0]?.associated_workflow,
    warranty: workflowstepsres[0]?.warranty,
    contact_id: wostepitem?.contact_id ?? null,
    contacts: stepContacts,
  };
};
