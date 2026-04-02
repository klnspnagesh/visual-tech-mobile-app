import { View, Text } from 'react-native'
import React, { useCallback, useState } from 'react'
import { ContentTypes, notesTagsTypes } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import StatusListIcon from '../../../../assets/Images/StatusList.svg';
import RenderStepNameView from './RenderStepNameView';
import RenderAttachmentIconButton from './RenderAttachmentIconButton';
import RenderNoteIconButton from './RenderNoteIconButton';
import { useFontSize } from '../../../../components/FontSizeContext';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import StepInstruction from './StepInstruction';
import RadioFormComponent from './RadioFormComponent';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import { areAllStepsCompleted, itemValidation } from '../utils/workflowStepUtils';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import { updateStepComplete, workflowCmpltStatus } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { getWoFlowStepAndType } from '../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import StepNameIconsHeader from './StepNameIconsHeader';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';

const MultipleChoiceComponent = ({ item, sono, route, navigation, assignmentId }) => {
  const { fontSize } = useFontSize();
  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: [],
  });
  const updateStep = useWorkflowDataStore(state => state.updateStep);
  const expanded   = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);

  // ── New store selectors for attach picker ─────────────────────────────────
  const openAttachNoteModal  = useWorkflowUIStore(s => s.openAttachNoteModal);
  const openCameraModal      = useWorkflowUIStore(s => s.openCameraModal);
  const openVideoModal       = useWorkflowUIStore(s => s.openVideoModal);
  const closeAttachNoteModal = useWorkflowUIStore(s => s.closeAttachNoteModal);
  // ─────────────────────────────────────────────────────────────────────────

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

    const newStatus = item.step_complete == 1 ? 0 : 1;
    updateStep(item.workorder_step_id, { step_complete: newStatus });
    await updateStepComplete(item.workorder_step_id, !newStatus);

    const specificStep = { ...item, step_complete: newStatus };
    await processWorkflowCompletion({ specificStep, sono, assignmentId });
  }, []);

  const completeStepLevel = useCallback(async specificStep => {
    try {
      updateStep(specificStep.workorder_step_id, specificStep);
      await processWorkflowCompletion({ specificStep, sono, assignmentId });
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
      reference_id:     MathTruncHandler(item?.workorder_step_id),
      reference_type:   notesTagsTypes.work_order_step,
      handleimgChange:  callbacks.handleimgChange,
      handleTakeaPhoto: callbacks.handleTakeaPhoto,
      handleTakeaVideo: callbacks.handleTakeaVideo,
    });
  }, [item, route, sono, openAttachNoteModal]);
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>

      <StepNameIconsHeader
        item={item}
        IconComponent={StatusListIcon}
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
        isMultiForm={true}
        item={item}
        completeStepLevel={completeStepLevel}
        sono={sono}
        assignmentId={assignmentId}
      />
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

export default React.memo(MultipleChoiceComponent);