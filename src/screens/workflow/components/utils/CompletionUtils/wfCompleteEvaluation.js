import { EventRegister } from "react-native-event-listeners";
import useIsConnected from "../../../../../components/atoms/useIsConnected";
import { MathTruncStringHandler } from "../../../../../components/MathTruncHandler";
import { generateUuiduuidv4 } from "../../../../../services/Uuid";
import { workflowCompelteUpdate } from "../../../../../services/WorkFlowService";
import { getWoFlowStepAndType } from "../../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes";
import { excludeViewOnlyWorkflows } from "../../../../../sqlDatabase/LocalDbComponents/DbWorkFlows";
import { updateStepComplete, workflowCmpltStatus } from "../../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository";
import { getFeatureFlags } from "../../../../login/pinStore";
import { checkStepRules } from "../../../CheckStepRules";
import useWorkflowDataStore from "../../../WorkflowStore/stores/WorkflowDataStore";
import { handleTimerClickEvent } from "../../../WorkFlowUtils/WorkFlowTimerUtils/WfTimerUtils";
import { areAllStepsCompleted } from "../workflowStepUtils";
import { getIsManualWorkflow } from "../../../../../utils/rolePermissions";

const updateWorkflow = useWorkflowDataStore.getState().updateWorkflow;
const updateStep = useWorkflowDataStore.getState().updateStep;

// ─── Shared helpers ────────────────────────────────────────────────────────
const isComplete = (v) => v === 1 || v === '1' || v === true;
const isIncomplete = (v) => !isComplete(v);


const sameId = (a, b) => a != null && b != null && String(a) === String(b);

// Scan stepsById for the step that owns stepId in its wostepsids
const isValidWorkflowId = id =>
  id !== null && id !== undefined && String(id).trim() !== '' && String(id) !== '0';

const findParentStepOf = (stepId, stepsById) => {
  return Object.values(stepsById).find(s =>
    (s.wostepsids || []).some(id => sameId(id, stepId))
  );
};

// Scan stepsById for the step that owns wfId in its automation_work_flow_ids
const findParentStepOfWorkflow = (wfId, stepsById) => {
  return Object.values(stepsById).find(s =>
    (s.automation_work_flow_ids || []).some(id => sameId(id, wfId))
  );
};

// Fallback when a Create Series step is itself wostepsids-nested — DB-sourced
// WFStepData excludes those rows, so look it up in stepsById instead.
const findSeriesParentInStore = (seriesNumber, workflowId) => {
  const { stepsById } = useWorkflowDataStore.getState();
  const parent = Object.values(stepsById).find(s =>
    sameId(s.series_number, seriesNumber) &&
    (s.type || '').trim() === 'Create Series' &&
    sameId(s.work_order_workflow_id, workflowId)
  );
  if (!parent) { return null; }

  return {
    workorder_step_id: parent.workorder_step_id,
    step_complete: parent.step_complete,
    children: (parent.childrenIds || []).map(cid => ({
      step_complete: (stepsById[cid] ?? stepsById[MathTruncStringHandler(cid)])?.step_complete ?? 0,
    })),
  };
};


export const getAutoStepOutstandingItems = (stepItem) => {
  const { stepsById, workflowsById } = useWorkflowDataStore.getState();
  const items = [];

  for (const stepId of (stepItem.wostepsids || [])) {
    const s = stepsById[MathTruncStringHandler(stepId)];
    if (!s) { continue; }
    items.push({
      id: stepId,
      kind: 'step',
      name: s.name || '',
      type: s.type || 'Step',
      required: !!s.step_required,
      complete: isComplete(s.step_complete),
    });
  }

  for (const wfId of (stepItem.automation_work_flow_ids || [])) {
    const wf = workflowsById[MathTruncStringHandler(wfId)];
    if (!wf) { continue; }
    items.push({
      id: wfId,
      kind: 'workflow',
      name: wf.workflow_name || '',
      type: 'Workflow',
      required: !!wf.workflow_required,
      complete: isComplete(wf.workflow_complete),
    });
  }

  return {
    requiredIncomplete: items.filter(i => i.required && !i.complete),
    nonRequiredIncomplete: items.filter(i => !i.required && !i.complete),
  };
};

export const gateStepAction = async ({
  specificStep,
  sono,
  assignmentId,
  onProceed, // Callback to execute if action can proceed
  workflowId, // Optional: pass workflow ID directly to avoid deriving from step
}) => {
  const canProceed = await checkWorkflowStatusBeforeStepAction({
    specificStep,
    sono,
    assignmentId,
    onConfirmProceed: onProceed,
    workflowId, 
  });

  if (canProceed) {
    await onProceed();
  }

  return canProceed;
};


