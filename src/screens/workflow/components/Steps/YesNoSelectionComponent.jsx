import React, { useCallback, useMemo, useRef, useState } from 'react';
import { View, Text, FlatList, SectionList, TouchableOpacity, } from 'react-native';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import RenderStepNameView from './RenderStepNameView';
import { ContentTypes, yesornodummydata } from '../../../../utils/constants';
import YesNofill from '../../../../assets/Images/YesNofill';
import RenderAttachmentIconButton from './RenderAttachmentIconButton';
import RenderNoteIconButton from './RenderNoteIconButton';
import { useFontSize } from '../../../../components/FontSizeContext';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import StepInstruction from './StepInstruction';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import RadioFormComponent from './RadioFormComponent';
import RenderNoteComponent from './RenderNoteComponent';
import WorkFlowSteps from '../../WorkFlowSteps';
import Colors from '../../../../utils/Colors';
import { itemValidation } from '../utils/workflowStepUtils';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import useWorkflowStore from '../../WorkflowStore/stores/workflowStore';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import RemoveYesNoWorkFlows from '../../WorkFlowModals/RemoveYesNoWorkFlows';
import YesOrNoModal from '../../WorkFlowModals/YesOrNoModal';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';

const YesNoSelectionComponent = ({ item, 
    navigation,
    route,
    sono,
    // completeStepLevel,
})=>{
  const [collapsed, setCollapsed] = useState(false);
  const {fontSize} = useFontSize();
  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: []
  });

  const { removeWorkflowModalData, yesOrNoModalData } = useTabData();

const updateStep = useWorkflowStore(state => state.updateStep);



  const getReadableRandomColor = () => {
    const hue = Math.floor(Math.random() * 360);     // full color wheel
    const saturation = Math.floor(40 + Math.random() * 60); // 40–100%
    const lightness = Math.floor(30 + Math.random() * 50);  // 30–80%
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  };

  const onHeaderPress = () => {
    if (item?.children?.length > 0) setCollapsed(prev => !prev);
    // else you could trigger other behavior for header press here
  };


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

      await processWorkflowCompletion({
        specificStep,
        sono,
      });

    } catch (error) {
      console.error("Error in completeStepLevel:", error);
    }
  }, []);

        
  return (
          <View style={[
            item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView,
            // {borderColor: borderColor}
            ]}>
              <TouchableOpacity
              // activeOpacity={0.8}
              onPress={onHeaderPress}
              disabled={item?.children?.length <= 0}
              >
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <YesNofill width={30} height={30} />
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
                    handleCheckbox={handleCheckbox}
                    />
                  </View>
                </View>
              </View>
              </TouchableOpacity>
          <StepInstruction item={item}/>

              <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                  Content :
                </Text>
              </View>

      <RadioFormComponent
        isMultiForm={false}
        item={item}
        completeStepLevel={completeStepLevel}
        sono={sono}
      />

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
        completeStepLevel={completeStepLevel}
        item={item}
      />
      {removeWorkflowModalData.isOpen && (<RemoveYesNoWorkFlows />)}
      {yesOrNoModalData.isOpen && (<YesOrNoModal />)}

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

export default React.memo(YesNoSelectionComponent);