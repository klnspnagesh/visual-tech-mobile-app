import { View, Text, Pressable, Keyboard, StyleSheet, InteractionManager } from 'react-native'
import React, { useEffect, useState } from 'react'
import RadioForm, { RadioButton, RadioButtonInput, RadioButtonLabel } from 'react-native-simple-radio-button';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import Colors from '../../../../utils/Colors';
import { ContentTypes, notesTagsTypes, Varaitions } from '../../../../utils/constants';
import { generateUniqueUuid32, generateUuiduuidv4 } from '../../../../services/Uuid';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import { DeleteOfflineCreatedWorkflow, deleteWorkFlowAsync, DeleteTransactionforWorkFlowDeleteTag, insertWorkflowData, updateLocalDbWorkOrderStep, UpdateWorkorderstep } from '../../../../services/WorkFlowService';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { getWorkOrderAttachments } from '../../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { bulkUpdateUsers, clearWorkflowEquipmentId, deleteWorkorderWorkflowBasedOnId, deleteWorkorderWorkflowBasedOnIdTag, deleteRecentViewOnWorkorderWFById } from '../../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { addWorkflowSummaryFromUuid } from '../../../../services/WorkFlowServicesDemo';
import { getResponseWorkflow, getworkflows, insertNestedWOSteps, getSpecificWfStepByStepId, getReferencedTemplateStepIds, getWoInstanceStepIdsByTemplateIds, getSeriesCompletedstepsFormatted, buildOfflineWosteps } from '../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import { useFontSize } from '../../../../components/FontSizeContext';
import Strings from '../../../../utils/Strings';
import { gateStepAction } from '../utils/CompletionUtils/wfCompleteEvaluation';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import { NonRequiredStepRules } from '../../NonRequiredStepRules';
import { emailValidation, mobileNumberValidation } from '../../../../utils/MobileEmailValidations';
import { updateStepComplete, deleteWorkOrderStepsBasedOnWorkOrderWorkflowId, deleteAttachmentsBasedOnWorkOrderWorkflowId, deleteNotesBasedOnWorkOrderWorkflowId, updateWorkflowResponseId, deleteAttachmentsBasedOnStepIds, deleteNotesBasedOnStepIds, resetWorkOrderStepsByIds } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import useWorkflowAsyncStore from '../../WorkflowStore/stores/WorkflowAsyncStore';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import { fetchSingleNormalizedWorkflow } from '../../WorkflowStore/Services/workflowDbService';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import { deletePendingTransactionsForWorkflows, updateWorkOrderWorkflowNoteAndEquipTransactionIfDeleted } from '../../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import { workflowFeature, workflowReferenceTypes } from '../../WorkflowParent';

// A choice's response_workflow_id array can carry both "add nested wostep" (referencetype 51,
// reference_ids are template workflow_step_ids) and "add response workflow" (any other
// referencetype, reference_ids are workflow_ids) entries. Splitting by type instead of reading
// index [0] positionally avoids misreading one kind as the other.
const splitReferenceIds = (refArray) => {
  const nestedStepTemplateIds = [];
  const responseWorkflowTemplateIds = [];
  for (const ref of (refArray || [])) {
    if (!Array.isArray(ref?.reference_ids)) { continue; }
    if (ref.referencetype === 51) {
      nestedStepTemplateIds.push(...ref.reference_ids);
    } else {
      responseWorkflowTemplateIds.push(...ref.reference_ids);
    }
  }
  return { nestedStepTemplateIds, responseWorkflowTemplateIds };
};