export const checkWorkflowStatusBeforeStepAction = async ({
  specificStep,
  sono,
  assignmentId,
  onConfirmProceed,
  workflowId: providedWorkflowId, // Optional: workflow ID can be passed directly
}) => {
  const subscribedPackage = await getFeatureFlags();

  // Use provided workflowId if available, otherwise derive from step
  let effectiveWorkflowId = providedWorkflowId
    ? MathTruncStringHandler(providedWorkflowId)
    : MathTruncStringHandler(specificStep.work_order_workflow_id);

  // If no workflowId provided and step's workflow_id is 0 (nested step), find parent
  if (!providedWorkflowId && String(effectiveWorkflowId) === '0') {
    const stepId = MathTruncStringHandler(specificStep.workorder_step_id);
    const currentStepsById = useWorkflowDataStore.getState().stepsById;
    const autoParentStep = findParentStepOf(stepId, currentStepsById);

    if (autoParentStep) {
      effectiveWorkflowId = MathTruncStringHandler(autoParentStep.work_order_workflow_id);
    }
  }

  if (effectiveWorkflowId && effectiveWorkflowId !== '0' && subscribedPackage?.hasVisualTechLabor) {
    const { workflowsById } = useWorkflowDataStore.getState();
    const parentWorkflow = workflowsById[effectiveWorkflowId];

    // If parent workflow is completed, block action and show modal
    if (parentWorkflow && isComplete(parentWorkflow.workflow_complete) && !parentWorkflow?.is_child_workflow) {
      EventRegister.emit('STEP_ACTION_IN_COMPLETED_WF', {
        workflow: parentWorkflow,
        sono,
        assignmentId,
        onConfirmProceed, // Pass callback to modal
      });
      return false;
    } else if (!parentWorkflow?.is_child_workflow) {
      handleTimerClickEvent({ workflowId: effectiveWorkflowId, sono, assignmentId });
    }
  }
  return true; // ALLOW: Action can proceed
};

// ─── Automation step completion evaluator ──────────────────────────────────
// Called when a nested step or child workflow changes — re-evaluates whether
// the parent Yes/No automation step can now be marked complete.
// Mirrors the pattern of processWorkflowCompletion but at the step level.

export const evaluateAutoStepCompletion = async (step, sono, assignmentId) => {
  const hasAutomation = step.wostepsids?.length > 0 || step.automation_work_flow_ids?.length > 0;
  if (!hasAutomation) return;

  // Always read fresh state so we see latest nested completions
  const { stepsById, workflowsById } = useWorkflowDataStore.getState();
  const freshStep = stepsById[MathTruncStringHandler(step.workorder_step_id)] || step;

  // Must have a choice selected
  if (!freshStep.choice_result) { return; }

  // All nested wostepsids steps must be complete
  const allNestedDone = (freshStep.wostepsids || []).every(id =>
    isComplete(stepsById[MathTruncStringHandler(id)]?.step_complete)
  );
  if (!allNestedDone) { return; }

  // All child automation workflows must be complete
  const allWfsDone = (freshStep.automation_work_flow_ids || []).every(id =>
    isComplete(workflowsById[MathTruncStringHandler(id)]?.workflow_complete)
  );
  if (!allWfsDone) { return; }

  // Validate step rules (notes, attachments, etc.)
  const stepValid = await checkStepRules({ item: freshStep, autoCheck: true });
  if (!stepValid) { return; }

  // All conditions met — mark this automation step complete
  if (!isComplete(freshStep.step_complete)) {
    const completedStep = { ...freshStep, step_complete: 1 };
    updateStep(freshStep.workorder_step_id, { step_complete: 1 });
    await updateStepComplete(freshStep.workorder_step_id, false);
    await processWorkflowCompletion({ specificStep: completedStep, sono, assignmentId });
  }
};

