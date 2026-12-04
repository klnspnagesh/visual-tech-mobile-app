import { View } from 'react-native';
import React, { useCallback, useState } from 'react'
import { ContentTypes, APPLY_COLLECT_PAYMENTS } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import StatusListIcon from '../../../../assets/Images/Creditcard.svg';
import StepInstruction from './StepInstruction';
import { itemValidation } from '../utils/workflowStepUtils';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import SendPaymentRequestModal from '../../../payments/PaymentModals/SendPaymentRequestModal';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import StepNameIconsHeader from './StepNameIconsHeader';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { workflowReferenceTypes } from '../../WorkflowParent';

// A plain step: no child steps or automation workflows (those only come from choice
// results). Send Request and Collect Payment live in the step header.
const CollectPaymentComponent = ({ item, sono, route, navigation, assignmentId }) => {
  const [errorModal, setErrorModal] = useState({ visible: false, message: [] });
  const [sendPaymentModal, setSendPaymentModal] = useState(false);

  const updateStep = useWorkflowDataStore(state => state.updateStep);
  const expanded = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);
  const openAttachNoteModal = useWorkflowUIStore(s => s.openAttachNoteModal);

  const handleCollectPayments = useCallback(() => {
    navigation.navigate(APPLY_COLLECT_PAYMENTS, {
      woObject: {
        ...route?.params?.woObject,
        id: route?.params?.woObject?.id ?? sono,
        assignmentId: route?.params?.woObject?.assignmentId ?? assignmentId,
      },
      customerName: route?.params?.customerName,
      custNo: route?.params?.custNo,
      interfacenumber: route?.params?.interfacenumber ?? route?.params?.woObject?.interfacenumber,
    });
  }, [navigation, route?.params, sono, assignmentId]);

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
        item={item}
        sono={sono}
        assignmentId={assignmentId}
        IconComponent={StatusListIcon}
        iconSize={28}
        handleCheckbox={handleCheckbox}
        onOpenAttachPicker={handleOpenAttachPicker}
        onSendRequest={() => setSendPaymentModal(true)}
        onCollectPayment={handleCollectPayments}
      />
      {expanded && <StepInstruction item={item} />}

      <SendPaymentRequestModal
        visible={sendPaymentModal}
        onClose={() => setSendPaymentModal(false)}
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

export default React.memo(CollectPaymentComponent);
