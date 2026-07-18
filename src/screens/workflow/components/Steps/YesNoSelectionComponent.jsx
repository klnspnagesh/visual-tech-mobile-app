import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, Platform, StyleSheet } from 'react-native';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { ContentTypes, notesTagsTypes } from '../../../../utils/constants';
import YesNofill from '../../../../assets/Images/YesNofill';
import { useFontSize } from '../../../../components/FontSizeContext';
import StepInstruction from './StepInstruction';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import RadioFormComponent from './RadioFormComponent';
import RenderNoteComponent from './RenderNoteComponent';
import { itemValidation } from '../utils/workflowStepUtils';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import RequiredStepsExistModal from '../../WorkFlowModals/RequiredStepsExistModal';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion, evaluateAutoStepCompletion, getAutoStepOutstandingItems } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import useWorkflowAsyncStore from '../../WorkflowStore/stores/WorkflowAsyncStore';
import StepNameIconsHeader from './StepNameIconsHeader';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import NestedWorkflowSection from './NestedWorkflowSection';
import RecursiveStep from '../WorkFlowSection/SectionStepRenderItems';

const EMPTY_CHILDREN = Object.freeze([]);

const buildWostepNode = (stepId, stepsById, visited, filterComplete) => {
  const nextVisited = new Set(visited);
  nextVisited.add(String(stepId));

  const s = stepsById[stepId] ?? stepsById[Number(stepId)];
  let childrenIds = (s?.childrenIds?.length ? s.childrenIds : EMPTY_CHILDREN)
    .filter(cid => !visited.has(String(cid)));

  if (filterComplete) {
    childrenIds = childrenIds.filter(cid => {
      const c = stepsById[cid] ?? stepsById[Number(cid)];
      return !c || c.step_complete !== 1;
    });
  }

  return {
    id: stepId,
    children: childrenIds.map(cid => buildWostepNode(cid, stepsById, nextVisited, filterComplete)),
  };
};

