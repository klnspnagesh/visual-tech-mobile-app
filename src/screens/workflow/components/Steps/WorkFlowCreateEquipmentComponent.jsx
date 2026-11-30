// import { View, Text, Pressable, StyleSheet } from 'react-native'
import { View, Text, StyleSheet } from 'react-native'
import React, { useCallback, useState } from 'react'
import { ADDEQUIPMENT, ContentTypes, CREATEEQUIPMENT, notesTagsTypes } from '../../../../utils/constants'
import { WorkFlowStyles } from '../../WorkFlowStyles'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles'
import { SubNavigation } from '../../../../navigation/SubNavigation'
import EquipmentIcon from '../../../../assets/Images/equipment.svg';
import StepInstruction from './StepInstruction'
import RenderNoteComponent from './RenderNoteComponent'
import {theme} from '../../../../theme';
import ThemedPressable, {ButtonFace, ButtonLabel} from '../../../../components/atoms/ThemedPressable';
import { equipmentDeleteProp } from '../../../../utils/Values'
import Icon from 'react-native-vector-icons/Ionicons';
import { useFontSize } from '../../../../components/FontSizeContext'
import EquipmentCard from '../../../equipment/components/EquipmentCard'
import { deleteWfEquipFun } from '../../../equipment/workflows/workflowEquipUtils'
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext'
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments'
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore'
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal'
import { itemValidation } from '../utils/workflowStepUtils'
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository'
import { gateStepAction, processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation'
import { MathTruncHandler } from '../../../../components/MathTruncHandler'
import StepNameIconsHeader from './StepNameIconsHeader'
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore'
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore'
import { workflows_test_ids } from '../../../../utils/AutomationTestId'
import { workflowReferenceTypes, getActiveWorkflowParent } from '../../WorkflowParent';
import { useRenamedText } from '../../../../Hooks/usePageNames';

const WorkFlowCreateEquipmentComponent = ({ item, navigation, route, sono, assignmentId }) => {;
  // Automation steps have work_order_workflow_id = 0; fall back to parent ID
  const workflowId = MathTruncHandler(item.work_order_workflow_id);
  const parentWorkflowId = MathTruncHandler(item.parent_work_order_workflow_id);
  const effectiveWoWfId = workflowId == 0 ? parentWorkflowId : workflowId;
  const workflowsById = useWorkflowDataStore(state => state.workflowsById);
  const EquipmentSection = workflowsById[effectiveWoWfId] || [];
  const updateStep = useWorkflowDataStore(state => state.updateStep);
  const statusData = useLabourStore(state => state.statusData);
  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: [],
  });
  const { fontSize } = useFontSize();
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const expanded = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);

  // ── New store selectors for attach picker ─────────────────────────────────
  const openAttachNoteModal  = useWorkflowUIStore(s => s.openAttachNoteModal);
  // ─────────────────────────────────────────────────────────────────────────

  const equipmentIconPressHandler = () => {
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        parent: getActiveWorkflowParent(), // work order or estimate workflow (WorkflowParent.js)
        sono: route.params.sono,
        custNo: route.params.custNo,
        customerName: route.params.customerName,
        work_order_workflow_id: effectiveWoWfId,
        workorder_step_id: item.workorder_step_id,
        type: 'Add',
        refreshnewEquipment: () => { },
      },
    });
  };

    const handleAddEquipment = async (item) => {
      await gateStepAction({
        specificStep: item,
        sono,
        assignmentId,
        onProceed: () => addEquipmentHandler(),
      });
    };

  const addEquipmentHandler = () => {
    SubNavigation({
      to: ADDEQUIPMENT,
      navigation: navigation,
      params: {
        parent: getActiveWorkflowParent(), // work order or estimate workflow (WorkflowParent.js)
        sono: route.params.sono,
        custNo: route.params.custNo,
        customerName: route.params.customerName,
        work_order_workflow_id: effectiveWoWfId,
        workorder_step_id: item.workorder_step_id,
        pageName: 'workflows',
        interfacenumber: route.params.interfacenumber,
        customerDesc: route.params.customerDesc,
        type: 'Add',
        assignmentId: assignmentId,
        refreshnewEquipment: () => { },
      },
    });
  };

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

  const equipmentUpdate = useCallback(async (equipId, woWfId) => {

    const freshStep = useWorkflowDataStore.getState().stepsById[item.workorder_step_id] || item;
    const workflowSteps = { ...freshStep, step_complete: 0 };
    await updateStepComplete(workflowSteps?.workorder_step_id, true);
    deleteWfEquipFun(equipId, woWfId, sono);
    await completeStepLevel(workflowSteps);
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

  return (
    <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
      <StepNameIconsHeader
        item={item}
        sono={sono}
        assignmentId={assignmentId}
        IconComponent={EquipmentIcon}
        iconSize={25}
        handleCheckbox={handleCheckbox}
        onOpenAttachPicker={handleOpenAttachPicker}
      />
{expanded && <>
      <StepInstruction item={item} />

      <View style={WorkFlowStyles.textInptStyle}>
        <View style={WorkFlowStyles.searchandtextView} />
      </View>
</>}
      <RenderNoteComponent
        completeStepLevel={completeStepLevel}
        item={item}
        route={route}
        sono={sono}
      />
{expanded && <>
      <View style={WorkFlowStyles.scanView}>
        <Text style={[WorkflowLatestStyles.instructionStyle(fontSize)]}>
          Content :
        </Text>
        {(EquipmentSection?.Equipments?.length > 0 && EquipmentSection?.Equipments[0]?.equipment_id) ? (
          <View style={WorkFlowStyles.addedEquipCard}>
            {EquipmentSection?.Equipments?.map((item, eindex) => (
              <EquipmentCard
                key={eindex}
                item={item}
                navigation={navigation}
                route={route}
                equipmentUpdate={equipmentUpdate}
                referencetype={'workflows'}
                work_order_workflow_id={effectiveWoWfId}
                deleteProp={equipmentDeleteProp.workflow}
                sono={sono}
                assignmentId={assignmentId}
              />
            ))}
            <View style={{marginBottom:8}}></View>
          </View>
        ) : (
          <View style={WorkFlowStyles.reconizeFromCamView}>
            {/* Painted like web's buttons (ThemedPressable; the face is the box). */}
            <ThemedPressable
              paintFace
              testID={workflows_test_ids.workflow_step_add_equipment(item?.workorder_step_id)}
              accessible={true}
              accessibilityLabel={workflows_test_ids.workflow_step_add_equipment(item?.workorder_step_id)}
              onPress={() => handleAddEquipment(item)}
              disabled={statusData?.complete_status == 1}
              style={styles.mb1}>
              {/* <View style={WorkFlowStyles.galleryView}> */}
              <ButtonFace style={WorkFlowStyles.galleryView}>

                {/* <Text style={styles.eqptTxt}> */}
                <ButtonLabel style={styles.eqptTxt}>
                  {rt('Add Equipment')}
                </ButtonLabel>
                  <Icon
                  name={'add'}
                  size={theme.iconSize.sm}
                  style={styles.ml3}
                />
              </ButtonFace>
              {/* </View> */}
            </ThemedPressable>
          </View>
        )}
      </View>
</>}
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

export default React.memo(WorkFlowCreateEquipmentComponent);

const styles = StyleSheet.create({
  ml3: { marginLeft: 3 },
  mb1: { marginBottom: 1 },
    eqptTxt: {
    color: 'black',
    letterSpacing: 0.5,
    fontSize: theme.fontSize.sm,
  },
});