export const processWorkflowCompletion = async ({
  specificStep,
  sono,
  assignmentId,
}) => {
  const workflowId = MathTruncStringHandler(
    String(specificStep.work_order_workflow_id) === '0'
      ? specificStep.parent_work_order_workflow_id
      : specificStep.work_order_workflow_id,
  );
  const stepId = MathTruncStringHandler(specificStep.workorder_step_id);


  // ── Automation nested-step propagation ─────────────────────────────────
  // If this step lives inside a parent Yes/No automation step (its ID is in
  // some parent's wostepsids), propagate instead of doing workflow completion.
  const currentStepsById = useWorkflowDataStore.getState().stepsById;
  const autoParentStep = findParentStepOf(stepId, currentStepsById);

  // Wostepsid child steps have work_order_workflow_id = 0. Use the parent
  // step's workflow ID for the timer so it doesn't reset all timers to paused.



  if (autoParentStep) {
    if (isIncomplete(specificStep.step_complete)) {
      // Cascade: parent step can no longer be complete
      if (isComplete(autoParentStep.step_complete)) {
        updateStep(autoParentStep.workorder_step_id, { step_complete: 0 });
        await updateStepComplete(autoParentStep.workorder_step_id, true);
        // Recurse on the parent step itself — it may sit inside its own series
        // parent, a further wostepsids nesting, or an automation child workflow.
        // Only the recursive call keeps unchecking the whole way up the chain.
        await processWorkflowCompletion({
          specificStep: { ...autoParentStep, step_complete: 0 },
          sono,
          assignmentId,
        });
      }
    } else {
      // Nested step completed — re-evaluate parent automation step
      await evaluateAutoStepCompletion(autoParentStep, sono, assignmentId);
    }
    return;
  }
  // ───────────────────────────────────────────────────────────────────────

  if (!isValidWorkflowId(workflowId)) {
    return;
  }

  // Load full workflow steps (parents + children attached under each parent)
  let WFStepData = await getWoFlowStepAndType(sono, workflowId);
  let parentChanged = false;

  // Current workflow completion from store
  const existingWfComplete =
    useWorkflowDataStore.getState().workflowsById[workflowId]?.workflow_complete ?? 0;

  // ----------------------------
  // DETECT DIRECT PARENT
  // ----------------------------
  const isDirectParent = (specificStep.step_type || specificStep.type) === "Create Series";
  const clickedSeries = specificStep.series_number;

  // ----------------------------
  // 0. HARD RULES:
  //    If ANY step becomes incomplete (0) → workflow=0 immediately.
  //    If it's a CHILD in a series → mark its parent series step incomplete too.
  // ----------------------------
if (isIncomplete(specificStep.step_complete)) {
  // For a child step in a series, mark parent series step incomplete.
  if (!isDirectParent && clickedSeries && String(clickedSeries) !== '0') {
    const parentSeries = WFStepData.find(
      step =>
        sameId(step.series_number, clickedSeries) &&
        (step.step_type || '').trim() === 'Create Series'
    ) || findSeriesParentInStore(clickedSeries, workflowId);

    if (parentSeries && parentSeries.step_complete !== 0) {
      parentSeries.step_complete = 0;
      await updateStep(parentSeries.workorder_step_id, { step_complete: 0 });
      // Preserving your existing convention: when incomplete, pass 1
      await updateStepComplete(parentSeries.workorder_step_id, 1);

      // The series parent itself may be wostepsids-nested (e.g. an
      // automation-embedded series) — cascade the incomplete up to its own
      // parent too, same as the specificStep cascade below.
      const wostepsParent = findParentStepOf(parentSeries.workorder_step_id, useWorkflowDataStore.getState().stepsById);
      if (wostepsParent && isComplete(wostepsParent.step_complete)) {
        updateStep(wostepsParent.workorder_step_id, { step_complete: 0 });
        await updateStepComplete(wostepsParent.workorder_step_id, true);
        await processWorkflowCompletion({
          specificStep: { ...wostepsParent, step_complete: 0 },
          sono,
          assignmentId,
        });
      }
    }
    }

    // If workflow was marked complete (1), flip it to 0 immediately.
    if (existingWfComplete === 1) {
      await updateWorkflow(workflowId, { workflow_complete: 0 });
      const uuidNo = await generateUuiduuidv4();
      workflowCompelteUpdate(workflowId, 0, uuidNo);
      await workflowCmpltStatus(workflowId, 0);
    }

    // If this workflow is a child automation (e.g. "Time Workflow" inside "3rd step"),
    // cascade the incomplete up to the parent automation step. Recurse instead of
    // stopping at one level so any further nesting (series/wostepsids/automation
    // chains above that step) keeps unchecking all the way up.
    const { stepsById: cascadeStepsById } = useWorkflowDataStore.getState();
    const autoParentForWf = findParentStepOfWorkflow(workflowId, cascadeStepsById);
    if (autoParentForWf && isComplete(autoParentForWf.step_complete)) {
      updateStep(autoParentForWf.workorder_step_id, { step_complete: 0 });
      await updateStepComplete(autoParentForWf.workorder_step_id, true);
      await processWorkflowCompletion({
        specificStep: { ...autoParentForWf, step_complete: 0 },
        sono,
        assignmentId,
      });
    }

    // Since we forced the incomplete cascade, return early.
    return;
  }

  // ----------------------------
  // 1. HANDLE PARENT SERIES (strict upgrade: set to 1 ONLY if all children are complete)
  // ----------------------------
  const tryUpgradeParentSeries = async (parentSeries) => {
    if (!parentSeries) return;

    const seriesItem = useWorkflowDataStore.getState().stepsById[parentSeries.workorder_step_id];
    const seriesValid = await checkStepRules({ item: seriesItem, autoCheck: true });
    if (!seriesValid) return;

    const allChildrenComplete = parentSeries.children?.length > 0 && areAllStepsCompleted(parentSeries.children);

    // Upgrade parent to 1 only if currently 0 and ALL children complete.
    if (allChildrenComplete && parentSeries.step_complete !== 1) {
      parentChanged = true;

      parentSeries.step_complete = 1;
      await updateStep(parentSeries.workorder_step_id, { step_complete: 1 });
      // When complete, pass 0 per your convention
      await updateStepComplete(parentSeries.workorder_step_id, 0);

      // Mirrors the downgrade cascade above: the series parent may itself be
      // wostepsids-nested, so re-check whether its own parent can now complete.
      const wostepsParent = findParentStepOf(parentSeries.workorder_step_id, useWorkflowDataStore.getState().stepsById);
      if (wostepsParent) {
        await evaluateAutoStepCompletion(wostepsParent, sono, assignmentId);
      }
    }
    // IMPORTANT: Do NOT downgrade parent here; downgrades happen in the early block when a child becomes 0.
  };

  if (!isDirectParent && clickedSeries && String(clickedSeries) !== '0') {
    const parentSeries = WFStepData.find(
      step =>
        sameId(step.series_number, clickedSeries) &&
        (step.step_type || '').trim() === 'Create Series'
    ) || findSeriesParentInStore(clickedSeries, workflowId);
    await tryUpgradeParentSeries(parentSeries);
  } else if (isDirectParent) {
    // specificStep itself is the parent; find it in WFStepData to access up-to-date children structure
    const parentSeries = WFStepData.find(
      step => sameId(step.workorder_step_id, stepId) && (step.step_type || '').trim() === 'Create Series'
    ) || specificStep; // fallback to specificStep if not found
    await tryUpgradeParentSeries(parentSeries);
    parentChanged = true;
  } else {
    // Regular top-level step (Yes/No, automation, form, etc.) — always recompute workflow completion.
    parentChanged = true;
  }

  // ---------------------------------
  // 2. SMART WORKFLOW COMPLETION (strict upgrade: set to 1 ONLY if ALL steps are complete)
  // ---------------------------------
  if (!parentChanged) {
    // no changes detected -> skip recompute
    return;
  }

  // Use store's stepsByWorkflowId tree — it only contains currently visible
  // steps (filtered by choice selection). getWoFlowStepAndType returns ALL DB
  // rows including hidden automation-nested steps, which would falsely block
  // completion even when the user's visible 2/2 are done.
  const { stepsByWorkflowId: wfTree, stepsById: storeStepsById } = useWorkflowDataStore.getState();
  const visibleSteps = [];
  const collectVisible = (nodes) => {
    for (const node of (nodes || [])) {
      const s = storeStepsById[node.id];
      if (s) { visibleSteps.push(s); }
      collectVisible(node.children);
    }
  };
  collectVisible(wfTree[workflowId]);
  const allStepsComplete = visibleSteps.length > 0
    ? visibleSteps.every(s => isComplete(s.step_complete))
    : false;

  // If all steps are complete and workflow is currently 0, upgrade to 1.
  if (allStepsComplete && existingWfComplete === 0) {
    await updateWorkflow(workflowId, { workflow_complete: 1 });
    const uuidNo = await generateUuiduuidv4();
    workflowCompelteUpdate(workflowId, 1, uuidNo);
    await workflowCmpltStatus(workflowId, 1);

    await autoStartNextWorkflow(workflowId, sono, assignmentId);
  }
};


