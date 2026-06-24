import React, { useCallback, useState } from 'react';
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
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion, evaluateAutoStepCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import StepNameIconsHeader from './StepNameIconsHeader';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import WorkFlowSteps from '../../WorkFlowSteps';
import NestedWorkflowSection from './NestedWorkflowSection';

const YesNoSelectionComponent = ({
  item,
  navigation,
  route,
  sono,
  assignmentId,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const { fontSize }              = useFontSize();
  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: [],
  });

  const updateStep           = useWorkflowDataStore(state => state.updateStep);
  const expanded             = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);
  const toggleStep           = useWorkflowUIStore(state => state.toggleStep);
  const openAttachNoteModal  = useWorkflowUIStore(s => s.openAttachNoteModal);

  const onHeaderPress = () => toggleStep(item.workorder_step_id);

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

    // Steps with automation auto-complete once all nested items are done.
    // On tap, try to complete now — show an info modal only if still not ready.
    if (hasAutomation && item.step_complete != 1) {
      await evaluateAutoStepCompletion(item, sono, assignmentId);
      const nowComplete = useWorkflowDataStore.getState().stepsById[item.workorder_step_id]?.step_complete;
      if (nowComplete !== 1) {
        setErrorModal({ visible: true, message: ['Step will complete automatically once all nested steps and workflows are finished.'] });
      }
      return;
    }

    const newStatus    = item.step_complete == 1 ? 0 : 1;
    updateStep(item.workorder_step_id, { step_complete: newStatus });
    await updateStepComplete(item.workorder_step_id, !newStatus);

    const specificStep = { ...item, step_complete: newStatus };
    await processWorkflowCompletion({ specificStep, sono, assignmentId });
  }, []);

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
        updateStep(merged.workorder_step_id, { ...merged, step_complete: 0 });
        // Persist the incomplete status to DB immediately. Without this, if the user navigates away and back before all nested steps are done, the parent step will appear complete in the store but incomplete in the DB.
        await updateStepComplete(merged.workorder_step_id, true);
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

      {item.wostepsids?.length > 0 && (
        <View style={styles.nestedContainer}>
          {item.wostepsids.map(stepId => (
            <View key={stepId} style={styles.nestedStep}>
              <WorkFlowSteps
                stepId={stepId}
                navigation={navigation}
                route={route}
                sono={sono}
                assignmentId={assignmentId}
              />
            </View>
          ))}
        </View>
      )}

      {item.automation_work_flow_ids?.length > 0 && (
        <View style={styles.nestedContainer}>
          {item.automation_work_flow_ids.map(autoWfId => (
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
