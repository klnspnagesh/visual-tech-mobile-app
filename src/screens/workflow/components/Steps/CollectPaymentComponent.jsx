import { View, Text, StyleSheet, Alert } from 'react-native';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { generatePaymentInvoicePdf } from '../../../payments/components/utils/PaymentInvoicePdf';
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import DynamicButton from '../../../../components/DynamicButton';
import { ContentTypes, notesTagsTypes, APPLY_COLLECT_PAYMENTS, PDFCOMVIEW } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import StatusListIcon from '../../../../assets/Images/Creditcard.svg';
import CollectIcon from '../../../../assets/Images/InvoiceFilled.svg';
import SendIcon from '../../../../assets/Images/send.svg';
import { useFontSize } from '../../../../components/FontSizeContext';
import StepInstruction from './StepInstruction';
import { itemValidation } from '../utils/workflowStepUtils';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import SendPaymentRequestModal from '../../../payments/PaymentModals/SendPaymentRequestModal';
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
import {theme} from '../../../../theme';
import { workflowReferenceTypes } from '../../WorkflowParent';

const EMPTY_CHILDREN = Object.freeze([]);


// visibleChildrenIds (when present) is a snapshot taken when "view remaining"
// fetched this data — same idea as visibleWostepsids. Reading it instead of
// live step_complete here means checking a step off doesn't yank it out of
// the list you're actively working through.
const buildWostepNode = (stepId, stepsById, visited) => {
  const nextVisited = new Set(visited);
  nextVisited.add(String(stepId));

  const s = stepsById[stepId] ?? stepsById[Number(stepId)];
  const childrenIds = (s?.visibleChildrenIds ?? s?.childrenIds ?? EMPTY_CHILDREN)
    .filter(cid => !visited.has(String(cid)));

  return {
    id: stepId,
    children: childrenIds.map(cid => buildWostepNode(cid, stepsById, nextVisited)),
  };
};

const CollectPaymentComponent = ({ item, sono, route, navigation, assignmentId }) => {
  const { fontSize } = useFontSize();
  const [errorModal, setErrorModal] = useState({ visible: false, message: [] });
  const [sendPaymentModal, setSendPaymentModal] = useState(false);
  const [autoModal, setAutoModal] = useState(false);
  const [autoTableData, setAutoTableData] = useState([]);
  const [autoRequiredCount, setAutoRequiredCount] = useState(0);
  const [autoStepRef, setAutoStepRef] = useState(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const [visibleWostepIdsSnapshot, setVisibleWostepIdsSnapshot] = useState(null);
  const [visibleWfIdsSnapshot, setVisibleWfIdsSnapshot] = useState(null);

  const updateStep = useWorkflowDataStore(state => state.updateStep);
  const loadIncompleteWorkflowSteps = useWorkflowAsyncStore(state => state.loadIncompleteWorkflowSteps);
  const expanded = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);

  // ── New store selectors for attach picker ─────────────────────────────────
  const openAttachNoteModal = useWorkflowUIStore(s => s.openAttachNoteModal);
  // ─────────────────────────────────────────────────────────────────────────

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

  const handleGeneratePdf = useCallback(async () => {
    if (generatingPdf) return;
    setGeneratingPdf(true);
    try {
      const woObject = route?.params?.woObject;
      const filePath = await generatePaymentInvoicePdf({
        invoice: {
          number: woObject?.interfacenumber ?? woObject?.interface_number,
          workOrderNumber: String(woObject?.id ?? sono ?? ''),
        },
        customer: {
          company: route?.params?.customerName,
        },
      });
      SubNavigation({ to: PDFCOMVIEW, navigation, params: { fileName: 'PaymentInvoice', filePath, action: 'view' } });
    } catch (_) {
      Alert.alert('Error', 'Failed to generate PDF.');
    } finally {
      setGeneratingPdf(false);
    }
  }, [route?.params, sono, generatingPdf]);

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

  const visibleWostepIds = useMemo(
    () => visibleWostepIdsSnapshot ?? (item.visibleWostepsids ?? item.wostepsids ?? EMPTY_CHILDREN),
    [visibleWostepIdsSnapshot, item.visibleWostepsids, item.wostepsids]
  );
  const visibleAutomationWfIds = visibleWfIdsSnapshot ?? (item.visibleAutomationWorkFlowIds ?? item.automation_work_flow_ids ?? []);

  const stepsById = useWorkflowDataStore(state => state.stepsById);
  const wostepNodes = useMemo(
    () => visibleWostepIds.map(id => buildWostepNode(id, stepsById, new Set())),
    [visibleWostepIds, stepsById]
  );

  const handleCheckbox = useCallback(async (item) => {
    const AttachContentRules = [];
    let valid_email = true;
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

    const newStatus = item.step_complete == 1 ? 0 : 1;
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
      const merged = freshStep ? { ...freshStep, ...specificStep } : specificStep;

      const hasAutomation = merged.wostepsids?.length > 0 || merged.automation_work_flow_ids?.length > 0;

      if (hasAutomation) {
        // Update the store with new choice/note/attachment data but keep
        // step_complete at 0; evaluateAutoStepCompletion decides when it becomes 1.
        const incompleteStep = { ...merged, step_complete: 0 };
        updateStep(merged.workorder_step_id, incompleteStep);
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
      {expanded && <>
        <StepInstruction item={item} />

        {/* <View>
          <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
            Content :
          </Text>
        </View> */}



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

        {/* <View style={styles.paymentButtonsRow}> */}
          {/* <DynamicButton
            title="Send Request"
            Icon={SendIcon}
            onPress={() => setSendPaymentModal(true)}
            style={{ container: styles.paymentButton, text: styles.paymentButtonText }}
          />
          <DynamicButton
            title="Collect Payments"
            Icon={CollectIcon}
            onPress={handleCollectPayments}
            style={{ container: styles.paymentButton, text: styles.paymentButtonText }}
          /> */}

           {/* <DynamicButton
            title="View Invoice"
            Icon={CollectIcon}
            onPress={handleGeneratePdf}
            style={{ container: styles.paymentButton, text: styles.paymentButtonText }}
          /> */}
        {/* </View> */}
      </>}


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

export default React.memo(CollectPaymentComponent);

const styles = StyleSheet.create({
  nestedContainer: {
    marginTop: 8,
    paddingLeft: 8,
    paddingTop: 4,
  },
  nestedStep: {
    marginBottom: 4,
  },
  paymentButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 10,
    marginHorizontal: 4,
    gap: 8,
  },
  paymentButton: {
    flexDirection: 'row',
    height: 36,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  paymentButtonText: {
    fontSize: theme.fontSize.px13,
    color: '#333',
  },
});
