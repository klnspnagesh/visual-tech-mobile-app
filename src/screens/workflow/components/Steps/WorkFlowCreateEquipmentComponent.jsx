import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import React from 'react'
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


const WorkFlowCreateEquipmentComponent = ({item,navigation, route, completeStepLevel, replaceWorkflowStep,handleCheckbox, it,
    sono
}) => {
      const { setworkflows, setWorkOrderList,} = useTabData();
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
                              refreshnewEquipment: ()=>{},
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
                                refreshnewEquipment: ()=>{},
                              },
                            })
    }

    const equipmentUpdate = (equipId, woWfId) => {
                            deleteWorkflowEquipFun(
                              equipId,
                              woWfId,
                              setworkflows,
                              setWorkOrderList,
                            );
        };
    return (
              <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
                <View style={WorkFlowStyles.mainItemView}>
                  <View style={WorkflowLatestStyles.ImageNameView}>
                    <View style={WorkFlowStyles.titleSubView}>
                      <TouchableOpacity
                        onPress={equipmentIconPressHandler}>
                        <View>
                          <EquipmentIcon
                            width={25}
                            height={25}
                            style={styles.ml3}
                          />
                        </View>
                      </TouchableOpacity>
                  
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
                      <TouchableOpacity
                        onPress={() => handleCheckbox(item, it)}
                        activeOpacity={0.8}>
                       
                        <CheckMarakIconComponent
                            item={item}
                            handleCheckbox={handleCheckbox}
                            />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
  
                  <StepInstruction item={item}/>

                <View style={WorkFlowStyles.textInptStyle}>
                  <View style={WorkFlowStyles.searchandtextView} />
                </View>
                <RenderNoteComponent
                                         completeStepLevel={completeStepLevel}
                it={it}
                item={item}
                replaceWorkflowStep={replaceWorkflowStep}
                route={route}
                sono={sono}
                                        />
  
                <View style={WorkFlowStyles.scanView}>
                  <Text
                    style={[WorkflowLatestStyles.instructionStyle(fontSize)]}>
                    Content :
                  </Text>
                  {it?.Equipments.length > 0 ? (
                    <View style={WorkFlowStyles.addedEquipCard}>
                      {it?.Equipments?.map((item, eindex) => (
                        <EquipmentCard
                          key={eindex}
                          item={item}
                          navigation={navigation}
                          route={route}
                          equipmentUpdate={equipmentUpdate}
                          referencetype={'workflows'}
                          work_order_workflow_id={it?.work_order_workflow_id}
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
                                          it={it}
                                          item={item}
                                          replaceWorkflowStep={replaceWorkflowStep}
                              
                                          />
  
            
              </View>
            )
}

export default React.memo(WorkFlowCreateEquipmentComponent)

const styles = StyleSheet.create({
    ml3: { marginLeft: 3 }, 
   mb1: { marginBottom: 1 }
}); 