const autoStartNextWorkflow = async (workflowId, sono, assignmentId) => {
    const { stepsById: freshStepsById, workflowsById } = useWorkflowDataStore.getState();

    // A child workflow finishing only advances its parent automation step; the
    // top-level workflow is still the one in progress, so don't start another.
    if (workflowsById[workflowId]?.is_child_workflow) {
      return;
    }
    // const autoParentStepForWf = findParentStepOfWorkflow(workflowId, freshStepsById);

    // if (autoParentStepForWf) {
    //   await evaluateAutoStepCompletion(autoParentStepForWf, sono, assignmentId);

    //   // This is a nested workflow. Start the parent workflow to keep user in the same workflow context.
    //   const parentWorkflowId = MathTruncStringHandler(autoParentStepForWf.work_order_workflow_id);
    //   const parentWorkflow = workflowsById[parentWorkflowId];

    //   if (parentWorkflow && !isComplete(parentWorkflow.workflow_complete) && !parentWorkflow?.is_child_workflow) {
    //     console.log('parent callll');
    //     // Start the parent workflow so user stays in the same workflow
    //     await handleTimerClickEvent({
    //       workflowId: parentWorkflowId,
    //       sono,
    //       assignmentId,
    //     });
    //   }
    //   return;
    // }

    // If not a manual workflow and this is a top-level workflow, automatically start the first incomplete workflow
    const isManual = getIsManualWorkflow();
    if (isManual === false) {
      // View-only workflows (outside the user's teams) are never auto-started.
      const workflows = await excludeViewOnlyWorkflows(Object.values(workflowsById).filter(wf => !wf?.is_child_workflow));
      const sortedWorkflows = workflows.sort((a, b) => {
        const aLine = (a.line_number !== null && a.line_number !== undefined && a.line_number !== 0) ? Number(a.line_number) : Infinity;
        const bLine = (b.line_number !== null && b.line_number !== undefined && b.line_number !== 0) ? Number(b.line_number) : Infinity;
        return aLine - bLine;
      });

      // Find the first incomplete workflow
      const nextWorkflow = sortedWorkflows.find(wf => !isComplete(wf.workflow_complete));

      if (nextWorkflow) {
        // Start the first incomplete workflow
        await handleTimerClickEvent({
          workflowId: nextWorkflow.work_order_workflow_id,
          sono,
          assignmentId,
        });
    }
  }
};

