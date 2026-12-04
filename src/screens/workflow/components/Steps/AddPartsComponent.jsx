import { View, StyleSheet } from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import DynamicButton from '../../../../components/DynamicButton';
import { ContentTypes, PARTSSCREEN } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import PartsIcon from '../../../../assets/Images/parts_add.svg';
import StepInstruction from './StepInstruction';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import { itemValidation } from '../utils/workflowStepUtils';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import StepNameIconsHeader from './StepNameIconsHeader';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import { workflowReferenceTypes } from '../../WorkflowParent';
import { useWorkflowTabVisible } from '../../WorkflowContext';

// A plain step: no child steps or automation workflows (those only come from choice
// results). Keeping the step's complete state in line with the cart is done by
// useAddPartsStepSync, not here.
const AddPartsComponent = ({ item, sono, route, navigation, assignmentId }) => {
  const [errorModal, setErrorModal] = useState({ visible: false, message: [] });

  const updateStep = useWorkflowDataStore(state => state.updateStep);
  const expanded = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);
  const openAttachNoteModal = useWorkflowUIStore(s => s.openAttachNoteModal);

  const canAddParts = getRolePermission('parts.list.view');

  const handleAddParts = useCallback(() => {
    SubNavigation({
      to: PARTSSCREEN,
      navigation,
      params: {
        ...route?.params,
        sono,
        assignmentId,
        completeStepOnPartsSave: item.workorder_step_id,
      },
    });
  }, [navigation, route?.params, sono, assignmentId, item.workorder_step_id]);

  // The sync can flip step_complete while this tab is hidden; remount the header
  // when the user comes back so its checkbox shows the new state.
  const isScreenFocused = useIsFocused();
  const isWorkflowTabVisible = useWorkflowTabVisible();
  const isOnScreen = isScreenFocused && isWorkflowTabVisible;
  const wasOnScreenRef = useRef(isOnScreen);
  const shownCompleteRef = useRef(item.step_complete);
  const [headerKey, setHeaderKey] = useState(0);
  useEffect(() => {
    const cameBack = isOnScreen && !wasOnScreenRef.current;
    wasOnScreenRef.current = isOnScreen;
    if (!isOnScreen) return;
    if (cameBack && Number(shownCompleteRef.current ?? 0) !== Number(item.step_complete ?? 0)) {
      setHeaderKey(k => k + 1);
    }
    shownCompleteRef.current = item.step_complete;
  }, [isOnScreen, item.step_complete]);

  const handleCheckbox = useCallback(async (stepItem) => {
    const validationErrors = itemValidation(stepItem, true, true);
    if (validationErrors.length > 0) {
      setErrorModal({ visible: true, message: validationErrors });
      return;
    }

    const newStatus = stepItem.step_complete == 1 ? 0 : 1;
    updateStep(stepItem.workorder_step_id, { step_complete: newStatus });
    await updateStepComplete(stepItem.workorder_step_id, !newStatus);

    const specificStep = { ...stepItem, step_complete: newStatus };
    await processWorkflowCompletion({ specificStep, sono, assignmentId });
  }, [sono, assignmentId, updateStep]);

  const completeStepLevel = useCallback(async specificStep => {
    try {
      updateStep(specificStep.workorder_step_id, specificStep);
      await processWorkflowCompletion({ specificStep, sono, assignmentId });
    } catch (error) {
      console.error("Error in completeStepLevel:", error);
    }
  }, [sono, assignmentId, updateStep]);

  // ── Reads registered callbacks from store — no duplicate processing ──────
  const handleOpenAttachPicker = useCallback(() => {
    const callbacks = useWorkflowUIStore.getState().stepCallbacks[item.workorder_step_id];
    if (!callbacks) return;

    openAttachNoteModal('attachment', item.workorder_step_id, {
      item,
      route,
      sono,
      reference_id: MathTruncHandler(item?.workorder_step_id),
      reference_type: workflowReferenceTypes().step,
      handleimgChange: callbacks.handleimgChange,
      handleTakeaPhoto: callbacks.handleTakeaPhoto,
      handleTakeaVideo: callbacks.handleTakeaVideo,
    });
  }, [item, route, sono, openAttachNoteModal]);
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
      <StepNameIconsHeader
        key={headerKey}
        item={item}
        sono={sono}
        assignmentId={assignmentId}
        IconComponent={PartsIcon}
        iconSize={28}
        handleCheckbox={handleCheckbox}
        onOpenAttachPicker={handleOpenAttachPicker}
      />
      {expanded && <>
        <StepInstruction item={item} />

        {canAddParts && (
          <View style={styles.addPartsButtonRow}>
            <DynamicButton
              testID={workflows_test_ids.workflow_step_add_parts(item.workorder_step_id)}
              title="Add Part(s)"
              Icon={PartsIcon}
              onPress={handleAddParts}
              // DynamicButton applies `style` straight to the button; the
              // { container } wrapper was ignored, so the 60% never took effect
              // and "Add Part(s)" wrapped inside the default 45%.
              style={styles.addPartsButton}
            />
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
        assignmentId={assignmentId}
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

export default React.memo(AddPartsComponent);

const styles = StyleSheet.create({
  addPartsButtonRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 10,
    marginHorizontal: 4,
  },
  addPartsButton: {
    width: '60%',
  },
});
