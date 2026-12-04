// import { View, Text, Pressable, StyleSheet, Alert } from 'react-native'
import { View, StyleSheet, Alert } from 'react-native'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native';
import { ContentTypes, CREATEWARRANTY, WARRANTYINFO, PDFCOMVIEW, notesTagsTypes } from '../../../../utils/constants';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import WarrantyIcon from '../../../../assets/Images/AddWarranty.svg';
import AddWarrantyActionIcon from '../../../../assets/Images/Shieldadd.svg';
import StepInstruction from './StepInstruction';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import ViewFormButtonComponent from './ViewFormButtonComponent';
import SignatureAttachmentCard from './SignatureAttachmentCard';
import EquipmentWarrantyClaims from '../../../equipment/components/EquipmentWarrantyClaims';
import { useFontSize } from '../../../../components/FontSizeContext';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import { itemValidation } from '../utils/workflowStepUtils';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import StepNameIconsHeader from './StepNameIconsHeader';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import {theme} from '../../../../theme';
import ThemedPressable, {ButtonFace, ButtonLabel} from '../../../../components/atoms/ThemedPressable';
import Colors from '../../../../utils/Colors';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { getEquipmentClaimsBySerialNumber } from '../../../../services/EquipmentServices';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { getCustomerIdByWOId, getCustDeatils } from '../../../../sqlDatabase/LocalDbComponents/DbCustomer';
import { generateAoSmithWarrantyPdf } from '../../../warranty/utils/AoSmithWarrantyPdf';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import { workflowReferenceTypes } from '../../WorkflowParent';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import ClaimNotAllowedModal from '../../../warranty/modals/ClaimNotAllowedModal';
import { POST_CLAIMS_UNSUPPORTED_WARRANTY_TYPES } from '../../../warranty/utils/WarrantyFields';
import { buildSavedClaimInfoParams } from '../../../warranty/utils/WarrantyPayloads';
import { renameText, useRenamedText } from '../../../../Hooks/usePageNames';

