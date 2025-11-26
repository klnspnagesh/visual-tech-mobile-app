import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import React, { useCallback, useState } from 'react'
import { ADDEQUIPMENT, ContentTypes, CREATEEQUIPMENT } from '../../../../utils/constants'
import { WorkFlowStyles } from '../../WorkFlowStyles'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles'
import { SubNavigation } from '../../../../navigation/SubNavigation'
import EquipmentIcon from '../../../../assets/Images/equipment.svg';
import RenderStepNameView from './RenderStepNameView'
import RenderAttachmentIconButton from './RenderAttachmentIconButton'
import RenderNoteIconButton from './RenderNoteIconButton'
import CheckMarakIconComponent from './CheckMarakIconComponent'
import StepInstruction from './StepInstruction'
import RenderNoteComponent from './RenderNoteComponent'
import { equipmentDeleteProp, IconSizes, increaseIconSize } from '../../../../utils/Values'
import Icon from 'react-native-vector-icons/Ionicons';
import { useFontSize } from '../../../../components/FontSizeContext'
import EquipmentCard from '../../../equipment/components/EquipmentCard'
import { deleteWorkflowEquipFun } from '../../../equipment/workflows/workflowEquipUtils'
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext'
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments'
import useWorkflowStore from '../../WorkflowStore/stores/workflowStore'
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal'
import { itemValidation } from '../utils/workflowStepUtils'
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository'
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation'


const WorkFlowCreateEquipmentComponent = ({item,navigation, route,
    sono
}) => {

  const workflowsById = useWorkflowStore(state => state.workflowsById);
  const EquipmentSection = workflowsById[item.work_order_workflow_id] || [];
  const updateStep = useWorkflowStore(state => state.updateStep);
  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: []
  });
  const { setWorkOrderList } = useTabData();
  const { fontSize, iconSize } = useFontSize();
  const equipmentIconPressHandler = () => {
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        sono: route.params.sono,
        jobStatus: route.params.jobStatus,
        custNo: route.params.custNo,
        customerName: route.params.customerName,
        work_order_workflow_id: item.work_order_workflow_id,
        workorder_step_id: item.workorder_step_id,
        type: 'Add',
        refreshnewEquipment: () => { },
      },
    })
  }

  const addEquipmentHandler = () => {
    SubNavigation({
      to: ADDEQUIPMENT,
      navigation: navigation,
      params: {
        sono: route.params.sono,
        jobStatus: route.params.jobStatus,
        custNo: route.params.custNo,
        customerName: route.params.customerName,
        work_order_workflow_id:
          item.work_order_workflow_id,
        workorder_step_id: item.workorder_step_id,
        pageName: 'workflows',
        interfacenumber: route.params.interfacenumber,
        customerDesc: route.params.customerDesc,
        type: 'Add',
        refreshnewEquipment: () => { },
      },
    })
  }



  const handleCheckbox = useCallback(async (item) => {
    const AttachContentRules = [];

    // 1. Validation
    let valid_email = true;
    let valid_phoneNumber = true;

    const validationErrors = itemValidation(
      item,
      valid_email,
      valid_phoneNumber,
    );

    AttachContentRules.push(...validationErrors);

    if (validationErrors.length > 0) {
      setErrorModal({
        visible: true,
        message: AttachContentRules,
      });
      return;
    }

    // 2. Update clicked step
    const newStatus = item.step_complete == 1 ? 0 : 1;

    updateStep(item.workorder_step_id, { step_complete: newStatus });
    await updateStepComplete(item.workorder_step_id, !newStatus);

    const specificStep = {
      ...item,
      step_complete: newStatus
    };

    // 3. Use the shared helper
    await processWorkflowCompletion({
      specificStep,
      sono,
    });

  }, []);

  const completeStepLevel = useCallback(async specificStep => {
    try {
      updateStep(specificStep.workorder_step_id, specificStep);
      await updateStepComplete(specificStep?.workorder_step_id, true);
      await processWorkflowCompletion({
        specificStep,
        sono,
      });

    } catch (error) {
      console.error("Error in completeStepLevel:", error);
    }
  }, []);

  const equipmentUpdate = useCallback(async (equipId, woWfId) => {
    const updateWorkflowArray = useWorkflowStore.getState().updateWorkflowArray;

    updateWorkflowArray(
      woWfId,
      "Equipments",
      list => list.filter(eq => Number(eq.equipment_id) !== Number(equipId))
    );

    completeStepLevel({
      ...item,
      step_complete: 0,
    });

    if (typeof setWorkOrderList === 'function') {
      setWorkOrderList(prevList =>
        prevList.filter(equip => Number(equip.equipment_id) !== Number(equipId)),
      );
    }
  }, []);

    return (
              <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
                <View style={WorkFlowStyles.mainItemView}>
                  <View style={WorkflowLatestStyles.ImageNameView}>
                    <View style={WorkFlowStyles.titleSubView}>
                        <View>
                          <EquipmentIcon
                            width={25}
                            height={25}
                            style={styles.ml3}
                          />
                        </View>           
                        <RenderStepNameView
                      item={item}
                    />
                    
                    </View>
  
                    <View style={WorkFlowStyles.stepsIconsContainer}>
                    <RenderAttachmentIconButton
                        item={item}
                      />
                        <RenderNoteIconButton
                              item={item}
                              
                            />  
                       
                        <CheckMarakIconComponent
                            item={item}
                            section={EquipmentSection}
                            handleCheckbox={handleCheckbox}
                            />
                    </View>
                  </View>
                </View>
  
                  <StepInstruction item={item}/>

                <View style={WorkFlowStyles.textInptStyle}>
                  <View style={WorkFlowStyles.searchandtextView} />
                </View>
        <RenderNoteComponent
          completeStepLevel={completeStepLevel}
          item={item}
          route={route}
          sono={sono}
        />
  
                <View style={WorkFlowStyles.scanView}>
                  <Text
                    style={[WorkflowLatestStyles.instructionStyle(fontSize)]}>
                    Content :
                  </Text>
                  {EquipmentSection?.Equipments?.length > 0 ? (
                    <View style={WorkFlowStyles.addedEquipCard}>
                      {EquipmentSection?.Equipments?.map((item, eindex) => (
                        <EquipmentCard
                          key={eindex}
                          item={item}
                          navigation={navigation}
                          route={route}
                          equipmentUpdate={equipmentUpdate}
                          referencetype={'workflows'}
                          work_order_workflow_id={EquipmentSection?.work_order_workflow_id}
                          deleteProp={equipmentDeleteProp.workflow}
                        />
                      ))}
                    </View>
                  ) : (
                    <View>
                      <View style={WorkFlowStyles.reconizeFromCamView}>
                        <TouchableOpacity
                          onPress={addEquipmentHandler}
                          style={styles.mb1}>
                          <View style={WorkFlowStyles.galleryView}>
                            <Icon
                              name={'add'}
                              size={increaseIconSize(
                                IconSizes.VERYSMALL,
                                iconSize,
                              )}
                              style={WorkFlowStyles.manual}
                            />
                            <Text style={WorkFlowStyles.galleryText(fontSize)}>
                              Add Equipment
                            </Text>
                          </View>
                        </TouchableOpacity>

                      </View>
                    </View>
                  )}
                </View>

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
            )
}

export default React.memo(WorkFlowCreateEquipmentComponent)

const styles = StyleSheet.create({
    ml3: { marginLeft: 3 }, 
   mb1: { marginBottom: 1 }
}); 