const YesNoSelectionComponent = ({
  item,
  navigation,
  route,
  sono,
  assignmentId,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const { fontSize }              = useFontSize();
  const [errorModal, setErrorModal] = useState({ visible: false, message: [] });
  const [autoModal, setAutoModal]   = useState(false);
  const [autoTableData, setAutoTableData]       = useState([]);
  const [autoRequiredCount, setAutoRequiredCount] = useState(0);
  const [autoStepRef, setAutoStepRef]           = useState(null);

  const [visibleWostepIdsSnapshot, setVisibleWostepIdsSnapshot] = useState(null);
  const [visibleWfIdsSnapshot, setVisibleWfIdsSnapshot] = useState(null);

  const updateStep           = useWorkflowDataStore(state => state.updateStep);
  const loadIncompleteWorkflowSteps = useWorkflowAsyncStore(state => state.loadIncompleteWorkflowSteps);
  const expanded             = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);
  const toggleStep           = useWorkflowUIStore(state => state.toggleStep);
  const openAttachNoteModal  = useWorkflowUIStore(s => s.openAttachNoteModal);

  const onHeaderPress = () => toggleStep(item.workorder_step_id);

  const resetAutoModal = useCallback(() => {
    setAutoModal(false);
    setAutoStepRef(null);
    setAutoTableData([]);
    setAutoRequiredCount(0);
  }, []);

  const forciblyCompletes = useCallback(async (stepItem) => {
    if (!stepItem) return;
    try {
      updateStep(stepItem.workorder_step_id, { step_complete: 1 });
      await updateStepComplete(stepItem.workorder_step_id, false);
      const specificStep = { ...stepItem, step_complete: 1 };
      await processWorkflowCompletion({ specificStep, sono, assignmentId });
    } catch (e) {
      console.error('forciblyCompletes error', e);
    } finally {
      resetAutoModal();
    }
  }, [sono, assignmentId, updateStep, resetAutoModal]);

  const showAutoStepModal = useCallback(async (stepItem) => {
    const { requiredIncomplete, nonRequiredIncomplete } = getAutoStepOutstandingItems(stepItem);

    if (requiredIncomplete.length > 0) {
      setAutoTableData(requiredIncomplete.map(i => ({ step_name: i.name, step_type: i.type, line_number: 0 })));
      setAutoRequiredCount(requiredIncomplete.length);
      setAutoStepRef(stepItem);
      setAutoModal(true);
      return;
    }

    if (nonRequiredIncomplete.length === 0) {
      await forciblyCompletes(stepItem);
      return;
    }

    setAutoTableData(nonRequiredIncomplete.map(i => ({ step_name: i.name, step_type: i.type, line_number: 0 })));
    setAutoRequiredCount(0);
    setAutoStepRef(stepItem);
    setAutoModal(true);
  }, [forciblyCompletes]);


  const viewAutoRemainingSteps = useCallback(async (val, stepItem) => {
    if (!stepItem) return;
    const requiredOnly = !val;
    const { requiredIncomplete, nonRequiredIncomplete } = getAutoStepOutstandingItems(stepItem);
    const targetItems = requiredOnly ? requiredIncomplete : nonRequiredIncomplete;

    setVisibleWostepIdsSnapshot(targetItems.filter(i => i.kind === 'step').map(i => i.id));
    const wfIds = targetItems.filter(i => i.kind === 'workflow').map(i => i.id);
    setVisibleWfIdsSnapshot(wfIds);

    await Promise.all(
      wfIds.map(wfId => loadIncompleteWorkflowSteps(sono, wfId, false, requiredOnly, assignmentId))
    );
  }, [sono, assignmentId, loadIncompleteWorkflowSteps]);

  // Set only by "view remaining" fetches; absent on a normal load.
  const filterComplete = visibleWostepIdsSnapshot != null || item.visibleWostepsids != null;
  const visibleWostepIds = useMemo(
    () => visibleWostepIdsSnapshot ?? (item.visibleWostepsids ?? item.wostepsids ?? EMPTY_CHILDREN),
    [visibleWostepIdsSnapshot, item.visibleWostepsids, item.wostepsids]
  );
  const visibleAutomationWfIds = visibleWfIdsSnapshot ?? (item.visibleAutomationWorkFlowIds ?? item.automation_work_flow_ids ?? []);

  const stepsById = useWorkflowDataStore(state => state.stepsById);
  const wostepNodes = useMemo(
    () => visibleWostepIds.map(id => buildWostepNode(id, stepsById, new Set(), filterComplete)),
    [visibleWostepIds, stepsById, filterComplete]
  );

  const handleCheckbox = useCallback(async (item) => {
    const AttachContentRules = [];
    let valid_email       = true;
    let valid_phoneNumber = true;

    const validationErrors = itemValidation(item, valid_email, valid_phoneNumber);
    AttachContentRules.push(...validationErrors);

    if (validationErrors.length > 0) {
      setErrorModal({ visible: true, message: AttachContentRules });
      return;
    }

    const hasAutomation = item.wostepsids?.length > 0 || item.automation_work_flow_ids?.length > 0;

    if (hasAutomation) {
      if (item.step_complete === 1) {
        updateStep(item.workorder_step_id, { step_complete: 0 });
        await updateStepComplete(item.workorder_step_id, true);
        const specificStep = { ...item, step_complete: 0 };
        await processWorkflowCompletion({ specificStep, sono, assignmentId });
        return;
      }
      await showAutoStepModal(item);
      return;
    }

    const newStatus    = item.step_complete == 1 ? 0 : 1;
    updateStep(item.workorder_step_id, { step_complete: newStatus });
    await updateStepComplete(item.workorder_step_id, !newStatus);

    const specificStep = { ...item, step_complete: newStatus };
    await processWorkflowCompletion({ specificStep, sono, assignmentId });
  }, [sono, assignmentId, updateStep, showAutoStepModal]);

  const completeStepLevel = useCallback(async specificStep => {
    try {
      // Always refresh from store so wostepsids/automation_work_flow_ids reflect
      // the latest choice selection before we decide whether to auto-complete.
      const freshStep = useWorkflowDataStore.getState().stepsById[specificStep.workorder_step_id];
      const merged    = freshStep ? { ...freshStep, ...specificStep } : specificStep;

      const hasAutomation = merged.wostepsids?.length > 0 || merged.automation_work_flow_ids?.length > 0;

      if (hasAutomation) {
        // Update the store with new choice/note/attachment data but keep
        // step_complete at 0; evaluateAutoStepCompletion decides when it becomes 1.
        const incompleteStep = { ...merged, step_complete: 0 };
        updateStep(merged.workorder_step_id, incompleteStep);
        // Persist the incomplete status to DB immediately. Without this, if the user navigates away and back before all nested steps are done, the parent step will appear complete in the store but incomplete in the DB.
        await updateStepComplete(merged.workorder_step_id, true);
        await processWorkflowCompletion({ specificStep: incompleteStep, sono, assignmentId });
        await evaluateAutoStepCompletion(merged, sono, assignmentId);
      } else {
        updateStep(specificStep.workorder_step_id, specificStep);
        await processWorkflowCompletion({ specificStep, sono, assignmentId });
      }
    } catch (error) {
      console.error("Error in completeStepLevel:", error);
    }
  }, []);

  // ── Reads registered callbacks from store — no duplicate processing ──────
  const handleOpenAttachPicker = useCallback(() => {
    const callbacks = useWorkflowUIStore.getState().stepCallbacks[item.workorder_step_id];
    if (!callbacks) return;

    openAttachNoteModal('attachment', item.workorder_step_id, {
      item,
      route,
      sono,
      reference_id:    MathTruncHandler(item?.workorder_step_id),
      reference_type:  notesTagsTypes.work_order_step,
      handleimgChange: callbacks.handleimgChange,
      handleTakeaPhoto: callbacks.handleTakeaPhoto,
      handleTakeaVideo: callbacks.handleTakeaVideo,
    });
  }, [item, route, sono, openAttachNoteModal]);
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <View style={[
      item?.type === ContentTypes.CREATESERIES
        ? WorkflowLatestStyles.SubmainBorderView
        : WorkflowLatestStyles.mainBorderView,
    ]}>
      <StepNameIconsHeader
        item={item}
        sono={sono}
        assignmentId={assignmentId}
        IconComponent={YesNofill}
        iconSize={30}
        handleCheckbox={handleCheckbox}
        onOpenAttachPicker={handleOpenAttachPicker}
      />
{expanded && <>
      <StepInstruction item={item} />

      <View>
        <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
          Content :
        </Text>
      </View>

      <RadioFormComponent
        isMultiForm={false}
        item={item}
        completeStepLevel={completeStepLevel}
        sono={sono}
        assignmentId={assignmentId}
      />

      {wostepNodes.length > 0 && (
        <View style={styles.nestedContainer}>
          {wostepNodes.map(node => (
            <View key={node.id} style={styles.nestedStep}>
              <RecursiveStep
                node={node}
                navigation={navigation}
                route={route}
                sono={sono}
                assignmentId={assignmentId}
              />
            </View>
          ))}
        </View>
      )}

      {visibleAutomationWfIds.length > 0 && (
        <View style={styles.nestedContainer}>
          {visibleAutomationWfIds.map(autoWfId => (
            <NestedWorkflowSection
              key={autoWfId}
              wfId={autoWfId}
              navigation={navigation}
              route={route}
              sono={sono}
              assignmentId={assignmentId}
            />
          ))}
        </View>
      )}
</>}
      <RenderNoteComponent
        completeStepLevel={completeStepLevel}
        item={item}
        route={route}
        sono={sono}
      />

      <RenderWorkFlowAttachments
        navigation={navigation}
        route={route}
        sono={sono}
        completeStepLevel={completeStepLevel}
        item={item}
      />

      {errorModal.visible && (
        <ErrorMsgModal
          props={() => setErrorModal({ visible: false, message: [] })}
          props3={errorModal.visible}
          message={errorModal.message}
          woId={sono}
        />
      )}

      {autoModal && autoTableData.length > 0 && (
        <RequiredStepsExistModal
          onClose={resetAutoModal}
          onVisible={autoModal}
          workflowStepType={autoTableData}
          requiredCountWorkflow={autoRequiredCount}
          isAllRequiredStepsAreDone={autoRequiredCount === 0}
          isAllNonRequiredStepsAreDone={false}
          getIsReqWWID={autoStepRef}
          forciblyCompletes={forciblyCompletes}
          viewRemaingOpenStepsFun={viewAutoRemainingSteps}
          allStepsChecked={false}
        />
      )}
    </View>
  );
};

export default React.memo(YesNoSelectionComponent);

const styles = StyleSheet.create({
  nestedContainer: {
    marginTop: 8,
    // borderLeftWidth: 3,
    // borderLeftColor: '#d9d9d9',
    // borderRadius: 4,
    paddingLeft: 8,
    paddingTop: 4,
  },
  nestedStep: {
    marginBottom: 4,
  },
});
