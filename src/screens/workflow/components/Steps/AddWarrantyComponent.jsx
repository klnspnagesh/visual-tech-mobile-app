import { View, Text, Pressable, StyleSheet, Alert } from 'react-native'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { ContentTypes, CREATEWARRANTY, PDFCOMVIEW, notesTagsTypes } from '../../../../utils/constants';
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

const normalizeWarrantyName = w => String(w || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');

const AddWarrantyComponent = ({ item, route, sono, navigation, assignmentId }) => {
  console.log('AddWarrantyComponent item:', item);
  const { fontSize } = useFontSize();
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

  // A.O. Smith warranties don't have claims in the ERP — skip the claims fetch/display entirely.
  const isAoSmith = normalizeWarrantyName(item?.warranty) === 'aosmith';

  // ── Warranty claims for the linked equipment ──────────────────────────────
  const [claimsData, setClaimsData] = useState(null);
  const [claimsNotFound, setClaimsNotFound] = useState(false);
  const [claimsLoading, setClaimsLoading] = useState(false);

  useEffect(() => {
    const serialNumber = linkedEquipment?.serial_number;
    if (!isConnected || !serialNumber || isAoSmith) return;
    let cancelled = false;

    const fetchEquipmentClaims = async () => {
      setClaimsLoading(true);
      try {
        const claimsRes = await getEquipmentClaimsBySerialNumber(serialNumber);
        if (cancelled) return;
        const claimsArray = Array.isArray(claimsRes?.data) ? claimsRes.data : [];
        setClaimsData(claimsArray);
        setClaimsNotFound(claimsArray.length === 0);
      } catch (err) {
        if (cancelled) return;
        console.error('AddWarrantyComponent getEquipmentClaims error', err);
        setClaimsData([]);
        setClaimsNotFound(true);
      } finally {
        if (!cancelled) setClaimsLoading(false);
      }
    };
    fetchEquipmentClaims();

    return () => { cancelled = true; };
  }, [linkedEquipment?.serial_number, isConnected, isAoSmith]);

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
      const filePath = await generateAoSmithWarrantyPdf({
        unit: { serial: aoSmithForm.serial, model: aoSmithForm.model },
        owner: {
          name: aoSmithForm.ownerName,
          phone: aoSmithForm.ownerPhone,
          email: aoSmithForm.ownerEmail,
          address: aoSmithForm.ownerAddress,
        },
        service: {
          failureDate: aoSmithForm.failureDate,
          reason: aoSmithReason || '',
          correctiveAction: aoSmithCorrectiveAction || '',
        },
        servicer: {
          name: primaryContact.name || `${primaryContact.first_name ?? ''} ${primaryContact.last_name ?? ''}`.trim() || '',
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
      Alert.alert('Error', 'Failed to generate warranty PDF.');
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
    const normalizedWarranty = String(item?.warranty || '').trim().toLowerCase();
    if (POST_CLAIMS_UNSUPPORTED_WARRANTY_TYPES.some(v => normalizedWarranty.includes(v))) {
      setClaimNotAllowedVisible(true);
      return;
    }
    if (isAoSmith) {
      handleGenerateAoSmithPdf();
      return;
    }
    if (!isConnected) {
      Alert.alert('Network unavailable', 'Please check your internet connection to add a warranty claim.');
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
        warrantyName: item?.warranty,
        linkedEquipment,
      },
    });
  }, [navigation, route, sono, item, assignmentId, effectiveWoWfId, linkedEquipment, canViewWarranty, isAoSmith, isConnected, handleGenerateAoSmithPdf]);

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
        />
      )}

      {canViewWarranty && !hasWarrantyClaim && !isWarrantyBusy && (
        <View style={WorkFlowStyles.reconizeFromCamView}>
          <Pressable
            testID={workflows_test_ids.workflow_step_add_warranty(item?.workorder_step_id)}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_step_add_warranty(item?.workorder_step_id)}
            onPress={handleAddWarranty}
            disabled={statusData?.complete_status == 1}
            style={styles.mb1}>
            <View style={WorkFlowStyles.galleryView}>
              <Text style={styles.warrantyTxt}>
                Add Warranty
              </Text>
              <AddWarrantyActionIcon
                width={theme.iconSize.sm}
                height={theme.iconSize.sm}
                style={styles.ml3}
              />
            </View>
          </Pressable>
        </View>
      )}

      {/* <View>
        <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
          Content :
        </Text>
      </View>

        <View style={warrantyCardStyles.card}>
          <View style={warrantyCardStyles.headerRow}>
            <Text style={warrantyCardStyles.warrantyId}>pmmohan2029_07102607WEA</Text>

            <View style={warrantyCardStyles.statusBadge}>
              <Text style={warrantyCardStyles.statusText}>status</Text>
            </View>

          </View>
          <Text style={warrantyCardStyles.row}>
            <Text style={warrantyCardStyles.label}>Serial Master: </Text>
            D10041A
          </Text>
          <Text style={warrantyCardStyles.row}>
            <Text style={warrantyCardStyles.label}>Vendor: </Text>
            Advance Commercial Equipment
          </Text>
          <Text style={warrantyCardStyles.row}>
            <Text style={warrantyCardStyles.label}>Location: </Text>
            Hyderabad
          </Text>
          <View style={[warrantyCardStyles.twoCol, { justifyContent: 'space-between' }]}>
            <Text style={warrantyCardStyles.row}>
              <Text style={warrantyCardStyles.label}>Failed: </Text>
              13-09-2026
            </Text>
            <Text style={warrantyCardStyles.row}>
              <Text style={warrantyCardStyles.label}>Repaired: </Text>
              13-09-2027
            </Text>
          </View>
          <View style={[warrantyCardStyles.twoCol, { justifyContent: 'space-between' }]}>
            <Text style={warrantyCardStyles.row}>
              <Text style={warrantyCardStyles.label}>Signature: </Text>
              Yes
            </Text>
            <Text style={warrantyCardStyles.row}>
              <Text style={warrantyCardStyles.label}>Claimed: </Text>
              $ 1300
            </Text>
          </View>
          <Text style={warrantyCardStyles.row}>
            <Text style={warrantyCardStyles.remedyLabel}>Remedy: </Text>
           Door was looser than the left oven. All brackets were the same and the adjustment screws were at the same tightness on both ovens. Called factory, spoke to jeff, adjusted per spec. Instructions: MC User Name (You) 10/24/20 - 8:15 AM Lorem ipsum dolor sit amet, consectetur adipiscing elit. Risus, velit aliquam pellentesque curabitur duis pellentesque luctus enim orci. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Risus, velit aliquam pellentesque curabitur duis pellentesque luctus enim orci. Attach Content
          </Text>
        </View> */}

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
        vendorName={item?.warranty}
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

const warrantyCardStyles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 6,
    padding: 8,
    marginVertical: 6,
    backgroundColor: '#FFFFFF',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  warrantyId: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.bold,
    color: '#050709',
    flex: 1,
  },
  statusBadge: {
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: '#FFFFFF',
  },
  statusText: {
    fontSize: theme.fontSize.sm,
    color: '#747A81',
    fontFamily: theme.fontFamily.regular,
  },
  row: {
    fontSize:theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: '#050709',
    marginTop: 2,
  },
  label: {
    fontFamily: theme.fontFamily.bold,
  },
  twoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 2,
  },
  remedyLabel: {
    fontFamily: theme.fontFamily.bold,
    textDecorationLine: 'underline',
    
  },
});

export default React.memo(AddWarrantyComponent);