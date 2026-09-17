import { View, Text, StyleSheet } from 'react-native'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { ContentTypes, CREATEWARRANTY, notesTagsTypes } from '../../../../utils/constants';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import WarrantyIcon from '../../../../assets/Images/AddWarranty.svg';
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
import { FontsFamily, FontsValues } from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { getEquipmentClaimsBySerialNumber } from '../../../../services/EquipmentServices';
import { getSponsorWarrantyErpNames } from '../../../../services/WarrantyService';
import { getRolePermission } from '../../../../utils/rolePermissions';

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
  const updateStep = useWorkflowDataStore(state => state.updateStep);
  const isConnected = useIsConnected();

  // ── Warranty claims for the linked equipment ──────────────────────────────
  const [claimsData, setClaimsData] = useState(null);
  const [claimsNotFound, setClaimsNotFound] = useState(false);
  const [claimsLoading, setClaimsLoading] = useState(false);

  useEffect(() => {
    const serialNumber = linkedEquipment?.serial_number;
    if (!isConnected || !serialNumber) return;
    let cancelled = false;

    const fetchEquipmentClaims = async () => {
      setClaimsLoading(true);
      try {
        const namesRes = await getSponsorWarrantyErpNames();
        const warrantyErpName = Array.isArray(namesRes) ? namesRes[0] : namesRes;
        if (!warrantyErpName) return;

        const claimsRes = await getEquipmentClaimsBySerialNumber(serialNumber, warrantyErpName);
        if (cancelled) return;
        const claimsArray = Array.isArray(claimsRes) ? claimsRes : claimsRes ? [claimsRes] : [];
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
  }, [linkedEquipment?.serial_number, isConnected]);

  const claimsList = useMemo(() => {
    if (!claimsData) return [];
    return Array.isArray(claimsData) ? claimsData : [claimsData];
  }, [claimsData]);

  const hasWarrantyClaim = claimsList.length > 0;
  // ─────────────────────────────────────────────────────────────────────────

  // Mirrors StepNameIconsHeader: module-level Warranty "View" plus the Details
  // view flag. Keeps the navigation guard in step with the icon's visibility.
  const canViewWarrantyDetails =
    getRolePermission('warranty.view') && getRolePermission('warranty.details.view');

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
  const handleAddWarranty = useCallback(() => {
    if (!canViewWarrantyDetails) return;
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
  }, [navigation, route, sono, item, assignmentId, effectiveWoWfId, linkedEquipment, canViewWarrantyDetails]);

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
        isWarrantyClaimLoading={claimsLoading}
      />
{expanded && <>
      <SignatureAttachmentCard
        attachment={signatureAttachment}
        onEdit={() => getStepCallbacks()?.openSignatureModal?.()}
        onDelete={() => getStepCallbacks()?.openSignatureDeleteModal?.()}
      />

      <StepInstruction item={item} />

      <EquipmentWarrantyClaims
        claimsList={claimsList}
        claimsNotFound={claimsNotFound}
        isLoading={claimsLoading}
        fontSize={fontSize}
        hideHeader
      />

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
    

      {/* <ViewFormButtonComponent
        interfacenumber={route?.params?.interfacenumber}
        navigation={navigation}
        item={item}
        sono={sono}
        completeStepLevel={completeStepLevel}
        isCompleteFormComponent={false}
      /> */}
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
    fontSize: FontsValues.SMALL,
    fontFamily: 'RobotoBold',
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
    fontSize: FontsValues.SMALL,
    color: '#747A81',
    fontFamily: 'Roboto',
  },
  row: {
    fontSize:FontsValues.SMALL,
    fontFamily: 'Roboto',
    color: '#050709',
    marginTop: 2,
  },
  label: {
    fontFamily: 'RobotoBold',
  },
  twoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 2,
  },
  remedyLabel: {
    fontFamily: 'RobotoBold',
    textDecorationLine: 'underline',
    
  },
});

export default React.memo(AddWarrantyComponent);