const RadioFormComponent = ({ item, sono, completeStepLevel, assignmentId, isMultiForm }) => {
  const [selectedYesNoChoiceId, setSelectedYesNoChoiceId] = useState(null);
  const orientation = HandleModeChange();
  const { fontSize } = useFontSize();
  const isConnected = useIsConnected();
  const openRadioModalConfirm = useWorkflowUIStore(state => state.openRadioModalConfirm);
  const statusData = useLabourStore(state => state.statusData);
  const batchUpdateWorkflows = useWorkflowAsyncStore((state) => state.batchUpdateWorkflows);
  const { setWorkorderAttachments } = useTabData();

  useEffect(() => {
    if (item?.step_choice?.length > 0) {
      const result = item.step_choice.find((obj) => obj.choice_id === item?.choice_result);
      setSelectedYesNoChoiceId(result?.choice_id ?? null);
    }
  }, [item?.choice_result]);

  // ─── Helpers ────────────────────────────────────────────────────────────────

  const computeStepComplete = async (step) => {
    const { numeric_type, numeric_unit, content_note } = step;

    if (numeric_type === 'General Fields' && numeric_unit === 'Max/Min input') {
      const [a, b] = (content_note || '').split('-');
      return a?.trim() && b?.trim() ? (NonRequiredStepRules(step) ? 1 : 0) : 0;
    }

    if (numeric_unit === 'Phone number input' || numeric_unit === 'Email input') {
      const trimmed = content_note?.trim() || '';
      const isValid = numeric_unit === 'Phone number input'
        ? await mobileNumberValidation(content_note)
        : emailValidation(content_note);
      return trimmed && isValid ? (NonRequiredStepRules(step) ? 1 : 0) : 0;
    }

    if (
      numeric_unit === 'Date Range' ||
      (numeric_type === 'Date/Time' && numeric_unit === 'Time') ||
      numeric_unit === 'Timeframe'
    ) {
      const hasEmpty = (content_note || '').split(',').some(p => !p.trim());
      return hasEmpty ? 0 : (NonRequiredStepRules(step) ? 1 : 0);
    }

    return NonRequiredStepRules(step) ? 1 : 0;
  };

  const addinputFunction = async (inputitem, addInput, inputFrom, uuidNO, isSyncApi, skipStep = false) => {
    try {
      const isDropdown = inputFrom === 'dropdown';
      const contentNote = isDropdown ? '' : addInput;
      const choiceResult = isDropdown ? addInput : null;

      let stepUpdate = {
        ...inputitem,
        ...(isDropdown && { choice_result: addInput }),
        content_note: contentNote,
      };

      const stepComplete = await computeStepComplete(stepUpdate);
      if (!skipStep) {
        await updateStepComplete(stepUpdate.workorder_step_id, !stepComplete);
      }

      if (isDropdown && !isSyncApi) {
        stepUpdate = { ...stepUpdate, step_complete: stepComplete };
      } else if (!skipStep && !stepUpdate.automation_work_flow_ids?.length) {
        await completeStepLevel({ ...stepUpdate, step_complete: stepComplete });
      }
      if (isSyncApi && !stepUpdate.automation_work_flow_ids?.length && !skipStep) {
        const stepWorkflowId = MathTruncStringHandler(stepUpdate.work_order_workflow_id);
        const resolvedStepWorkflowId = Number(stepWorkflowId) === 0
          ? MathTruncStringHandler(stepUpdate.parent_work_order_workflow_id)
          : stepWorkflowId;

        const choiceObj = await UpdateWorkorderstep({
          workorder_step_id: stepUpdate.workorder_step_id,
          workorder_id: sono,
          workorder_workflow_id: resolvedStepWorkflowId,
          content_note: contentNote,
          choice_result: choiceResult,
          uuid_id: uuidNO,
        });
        await updateLocalDbWorkOrderStep(
          stepUpdate.workorder_step_id,
          '',
          choiceObj?.data?.choice_result ?? choiceResult,
        );
      }

      return stepUpdate;
    } catch {}
  };

  const handleRadioYesNoButtonPress = (choiceId, uuidNo, isSyncApi, skipStep = false) => {
    const choiceValue = selectedYesNoChoiceId === choiceId ? '' : choiceId;
    return addinputFunction(item, choiceValue, 'dropdown', uuidNo, isSyncApi, skipStep);
  };


  const deleteOldWorkflows = async (directIds, uuidNo, wostepsIds = []) => {

    const allWostepsIds = new Set(wostepsIds.map(String));

    const safeToResetIds = new Set(wostepsIds.map(String));
    let wostepsQueue = [...wostepsIds.map(String)];
    while (wostepsQueue.length > 0) {
      const nextWostepsQueue = [];
      for (const stepId of wostepsQueue) {
        const step = await getSpecificWfStepByStepId(sono, 0, stepId);
        if (!step) { continue; }

        for (const nestedId of (step.wostepsids || [])) {
          const nestedStr = String(nestedId);
          if (!allWostepsIds.has(nestedStr)) {
            allWostepsIds.add(nestedStr);
            nextWostepsQueue.push(nestedStr);
          }
          safeToResetIds.add(nestedStr);
        }

        if (step.type === ContentTypes.CREATESERIES) {
          const { Workflows_steps } = await getSeriesCompletedstepsFormatted(step, sono);
          for (const child of (Workflows_steps || [])) {
            const childStr = String(child.workorder_step_id);
            if (!allWostepsIds.has(childStr)) {
              allWostepsIds.add(childStr);
              nextWostepsQueue.push(childStr);
            }
            safeToResetIds.add(childStr);
          }
        }

        if (step.workflow_step_id) {
          const templateNestedIds = await getReferencedTemplateStepIds(step.workflow_step_id);
          if (templateNestedIds.length > 0) {
            const instanceIds = await getWoInstanceStepIdsByTemplateIds(sono, templateNestedIds);
            for (const instId of instanceIds) {
              const instStr = String(instId);
              if (!allWostepsIds.has(instStr)) {
                allWostepsIds.add(instStr);
                nextWostepsQueue.push(instStr);
              }
              safeToResetIds.add(instStr);
            }
          }
        }
      }
      wostepsQueue = nextWostepsQueue;
    }
    const allWostepsIdsArr = [...allWostepsIds];
    const safeToResetIdsArr = [...safeToResetIds];

    await deletePendingTransactionsForWorkflows(directIds || [], allWostepsIdsArr);

    const wostepsPromise = allWostepsIdsArr.length > 0
      ? Promise.all([
          deleteAttachmentsBasedOnStepIds(allWostepsIdsArr, workflowReferenceTypes().step),
          deleteNotesBasedOnStepIds(allWostepsIdsArr, workflowReferenceTypes().step, sono),
          resetWorkOrderStepsByIds(safeToResetIdsArr),
        ]).catch(() => {})
      : Promise.resolve();

    if (allWostepsIdsArr.length > 0) {
      useWorkflowDataStore.getState().removeStepsByIds(allWostepsIdsArr);
    }

    const hasDirectIds = directIds && directIds.length > 0;
    if (!hasDirectIds) {
      await wostepsPromise;
      const attachmentsList = await getWorkOrderAttachments(sono);
      setWorkorderAttachments(attachmentsList);
      return [];
    }

    // BFS through stepsByWorkflowId / stepsById to find every nested automation WF
    const { stepsById, stepsByWorkflowId } = useWorkflowDataStore.getState();
    const allIds = new Set(directIds.map(String));
    const queue = [...directIds.map(String)];

    while (queue.length > 0) {
      const wfId = queue.shift();
      for (const stepId of (stepsByWorkflowId[wfId] || [])) {
        const step = stepsById[stepId];
        if (!step) continue;
        for (const childId of (step.automation_work_flow_ids || [])) {
          const childStr = String(childId);
          if (!allIds.has(childStr)) {
            allIds.add(childStr);
            queue.push(childStr);
          }
        }
      }
    }

    // Start fire-and-forget operations for all workflows immediately (don't await)
    for (const id of allIds) {
      deleteWorkFlowAsync(0, id, sono, uuidNo, isConnected);
      DeleteOfflineCreatedWorkflow(0, sono, id);
      DeleteTransactionforWorkFlowDeleteTag(id);
      updateWorkOrderWorkflowNoteAndEquipTransactionIfDeleted(id);
    }

    // Batch all database deletions: attachments/notes must complete before steps
    // Collect all deletion promises and execute them in the proper dependency order
    const attachmentPromises = Array.from(allIds).map(id =>
      deleteAttachmentsBasedOnWorkOrderWorkflowId(id, workflowReferenceTypes().step)
    );
    const notePromises = Array.from(allIds).map(id =>
      deleteNotesBasedOnWorkOrderWorkflowId(id, workflowReferenceTypes().step, sono)
    );

    await Promise.all([...attachmentPromises, ...notePromises]).catch(() => {});

    // Now delete steps and related records
    const stepPromises = Array.from(allIds).map(id =>
      Promise.all([
        deleteWorkOrderStepsBasedOnWorkOrderWorkflowId(id),
        deleteWorkorderWorkflowBasedOnId(id, 0, false, sono),
        deleteWorkorderWorkflowBasedOnIdTag(id),
        deleteRecentViewOnWorkorderWFById(id),
      ])
    );

    await Promise.all(stepPromises).catch(() => {});
    await wostepsPromise;

    const attachmentsList = await getWorkOrderAttachments(sono);
    setWorkorderAttachments(attachmentsList);
    return [...allIds];
  };

  const updateReqStatusForYesOrNo = async (stepItem) => {
    if (!isConnected) { return; }
  const uuidNo = await generateUuiduuidv4();

    const stepWorkflowId = MathTruncHandler(stepItem?.work_order_workflow_id);
    const resolvedStepWorkflowId = Number(stepWorkflowId) === 0
      ? MathTruncHandler(stepItem?.parent_work_order_workflow_id)
      : stepWorkflowId;
    return UpdateWorkorderstep({
      workorder_step_id: MathTruncHandler(stepItem?.workorder_step_id),
      workorder_id: MathTruncHandler(sono),
      workorder_workflow_id: resolvedStepWorkflowId,
      content_note: stepItem?.content_note || '',
      choice_result: stepItem?.choice_result || null,
      uuid_id: uuidNo,
    }, true);
  };

  const insertWorkFlowForYes = async (response, stepToUpdate) => {
    try {
      if (response?.success === true) {
        useWorkflowUIStore.getState().updateRadioModal({ isLoading: false });
        await updateLocalDbWorkOrderStep(stepToUpdate?.workorder_step_id, '', response?.data?.choice_result);
        await bulkUpdateUsers(response?.updated_workflows);
        const result = await insertWorkflowData(response?.workflow_response, response?.workflow_response[0]?.Steps);
        const nestedSteps = (response?.steps || [])
          .map(s => s?.steps_inserted?.[0])
          .filter(s => s?.work_order_workflow_step_id && s?.workflow_step_id);
        if (nestedSteps.length > 0) {
          await insertNestedWOSteps(nestedSteps);
        }

        return { updatedWorkflows: response?.updated_workflows, newWFData: result?.results };
      }
    } catch (err) {
      throw err;
    }
  };

  // ─── Online path (connected + automation or response workflows) ──────────────

  const handleOnlineConfirmation = async (obj, item, uuidNo) => {
    const choiceId = obj.choice_id;

    useWorkflowUIStore.getState().updateRadioModal({
      isOpen: true, isLoading: true, workFlowAdding: '',
      isAddOrRemoveText: item.automation_work_flow_ids?.length > 0,
    });

    try {
      const choiceStepItem = await handleRadioYesNoButtonPress(choiceId, uuidNo, false);
      const updateReqStatus = await updateReqStatusForYesOrNo(choiceStepItem);

      // Handle error response from API
      if (updateReqStatus?.success === false) {
        useWorkflowUIStore.getState().updateRadioModal({
          isOpen: false,
          isLoading: false
        });
        return;
      }

      if (updateReqStatus?.workflow_response?.length > 0) {
        useWorkflowUIStore.getState().updateRadioModal({ isOpen: true, isLoading: true, workFlowAdding: '', isAddOrRemoveText: false });
      }


    let matchedChoice = null;
    if (updateReqStatus?.success === true) {
      matchedChoice = (updateReqStatus?.data?.choice_attribute || []).find(c => c.workflow_step_choice_id === choiceId);
      const wfNames = updateReqStatus?.data?.choice_result?.workflows_name;
      useWorkflowUIStore.getState().updateRadioModal({
        workFlowAdding: Array.isArray(wfNames) ? wfNames.join(', ') : (wfNames || ''),
      });
    }

    const oldWostepsids = item.wostepsids || [];

    const { stepsById: preDeleteStepsById } = useWorkflowDataStore.getState();
    const equipWfIdsToClear = new Set();
    for (const stepId of oldWostepsids) {
      const step = preDeleteStepsById[stepId] || preDeleteStepsById[Number(stepId)];
      if (!step) { continue; }
      if (step.type === ContentTypes.CREATEEQUIPMENT || step.step_type === ContentTypes.CREATEEQUIPMENT) {
        const stepWfId = MathTruncStringHandler(step.work_order_workflow_id);
        const pWfId   = MathTruncStringHandler(step.parent_work_order_workflow_id);
        equipWfIdsToClear.add(String(step.work_order_workflow_id) === '0' ? pWfId : stepWfId);
      }
    }

    // deleteOldWorkflows returns every ID deleted (direct + recursive descendants)
    const removeIds = await deleteOldWorkflows(item.automation_work_flow_ids || [], uuidNo, item.wostepsids || []);

    const insertResult = await insertWorkFlowForYes(updateReqStatus, item);
    const newWorkflowIds = insertResult?.newWFData?.map(wf => wf.newWorkflowId) || [];

    const hadWostepsDeletions = oldWostepsids.length > 0;
    if (newWorkflowIds.length > 0 || removeIds.length > 0 || hadWostepsDeletions) {
      useWorkOrderListStore.getState().getWoStatsBasedOnId(MathTruncStringHandler(sono), {
        workflow: true,
        ...((removeIds.length > 0 || hadWostepsDeletions) && { attachment: true }),
      });
    }

    for (const wfId of equipWfIdsToClear) {
      useWorkflowDataStore.getState().updateWorkflowArray(wfId, 'Equipments', () => []); 
      await clearWorkflowEquipmentId(wfId);
    }

    // Normalise the id (iOS SQLite returns floats like "60813.0"); otherwise the
    // String() comparison against topLevelIds below misses and rootIsTopLevel is
    // wrongly false, mis-classifying the top-level WF as a child → duplicate steps.
    const rootWfId = MathTruncStringHandler(item.parent_work_order_workflow_id ?? item.work_order_workflow_id);

    // Stamp response_workflow_id on every newly-inserted automation child WF so that
    // AddWorkFlowPage's getRecursiveWorkflowsToDelete can locate them after re-login.
    if (newWorkflowIds.length > 0) {
      await Promise.all(
        newWorkflowIds
          .filter(Boolean)
          .map(childId => updateWorkflowResponseId(childId, rootWfId))
      );
    }

    // Determine whether rootWfId is a top-level WF or a child-only (automation) WF.
    // Automation WFs live only in workflowsById, NOT in workflows[]. If we put them
    // in newWorkflowIds, batchUpdateWorkflows would push them into draft.workflows[]
    // and they would appear as duplicate top-level sections.
    const topLevelIds = new Set(
      useWorkflowDataStore.getState().workflows.map(w => String(w.work_order_workflow_id))
    );
    const rootIsTopLevel = topLevelIds.has(String(rootWfId));

    await batchUpdateWorkflows({
      sono,
      newWorkflowIds: rootIsTopLevel ? [rootWfId] : [],
      childWorkflowIds: rootIsTopLevel ? newWorkflowIds : [rootWfId, ...newWorkflowIds],
      preNotesEdit: {},
      combinedLineData: [],
      removeIds,
      assignmentId,
    });

    // After the re-fetch has loaded the new wostepsids, remove only the step IDs that are
    // no longer referenced by the parent step — avoids a blank flash if we removed before re-fetch.
    const updatedParent = useWorkflowDataStore.getState().stepsById[item.workorder_step_id];
    const newWostepsids = new Set((updatedParent?.wostepsids || []).map(String));
    const staleIds = oldWostepsids.filter(id => !newWostepsids.has(String(id)));
    if (staleIds.length > 0) {
      useWorkflowDataStore.getState().removeStepsByIds(staleIds);
    }

    // Collect added step names for the done modal
    const { stepsById: freshStepsById } = useWorkflowDataStore.getState();
    const addedStepNames = [...newWostepsids]
      .map(id => {
        const s = freshStepsById[id] || freshStepsById[Number(id)];
        return s?.name || s?.step_name || null;
      })
      .filter(Boolean);
    if (addedStepNames.length > 0) {
      useWorkflowUIStore.getState().updateRadioModal({ addedSteps: addedStepNames });
    }

    if (updateReqStatus?.success === true) {
      const freshStep = useWorkflowDataStore.getState().stepsById[choiceStepItem.workorder_step_id];
      await completeStepLevel({
        ...(freshStep || choiceStepItem),
        // ...(matchedChoice && {
        //   image_required: item?.image_required || (matchedChoice.image_required ?? item?.image_required),
        //   note_required: item?.note_required || (matchedChoice.note_required ?? item?.note_required),
        // }),
      });
    }
    } catch (error) {
      console.error('❌ Error in handleOnlineConfirmation:', error);
      useWorkflowUIStore.getState().updateRadioModal({
        isOpen: false,
        isLoading: false
      });
    }
  };

  // ─── Offline path (or online with no automation) ─────────────────────────────

  const handleOfflineConfirmation = async (obj, item, getResponseWorkflowData, uuidNo) => {
    const { nestedStepTemplateIds, responseWorkflowTemplateIds } = splitReferenceIds(
      getResponseWorkflowData?.[0]?.response_workflow_id
    );
    const hasAutomation = item.automation_work_flow_ids?.length > 0;
    const hasResponseWf = responseWorkflowTemplateIds.length > 0;
    const hasNestedSteps = nestedStepTemplateIds.length > 0;
    const hasWostepsids = item.wostepsids?.length > 0;

    const choiceStepItem = await handleRadioYesNoButtonPress(obj.choice_id, uuidNo, true, hasAutomation || hasResponseWf || hasNestedSteps || hasWostepsids);

    // No automation to process — addinputFunction already handled the step update
    if (!(hasAutomation || hasResponseWf || hasNestedSteps || hasWostepsids) || !choiceStepItem) { return; }

    // handleRadioYesNoButtonPress toggles: clicking the currently-selected choice again
    // resolves to an empty choice_result (deselect). hasNestedSteps/hasResponseWf only reflect
    // what the CLICKED choice's template would create if selected — on deselect we must only
    // remove the old automation/wostepsids below, never (re)create anything for it.
    const isChoiceSelected = !!choiceStepItem.choice_result;

    useWorkflowUIStore.getState().updateRadioModal({
      isOpen: true, isLoading: true, workFlowAdding: '',
      isAddOrRemoveText: hasAutomation,
    });

    const stepWorkflowId = MathTruncStringHandler(choiceStepItem.work_order_workflow_id);
    const resolvedStepWorkflowId = Number(stepWorkflowId) === 0
      ? MathTruncStringHandler(item.parent_work_order_workflow_id)
      : stepWorkflowId;

    await UpdateWorkorderstep({
      workorder_step_id: choiceStepItem.workorder_step_id,
      workorder_id: sono,
      workorder_workflow_id: resolvedStepWorkflowId,
      content_note: choiceStepItem.content_note || '',
      choice_result: choiceStepItem.choice_result || null,
      uuid_id: uuidNo,
    }, true);

    // Clear equipment tied to old wostepsids of type CREATEEQUIPMENT before they're deleted —
    // same as handleOnlineConfirmation.
    const oldWostepsids = item.wostepsids || [];
    const { stepsById: preDeleteStepsById } = useWorkflowDataStore.getState();
    const equipWfIdsToClear = new Set();
    for (const stepId of oldWostepsids) {
      const step = preDeleteStepsById[stepId] || preDeleteStepsById[Number(stepId)];
      if (!step) { continue; }
      if (step.type === ContentTypes.CREATEEQUIPMENT || step.step_type === ContentTypes.CREATEEQUIPMENT) {
        const stepWfId = MathTruncStringHandler(step.work_order_workflow_id);
        const pWfId   = MathTruncStringHandler(step.parent_work_order_workflow_id);
        equipWfIdsToClear.add(String(step.work_order_workflow_id) === '0' ? pWfId : stepWfId);
      }
    }

    // Instance ids of whatever automation/wostepsids the step already had BEFORE this change —
    // deleteOldWorkflows removes real, currently-existing rows, so it must operate on these
    // (item.automation_work_flow_ids/item.wostepsids), never on the CLICKED choice's template
    // ids (responseWorkflowTemplateIds/nestedStepTemplateIds are workflow_id/workflow_step_id
    // catalog ids used below to build NEW automation, not ids of rows that currently exist).
    const removeIds = item.automation_work_flow_ids || [];
    await deleteOldWorkflows(removeIds, uuidNo, item.wostepsids || []);

    for (const wfId of equipWfIdsToClear) {
      useWorkflowDataStore.getState().updateWorkflowArray(wfId, 'Equipments', () => []);
      await clearWorkflowEquipmentId(wfId);
    }

    // Build the new choice's nested wostep rows locally (offline equivalent of the server's
    // steps_inserted response). These get registered into the store further down by including
    // the parent workflow in the batchUpdateWorkflows refetch — the same mechanism the online
    // path relies on. A piecemeal per-step store write can't do this: updateStep no-ops when
    // the id doesn't already exist in stepsById, and a full refetch is also what correctly
    // re-derives wostepsids/expanded state for series or other edge cases.
    // Gated on isChoiceSelected — a deselect (toggling the same choice off) must only remove
    // the old ones above, never build a duplicate new set for the (now unselected) choice.
    let newWostepsids = [];
    if (hasNestedSteps && isChoiceSelected) {
      newWostepsids = await buildOfflineWosteps(sono, nestedStepTemplateIds);
    }

    const newWorkflowIds = [];
    let selOptions = [];

    if (hasResponseWf && isChoiceSelected) {
      selOptions = await Promise.all(
        responseWorkflowTemplateIds.map(async (wf_id) => {
          const wf = (await getworkflows(wf_id))?.[0];
          return {
            workflow_id: wf_id,
            sponsor_id: wf?.sponsor_id,
            workflow_name: wf?.name || wf?.workflow_name || '',
            note: wf?.note || '',
            // Not generateUuiduuidv4: these run concurrently and it repeats within a
            // millisecond, merging several added workflows under one id (steps shown twice).
            uuid_id: generateUniqueUuid32(),
            line_number: wf?.line_number || 0,
          };
        })
      );
      const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
      const techCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

      // Insert workflows into local DB first so fetchSingleNormalizedWorkflow has data to read
      await addWorkflowSummaryFromUuid(
        { uuid: uuidNo },
        { id: techCode, sponsor: loggedInSponsor },
        sono,
        selOptions,
      );

      for (const data of selOptions) {
        try {
          await fetchSingleNormalizedWorkflow(sono, data.uuid_id, assignmentId);
          newWorkflowIds.push(data.uuid_id);
        } catch {}
      }
    }

    const rootWfId = MathTruncStringHandler(item.parent_work_order_workflow_id ?? item.work_order_workflow_id);

    // Stamp response_workflow_id like handleOnlineConfirmation does. Without it getWoWorkFlow
    // treats these automation children as top-level, so the next full fetch shows them (and
    // their steps) a second time as separate workflow sections.
    if (newWorkflowIds.length > 0) {
      await Promise.all(newWorkflowIds.map(childId => updateWorkflowResponseId(childId, rootWfId)));
    }

    const workflowNames = selOptions.map(o => o.workflow_name);
    // Persist choice_result (incl. the new wostepsids) BEFORE the refetch below — the refetch
    // reads this straight back from SQLite, so it must land first or it'd refetch stale data.
    // Uses choiceStepItem.choice_result (not obj.choice_id) so a deselect correctly persists
    // as empty rather than re-recording the clicked choice as still selected.
    await updateLocalDbWorkOrderStep(choiceStepItem.workorder_step_id, '', {
      choice_result: choiceStepItem.choice_result || null,
      work_order_workflow_ids: newWorkflowIds,
      workflows_name: workflowNames,
      wostepsids: newWostepsids,
    });

    useWorkOrderListStore.getState().getWoStatsBasedOnId(MathTruncStringHandler(sono), { workflow: true, attachment: true });

    // newWorkflowIds are automation children, never top-level — route through childWorkflowIds
    // so batchUpdateWorkflows doesn't push them into the top-level workflows[] list (would
    // otherwise show up as duplicate top-level sections, same class of bug the online path
    // guards against with rootIsTopLevel).
    let refetchNewWorkflowIds = [];
    let refetchChildWorkflowIds = [...newWorkflowIds];
    if (hasNestedSteps && isChoiceSelected) {
      // Also refetch the current step's own workflow so the freshly-inserted nested step rows
      // land in stepsById and get expanded — mirrors handleOnlineConfirmation's rootWfId handling.
      const topLevelIds = new Set(
        useWorkflowDataStore.getState().workflows.map(w => String(w.work_order_workflow_id))
      );
      if (topLevelIds.has(String(rootWfId))) {
        refetchNewWorkflowIds = [rootWfId];
      } else {
        refetchChildWorkflowIds = [rootWfId, ...refetchChildWorkflowIds];
      }
    }
    await batchUpdateWorkflows({ sono, newWorkflowIds: refetchNewWorkflowIds, childWorkflowIds: refetchChildWorkflowIds, preNotesEdit: {}, combinedLineData: [], removeIds, assignmentId });

    // Remove stale wostepsids that belong to the old choice — already gone from SQLite via
    // deleteOldWorkflows above; this clears them from the in-memory store too, which matters
    // for the hasResponseWf-only path where no parent-workflow refetch runs above.
    if (hasWostepsids) {
      useWorkflowDataStore.getState().removeStepsByIds(item.wostepsids);
    }


    const refetchedWostepsids = hasNestedSteps && isChoiceSelected
      ? useWorkflowDataStore.getState().stepsById[choiceStepItem.workorder_step_id]?.wostepsids
      : undefined;
    await completeStepLevel({
      ...choiceStepItem,
      automation_work_flow_ids: newWorkflowIds,
      automation_workflows_name: workflowNames,
      wostepsids: refetchedWostepsids ?? newWostepsids,
    });
    useWorkflowUIStore.getState().closeRadioModal();
  };

  // ─── Entry point ─────────────────────────────────────────────────────────────

  const handleRadioEventsOnModalConfirmation = async (obj, item, getResponseWorkflowData) => {
    try {
      const uuidNo = await generateUuiduuidv4();
      // Estimates: the answer is saved, but no response / automation workflows or nested
      // steps are created from it (a work order feature, WorkflowParent features.automation)
      if (!workflowFeature('automation')) {
        await handleOfflineConfirmation(obj, item, [], uuidNo);
        return;
      }
      const hasAutomation = item.automation_work_flow_ids?.length > 0;
      const hasResponseWf = getResponseWorkflowData?.[0]?.response_workflow_id?.some(
        ref => ref?.reference_ids?.length > 0
      ) || false;
      const hasWostepsids = item.wostepsids?.length > 0;

      if (isConnected && (hasAutomation || hasResponseWf || hasWostepsids)) {
        await handleOnlineConfirmation(obj, item, uuidNo);
      } else {
        await handleOfflineConfirmation(obj, item, getResponseWorkflowData, uuidNo);
    }
    } catch {
      useWorkflowUIStore.getState().closeRadioModal();
    }
  };
  
  const handleRadioButtonPress = async (obj, item) => {
    await gateStepAction({
      specificStep: item,
      sono,
      assignmentId,
      onProceed: () => handleChangeRadioEventsInAutomation(obj, item),
    });
  };

  const handleChangeRadioEventsInAutomation = async (obj, item) => {
    Keyboard.dismiss();
    const currentChoiceId = obj.choice_id;
    const previousChoiceId = selectedYesNoChoiceId;
    const getResponseWorkflowData = await getResponseWorkflow(currentChoiceId);
    const hasAutomation = item.automation_work_flow_ids?.length > 0;
    const hasWostepsids = item.wostepsids?.length > 0;

    if (hasAutomation || hasWostepsids) {
      const { stepsById: currentStepsById } = useWorkflowDataStore.getState();
      const removedStepNames = (item.wostepsids || [])
        .map(id => {
          const s = currentStepsById[id] || currentStepsById[Number(id)];
          return s?.name || s?.step_name || null;
        })
        .filter(Boolean);

      openRadioModalConfirm({
        selectedResponse: item.step_choice.find(s => s.choice_id === currentChoiceId)?.response,
        removedWorkflows: hasAutomation ? item.automation_workflows_name.join(', ') : '',
        removedSteps: removedStepNames,
        onProceed: () => {
          setSelectedYesNoChoiceId(currentChoiceId);
          handleRadioEventsOnModalConfirmation(obj, item, getResponseWorkflowData);
        },
        onCancel: () => setSelectedYesNoChoiceId(previousChoiceId),
      });
    } else {
      setSelectedYesNoChoiceId(currentChoiceId);
      requestAnimationFrame(() => {
        InteractionManager.runAfterInteractions(() =>
          handleRadioEventsOnModalConfirmation(obj, item, getResponseWorkflowData)
        );
      });
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────────

  if (isMultiForm) {
    return (
    <RadioForm formHorizontal={false} animation={true} style={WorkFlowStyles.topview}>
      {item?.step_choice.map((obj, i) => (
        <Pressable
          key={obj.choice_id ? String(obj.choice_id) : `null-${i}`}
          disabled={statusData?.complete_status == 1}
          onPress={() => handleRadioButtonPress(obj, item)}
          testID={`dropdown_button_${String(obj.choice_id)}`}
          accessible={true}
          accessibilityLabel={`dropdown_button_${String(obj.choice_id)}`}
          >
          <View pointerEvents='none'>
            <RadioButton labelVertical={true}>
              <RadioButtonInput
                obj={obj}
                index={i}
                isSelected={obj.choice_id == selectedYesNoChoiceId}
                borderWidth={1}
                buttonInnerColor={Colors.black3}
                buttonOuterColor={Colors.black3}
                buttonSize={20}
                buttonOuterSize={25}
                buttonStyle={WorkFlowStyles.btnstyle2}
                buttonWrapStyle={WorkFlowStyles.btnWrap}
              />
              <RadioButtonLabel obj={obj} index={i} labelStyle={WorkFlowStyles.labelview} labelWrapStyle={{}} />
              <Text style={WorkFlowStyles.res(fontSize)}>{obj.response}</Text>
            </RadioButton>
          </View>
        </Pressable>
      ))}
    </RadioForm>
  );
}

  return (
    <RadioForm formHorizontal={true} animation={true} style={WorkFlowStyles.topradio}>
      {[...(item?.step_choice || [])]
        .sort((a, b) => {
          const order = { Yes: 1, No: 2, Other: 3 };
          return (order[a.response] || 99) - (order[b.response] || 99);
        })
        .map((obj, i) => (
          <Pressable
            key={obj.choice_id ? String(obj.choice_id) : `null-${i}`}
            onPress={() => handleRadioButtonPress(obj, item)}
            disabled={statusData?.complete_status == 1}
            testID={`yesorno_button_${String(obj.choice_id)}`}
            accessible={true}
            accessibilityLabel={`yesorno_button_${String(obj.choice_id)}`}
            >
            <View pointerEvents='none' style={WorkFlowStyles.yesRadiobtn(orientation)}>
              <RadioButton labelVertical={true}>
                <RadioButtonInput
                  obj={obj}
                  index={i}
                  isSelected={obj.choice_id == selectedYesNoChoiceId}
                  borderWidth={1}
                  buttonInnerColor={Colors.black3}
                  buttonOuterColor={Colors.black3}
                  buttonSize={20}
                  buttonOuterSize={23}
                  buttonStyle={WorkFlowStyles.btnstyle}
                  buttonWrapStyle={WorkFlowStyles.btnWrapStyle}
                />
                <RadioButtonLabel obj={obj} index={i} labelStyle={WorkFlowStyles.yesnobtn} labelWrapStyle={{}} label="testing" />
              </RadioButton>
              <View style={styles.ml5}>
                {orientation === Varaitions.LANDSCAPE ? (
                  <Text style={WorkFlowStyles.onelineText(fontSize)}>{obj.response}</Text>
                ) : (
                  <View style={WorkFlowStyles.selectedView}>
                    <Text style={WorkFlowStyles.yesSelected(fontSize)}>{obj.response}</Text>
                  </View>
                )}
              </View>
            </View>
          </Pressable>
        ))}
    </RadioForm>
  );
};

export default React.memo(RadioFormComponent);

const styles = StyleSheet.create({
  ml5: { marginLeft: 5 },
});
