import { View, Text, Pressable, StyleSheet } from 'react-native'
import React, { useCallback, useState } from 'react'
import { ContentTypes, WORKFLOWADDCONTACT } from '../../../../utils/constants';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import UserPlusIcon from '../../../../assets/Images/UserPlus.svg';
import PlusIcon from '../../../../assets/Images/PlusMain.svg';
import PencilIcon from '../../../../assets/Images/PencilMain.svg';
import StepInstruction from './StepInstruction';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import SignatureAttachmentCard from './SignatureAttachmentCard';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import { itemValidation } from '../utils/workflowStepUtils';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { gateStepAction, processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import StepNameIconsHeader from './StepNameIconsHeader';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import { theme } from '../../../../theme';
import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { workflowReferenceTypes } from '../../WorkflowParent';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import ContactCard from '../../../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';

const CARD_SIZE = { avatar: 30, icon: 22 };

// "Create Contact" step: an "Add Contact" button that opens WorkflowAddContact,
// where the contact for this step is picked. Once one is tied it shows here in
// place of the button (like the Create Equipment step); tapping it reopens
// WorkflowAddContact to change or remove it.
const CreateContactComponent = ({ item, route, sono, navigation, assignmentId }) => {
  const expanded = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);

  // Automation steps have work_order_workflow_id = 0; fall back to parent ID
  const workflowId = MathTruncStringHandler(item.work_order_workflow_id);
  const parentWorkflowId = MathTruncStringHandler(item.parent_work_order_workflow_id);
  const effectiveWoWfId = Number(workflowId) === 0 ? parentWorkflowId : workflowId;

  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: [],
  });
  const updateStep = useWorkflowDataStore(state => state.updateStep);
  const statusData = useLabourStore(state => state.statusData);
  const openAttachNoteModal = useWorkflowUIStore(s => s.openAttachNoteModal);

  const canAddContact = getRolePermission('workOrders.details.contacts.create');
  const hasContact = item?.contacts?.length > 0;

  const handleCheckbox = useCallback(async (step) => {
    const validationErrors = itemValidation(step, true, true);
    if (validationErrors.length > 0) {
      setErrorModal({ visible: true, message: validationErrors });
      return;
    }

    const newStatus = Number(step.step_complete) === 1 ? 0 : 1;
    const specificStep = { ...step, step_complete: newStatus };

    updateStep(step.workorder_step_id, specificStep);
    await updateStepComplete(step.workorder_step_id, !newStatus);

    await processWorkflowCompletion({ specificStep, sono, assignmentId });
  }, [updateStep, sono, assignmentId]);

  const completeStepLevel = useCallback(async specificStep => {
    try {
      updateStep(specificStep.workorder_step_id, specificStep);
      await processWorkflowCompletion({ specificStep, sono, assignmentId });
    } catch (error) {
      // The step keeps its previous completion state.
    }
  }, [updateStep, sono, assignmentId]);

  const navigateToAddContact = useCallback(() => {
    if (!canAddContact) return;
    SubNavigation({
      to: WORKFLOWADDCONTACT,
      navigation,
      params: {
        sono: route?.params?.sono ?? sono,
        workorder_step_id: item.workorder_step_id,
        work_order_workflow_id: effectiveWoWfId,
        assignmentId,
      },
    });
  }, [canAddContact, navigation, route, sono, item, effectiveWoWfId, assignmentId]);

  // In a completed workflow this asks to reopen it first, as the other steps do.
  const handleAddContact = useCallback(async () => {
    if (!canAddContact) return;
    try {
      await gateStepAction({
        specificStep: item,
        sono,
        assignmentId,
        onProceed: navigateToAddContact,
      });
    } catch (error) {
      // The check itself failed (e.g. starting the timer): open the screen as before.
      navigateToAddContact();
    }
  }, [canAddContact, item, sono, assignmentId, navigateToAddContact]);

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

  const signatureAttachment = (item?.attachment_list || []).find(
    att => att?.file_type?.toLowerCase() === 'signature',
  );

  const getStepCallbacks = () => useWorkflowUIStore.getState().stepCallbacks[item.workorder_step_id];

  return (
    <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
      <StepNameIconsHeader
        item={item}
        sono={sono}
        assignmentId={assignmentId}
        IconComponent={UserPlusIcon}
        iconSize={26}
        handleCheckbox={handleCheckbox}
        onOpenAttachPicker={handleOpenAttachPicker}
      />
      {expanded && <>
        <SignatureAttachmentCard
          attachment={signatureAttachment}
          onEdit={() => getStepCallbacks()?.openSignatureModal?.()}
          onDelete={() => getStepCallbacks()?.openSignatureDeleteModal?.()}
        />

        <StepInstruction item={item} />

        {/* Same button either way: "Add Contact" until one is tied, then "Update Contact". */}
        {canAddContact && (
          <View style={styles.addContactRow}>
            <Pressable
              testID={workflows_test_ids.workflow_step_add_contact(item?.workorder_step_id)}
              accessible={true}
              accessibilityLabel={workflows_test_ids.workflow_step_add_contact(item?.workorder_step_id)}
              onPress={handleAddContact}
              disabled={Number(statusData?.complete_status) === 1}
              style={styles.mb1}>
              <View style={[WorkFlowStyles.galleryView, styles.addContactBtn]}>
                <Text style={styles.addContactTxt} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
                  {hasContact ? Strings.WF_UPDATE_CONTACT : Strings.WF_ADD_CONTACT}
                </Text>
                {hasContact ? (
                  <PencilIcon
                    width={theme.iconSize.sm}
                    height={theme.iconSize.sm}
                    style={styles.ml6}
                  />
                ) : (
                  <PlusIcon
                    width={theme.iconSize.sm}
                    height={theme.iconSize.sm}
                    style={styles.ml6}
                  />
                )}
              </View>
            </Pressable>
          </View>
        )}
        {hasContact && (
          <View style={styles.tiedContacts}>
            {item.contacts.map(contact => (
              <ContactCard
                key={String(contact?.contact_id ?? contact?.uuid_id)}
                item={contact}
                size={CARD_SIZE}
                onPressEdit={handleAddContact}
                navigation={navigation}
                disabled={!canAddContact || Number(statusData?.complete_status) === 1}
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

const styles = StyleSheet.create({
  ml6: { marginLeft: 6 },
  mb1: { marginBottom: 1 },
  // Left-aligned under the step name, like the design.
  addContactRow: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  tiedContacts: {
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  addContactBtn: {
    backgroundColor: Colors.white,
    borderRadius: 8,
  },
  addContactTxt: {
    color: Colors.black,
    letterSpacing: 0.5,
    fontSize: theme.fontSize.sm,
    flexShrink: 1,
  },
});

export default React.memo(CreateContactComponent);
