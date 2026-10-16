import { View, Text } from 'react-native'
import React, { useCallback, useState } from 'react'
import { ContentTypes, notesTagsTypes } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import SignatureIcon from '../../../../assets/Images/SignatureStep.svg';
import StepInstruction from './StepInstruction';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import ViewFormButtonComponent from './ViewFormButtonComponent';
import SignatureAttachmentCard from './SignatureAttachmentCard';
import { useFontSize } from '../../../../components/FontSizeContext';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import { itemValidation } from '../utils/workflowStepUtils';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import StepNameIconsHeader from './StepNameIconsHeader';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { workflowReferenceTypes } from '../../WorkflowParent';
import { workflowPermission } from '../../WorkflowParent';

const SignatureComponent = ({ item, route, sono, navigation, assignmentId }) => {
  const { fontSize } = useFontSize();
  const expanded  = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);
  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: [],
  });
  const updateStep = useWorkflowDataStore(state => state.updateStep);

  // ── New store selectors for attach picker ─────────────────────────────────
  const openAttachNoteModal  = useWorkflowUIStore(s => s.openAttachNoteModal);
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
    const specificStep = { ...item, step_complete: newStatus };

    updateStep(item.workorder_step_id, specificStep);
    await updateStepComplete(item.workorder_step_id, !newStatus);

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
      reference_type:   workflowReferenceTypes().step,
      handleimgChange:  callbacks.handleimgChange,
      handleTakeaPhoto: callbacks.handleTakeaPhoto,
      handleTakeaVideo: callbacks.handleTakeaVideo,
    });
  }, [item, route, sono, openAttachNoteModal]);
  // ─────────────────────────────────────────────────────────────────────────

  const signatureAttachment = (item?.attachment_list || []).find(
    att => att?.file_type?.toLowerCase() === 'signature',
  );

  // ViewFormButtonComponent/RenderWorkFlowAttachments register their handlers
  // into this shared per-step registry (see handleOpenAttachPicker above).
  const getStepCallbacks = () => useWorkflowUIStore.getState().stepCallbacks[item.workorder_step_id];

  return (
    <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
      <StepNameIconsHeader
        item={item}
        sono={sono}
        assignmentId={assignmentId}
        IconComponent={SignatureIcon}
        iconSize={30}
        handleCheckbox={handleCheckbox}
        onOpenAttachPicker={handleOpenAttachPicker}
      />
{expanded && <>
      <SignatureAttachmentCard
        attachment={signatureAttachment}
        onEdit={() => getRolePermission(workflowPermission('attachments.edit')) && getStepCallbacks()?.openSignatureModal?.()}
        onDelete={() => getStepCallbacks()?.openSignatureDeleteModal?.()}
      />

      <StepInstruction item={item} />

      <View>
        <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
          Content :
        </Text>
      </View>

      <ViewFormButtonComponent
        interfacenumber={route?.params?.interfacenumber}
        navigation={navigation}
        item={item}
        sono={sono}
        assignmentId={assignmentId}
        completeStepLevel={completeStepLevel}
        isCompleteFormComponent={false}
        onValidationError={(message) => setErrorModal({ visible: true, message })}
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

export default React.memo(SignatureComponent);