export const completeworkflowLevel = async (WoWfId, type, sono = null, assignmentId = null) => {

  const updateData = { workflow_complete: type };

  // Nested/automation child workflows never own a timer: their work is labour on
  // the top-level workflow that contains them. Completing one must not clear the
  // parent's started flag, or the next step action on the parent re-fires the
  // 'link' Addlabourlines call as if the parent were being started again.
  const isChildWorkflow = !!useWorkflowDataStore.getState().workflowsById[WoWfId]?.is_child_workflow;

  if (type === 1 && !isChildWorkflow) {
    updateData.is_started_workflow = 0;

    const { workflowsById, updateWorkflow: updateWf } = useWorkflowDataStore.getState();
    Object.keys(workflowsById).forEach(id => {
      if (String(id) !== String(WoWfId) && workflowsById[id]?.is_started_workflow == 1) {
        updateWf(id, { is_started_workflow: 0 });
      }
    });
  }

  updateWorkflow(WoWfId, updateData);
  const uuidNo = await generateUuiduuidv4();
  workflowCompelteUpdate(WoWfId, type, uuidNo);
  await workflowCmpltStatus(WoWfId, type);

  const { stepsById } = useWorkflowDataStore.getState();
  const autoParentStep = findParentStepOfWorkflow(String(WoWfId), stepsById);

  if ((type === 1 || type === '1') && sono !== null && autoParentStep) {
    // Workflow completed → re-evaluate parent automation step
    await evaluateAutoStepCompletion(autoParentStep, sono, assignmentId);
  } else if ((type === 0 || type === '0') && autoParentStep) {
    // Workflow unchecked → cascade incomplete up to parent automation step.
    // Recurse via processWorkflowCompletion so any further nesting above that
    // step (series parent, another wostepsids level, another automation
    // workflow) keeps unchecking all the way up instead of stopping here.
    if (isComplete(autoParentStep.step_complete)) {
      updateStep(autoParentStep.workorder_step_id, { step_complete: 0 });
      await updateStepComplete(autoParentStep.workorder_step_id, true);
      // await processWorkflowCompletion({
      //   specificStep: { ...autoParentStep, step_complete: 0 },
      //   sono,
      //   assignmentId,
      // });
      const parentWfId = MathTruncStringHandler(autoParentStep.work_order_workflow_id);
      const parentWfComplete = useWorkflowDataStore.getState().workflowsById[parentWfId]?.workflow_complete;
      if (isComplete(parentWfComplete)) {
        await updateWorkflow(parentWfId, { workflow_complete: 0, is_started_workflow: 0 });
        await workflowCmpltStatus(parentWfId, 0);
      }
    }
  }
};

export { autoStartNextWorkflow };