const normalizeWarrantyName = w => String(w || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');

const AddWarrantyComponent = ({ item, route, sono, navigation, assignmentId }) => {
  console.log('AddWarrantyComponent item:', item);
  const { fontSize } = useFontSize();
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const expanded  = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);

  // Automation steps have work_order_workflow_id = 0; fall back to parent ID
  const workflowId = MathTruncStringHandler(item.work_order_workflow_id);
  const parentWorkflowId = MathTruncStringHandler(item.parent_work_order_workflow_id);
  const effectiveWoWfId = workflowId == 0 ? parentWorkflowId : workflowId;
  const section = useWorkflowDataStore(
    state => (effectiveWoWfId ? state.workflowsById[effectiveWoWfId] : null)
  );
  const linkedEquipment = section?.Equipments?.[0];
  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: [],
  });
  const [claimNotAllowedVisible, setClaimNotAllowedVisible] = useState(false);
  const updateStep = useWorkflowDataStore(state => state.updateStep);
  const isConnected = useIsConnected();
  const statusData = useLabourStore(state => state.statusData);

  // When neither the step nor the item carries the provider, an "Add Warranty"
  // step's own name is the provider key (e.g. name: "welbilt") - without this
  // the claim went out with no vendor. `||` so an empty string falls through.
  const stepWarranty =
    item?.step?.warranty ||
    item?.warranty ||
    (item?.type === ContentTypes.ADDWARRENTY ? item?.name : undefined);

  // A.O. Smith warranties don't have claims in the ERP — skip the claims fetch/display entirely.
  const isAoSmith = normalizeWarrantyName(stepWarranty) === 'aosmith';

  // ── Warranty claims for the linked equipment ──────────────────────────────
  const [claimsData, setClaimsData] = useState(null);
  const [claimsNotFound, setClaimsNotFound] = useState(false);
  const [claimsLoading, setClaimsLoading] = useState(false);
  // Refetched on focus, so a claim edited on CreateWarrantyScreen shows its
  // saved values here; the loader only shows before the first load.
  const isFocused = useIsFocused();
  const claimsLoadedRef = useRef(false);

  useEffect(() => {
    const serialNumber = linkedEquipment?.serial_number;
    if (!isFocused || !isConnected || !serialNumber || isAoSmith) return;
    let cancelled = false;

    const fetchEquipmentClaims = async () => {
      if (!claimsLoadedRef.current) setClaimsLoading(true);
      try {
        const claimsRes = await getEquipmentClaimsBySerialNumber(serialNumber);
        if (cancelled) return;
        const claimsArray = Array.isArray(claimsRes?.data) ? claimsRes.data : [];
        claimsLoadedRef.current = true;
        setClaimsData(claimsArray);
        setClaimsNotFound(claimsArray.length === 0);
      } catch (err) {
        if (cancelled) return;
        console.error('AddWarrantyComponent getEquipmentClaims error', err);
        // A failed refetch keeps the claims already shown.
        if (claimsLoadedRef.current) return;
        setClaimsData([]);
        setClaimsNotFound(true);
      } finally {
        if (!cancelled) setClaimsLoading(false);
      }
    };
    fetchEquipmentClaims();

    return () => { cancelled = true; };
  }, [linkedEquipment?.serial_number, isConnected, isAoSmith, isFocused]);

  const claimsList = useMemo(() => {
    if (!claimsData) return [];
    return Array.isArray(claimsData) ? claimsData : [claimsData];
  }, [claimsData]);

  const hasWarrantyClaim = claimsList.length > 0;
  // ─────────────────────────────────────────────────────────────────────────

  const canViewWarranty = getRolePermission('warranty.view');

  // ── New store selectors for attach picker ─────────────────────────────────
  const openAttachNoteModal  = useWorkflowUIStore(s => s.openAttachNoteModal);
  // ─────────────────────────────────────────────────────────────────────────

  // ── A.O. Smith: inline claim-summary form (no CreateWarrantyScreen, no backend claim) ──
  const [aoSmithForm, setAoSmithForm] = useState({
    serial: '', model: '',
    ownerName: '', ownerPhone: '', ownerEmail: '', ownerAddress: '',
    failureDate: '',
  });
  const [generatingAoSmithPdf, setGeneratingAoSmithPdf] = useState(false);
  const isWarrantyBusy = claimsLoading || (isAoSmith && generatingAoSmithPdf);
  // Problem/Complaint and Corrective Action come from the work order itself — same fields
  // CreateWarrantyScreen reads as customerDesc / billComment.
  const aoSmithReason = useWorkOrderListStore(state => state.workOrdersById[assignmentId]?.description);
  const aoSmithCorrectiveAction = useWorkOrderListStore(state => state.workOrdersById[assignmentId]?.bill_comment);

  // Servicer/submitter is the work order's primary contact — same derivation CreateWarrantyScreen uses.
  const woAssignments = useWorkOrderListStore(state => state.assignments);
  const contactsById = useWorkOrderListStore(state => state.contactsById);
  const primaryContact = useMemo(() => {
    const assignment = Object.values(woAssignments).find(a => String(a.woId) === String(sono));
    return assignment?.contactId ? (contactsById[assignment.contactId] ?? {}) : {};
  }, [woAssignments, contactsById, sono]);

  useEffect(() => {
    if (!isAoSmith || !linkedEquipment) return;
    setAoSmithForm(prev => ({
      ...prev,
      serial: prev.serial || linkedEquipment.serial_number || '',
      model: prev.model || linkedEquipment.model_number || '',
    }));
  }, [isAoSmith, linkedEquipment]);

  useEffect(() => {
    if (!isAoSmith || !sono) return;
    let cancelled = false;
    (async () => {
      try {
        const customerId = await getCustomerIdByWOId(sono);
        if (!customerId) return;
        const customer = await getCustDeatils(customerId);
        if (!customer || cancelled) return;
        const addrParts = [customer.address, customer.city, customer.state, customer.zip_code].filter(Boolean);
        setAoSmithForm(prev => ({
          ...prev,
          ownerName: prev.ownerName || customer.name || '',
          ownerPhone: prev.ownerPhone || customer.telephone || '',
          ownerEmail: prev.ownerEmail || customer.email || '',
          ownerAddress: prev.ownerAddress || addrParts.join(', '),
        }));
      } catch (_) {}
    })();
    return () => { cancelled = true; };
  }, [isAoSmith, sono]);

  const handleGenerateAoSmithPdf = useCallback(async () => {
    if (generatingAoSmithPdf) return;
    setGeneratingAoSmithPdf(true);
    try {
      const owner = {
        name: aoSmithForm.ownerName,
        phone: aoSmithForm.ownerPhone,
        email: aoSmithForm.ownerEmail,
        address: aoSmithForm.ownerAddress,
      };
      const filePath = await generateAoSmithWarrantyPdf({
        customer: owner,
        unit: { serial: aoSmithForm.serial, model: aoSmithForm.model },
        owner,
        service: {
          failureDate: aoSmithForm.failureDate,
          reason: aoSmithReason || '',
          correctiveAction: aoSmithCorrectiveAction || '',
        },
        servicer: {
          name: primaryContact.name || `${primaryContact.first_name ?? ''} ${primaryContact.last_name ?? ''}`.trim() || '',
          phone: primaryContact.telephone || '',
          email: primaryContact.email || '',
        },
      });
      SubNavigation({
        to: PDFCOMVIEW,
        navigation,
        params: { fileName: 'AOSmithWarrantyClaimSummary', title: 'A.O.Smith Warranty Claim Summary', filePath, action: 'view' },
      });
    } catch (error) {
      console.log('[AddWarrantyComponent] generateAoSmithWarrantyPdf error:', error);
      Alert.alert('Error', renameText('Failed to generate warranty PDF.'));
    } finally {
      setGeneratingAoSmithPdf(false);
    }
  }, [aoSmithForm, aoSmithReason, aoSmithCorrectiveAction, primaryContact, navigation, generatingAoSmithPdf]);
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

  // The equipment already has a warranty claim — nothing left to add, so the
  // step is auto-checked off instead of waiting on a manual tap.
  useEffect(() => {
    if (!hasWarrantyClaim || item.step_complete === 1) return;
    const specificStep = { ...item, step_complete: 1 };
    updateStepComplete(item.workorder_step_id, false);
    completeStepLevel(specificStep);
  }, [hasWarrantyClaim, item, completeStepLevel]);

  // ── Reads registered callbacks from store — no duplicate processing ──────
  const handleAddWarranty = useCallback(() => {
    if (!canViewWarranty) return;
    const normalizedWarranty = String(stepWarranty || '').trim().toLowerCase();
    if (POST_CLAIMS_UNSUPPORTED_WARRANTY_TYPES.some(v => normalizedWarranty.includes(v))) {
      setClaimNotAllowedVisible(true);
      return;
    }
    // if (isAoSmith) {
    //   handleGenerateAoSmithPdf();
    //   return;
    // }
    if (!isConnected) {
      Alert.alert('Network unavailable', renameText('Please check your internet connection to add a warranty claim.'));
      return;
    }
    SubNavigation({
      to: CREATEWARRANTY,
      navigation,
      params: {
        sono: route?.params?.sono ?? sono,
        workorder_step_id: item.workorder_step_id,
        work_order_workflow_id: effectiveWoWfId,
        assignmentId,
        warrantyName: stepWarranty,
        linkedEquipment,
      },
    });
  }, [navigation, route, sono, item, stepWarranty, assignmentId, effectiveWoWfId, linkedEquipment, canViewWarranty, isAoSmith, isConnected, handleGenerateAoSmithPdf]);

  // Opens a saved claim on WarrantyInfo (Edit there opens it on CreateWarrantyScreen).
  const canViewWarrantyDetails = getRolePermission('warranty.details.view');
  const handleOpenClaim = useCallback(claim => {
    if (!canViewWarrantyDetails) return;
    SubNavigation({
      to: WARRANTYINFO,
      navigation,
      params: {
        ...buildSavedClaimInfoParams(claim, claim?.warranty_type || stepWarranty),
        sono: route?.params?.sono ?? sono,
        workorder_step_id: item.workorder_step_id,
        work_order_workflow_id: effectiveWoWfId,
        assignmentId,
        linkedEquipment,
      },
    });
  }, [canViewWarrantyDetails, navigation, route, sono, item, assignmentId, effectiveWoWfId, stepWarranty, linkedEquipment]);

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
        IconComponent={WarrantyIcon}
        iconSize={30}
        handleCheckbox={handleCheckbox}
        onOpenAttachPicker={handleOpenAttachPicker}
        onAddWarranty={handleAddWarranty}
        hasWarrantyClaim={hasWarrantyClaim}
        isWarrantyClaimLoading={isWarrantyBusy}
      />
{expanded && <>
      <SignatureAttachmentCard
        attachment={signatureAttachment}
        onEdit={() => getStepCallbacks()?.openSignatureModal?.()}
        onDelete={() => getStepCallbacks()?.openSignatureDeleteModal?.()}
      />

      <StepInstruction item={item} />

      {!isAoSmith && (hasWarrantyClaim || claimsLoading) && (
        <EquipmentWarrantyClaims
          claimsList={claimsList}
          claimsNotFound={claimsNotFound}
          isLoading={claimsLoading}
          fontSize={fontSize}
          hideHeader
          onPressClaim={canViewWarrantyDetails ? handleOpenClaim : undefined}
        />
      )}

      {canViewWarranty && !hasWarrantyClaim && !isWarrantyBusy && (
        <View style={WorkFlowStyles.reconizeFromCamView}>
          {/* Painted like web's buttons (ThemedPressable; the face is the box). */}
          <ThemedPressable
            paintFace
            testID={workflows_test_ids.workflow_step_add_warranty(item?.workorder_step_id)}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_step_add_warranty(item?.workorder_step_id)}
            onPress={handleAddWarranty}
            disabled={statusData?.complete_status == 1}
            style={styles.mb1}>
            {/* <View style={WorkFlowStyles.galleryView}> */}
            <ButtonFace style={WorkFlowStyles.galleryView}>
              {/* <Text style={styles.warrantyTxt}> */}
              <ButtonLabel style={styles.warrantyTxt}>
                {rt('Add Warranty')}
              </ButtonLabel>
              <AddWarrantyActionIcon
                width={theme.iconSize.sm}
                height={theme.iconSize.sm}
                style={styles.ml3}
              />
            </ButtonFace>
            {/* </View> */}
          </ThemedPressable>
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

      <ClaimNotAllowedModal
        visible={claimNotAllowedVisible}
        vendorName={stepWarranty}
        onClose={() => setClaimNotAllowedVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  ml3: { marginLeft: 3 },
  mb1: { marginBottom: 1 },
  warrantyTxt: {
    color: 'black',
    letterSpacing: 0.5,
    fontSize: theme.fontSize.sm,
  },
});

export default React.memo(AddWarrantyComponent);