import { View } from 'react-native'
import React, { useCallback, useState } from 'react'
import { ContentTypes } from '../../../../utils/constants'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles'
import { WorkFlowStyles } from '../../WorkFlowStyles'
import { IconNames, IconSizes, increaseIconSize } from '../../../../utils/Values'
import Icon from 'react-native-vector-icons/Ionicons';
import RenderStepNameView from './RenderStepNameView'
import RenderAttachmentIconButton from './RenderAttachmentIconButton'
import RenderNoteIconButton from './RenderNoteIconButton'
import CheckMarakIconComponent from './CheckMarakIconComponent'
import StepInstruction from './StepInstruction'
import RenderNoteComponent from './RenderNoteComponent'
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments'
import { useFontSize } from '../../../../components/FontSizeContext'
import Checkbox from '../../../../assets/Images/CheckboxStep.svg';
import { itemValidation } from '../utils/workflowStepUtils'
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal'
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository'
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation'
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore'

const CheckBoxTypeComponent = ({ item, route, sono, navigation
}) => {
  const updateStep = useWorkflowDataStore(state => state.updateStep);
    const [errorModal, setErrorModal] = useState({
      visible: false,
      message: []
    });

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
  
        } catch (error) {
          console.error("Error in completeStepLevel:", error);
        }
      }, []);

  return (
    <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
      <View style={WorkFlowStyles.mainItemView}>
        <View style={WorkflowLatestStyles.ImageNameView}>
          <View style={WorkFlowStyles.titleSubView}>
            {/* <Icon
              name={IconNames.CHECKMARK}
              size={increaseIconSize(IconSizes.LARGE, iconSize)}
              style={WorkFlowStyles.titleAttachCheckImgView(iconSize)}
            /> */}
            <View style={{padding:3}} >
                      <Checkbox width={25} height={25} />
            </View>
    

            <RenderStepNameView item={item} />

          </View>

          <View style={WorkFlowStyles.stepsIconsContainer}>
            <RenderAttachmentIconButton item={item} />
            <RenderNoteIconButton item={item}  />
            <CheckMarakIconComponent
              item={item}
              handleCheckbox={handleCheckbox}
            />
          </View>
        </View>
      </View>

      <StepInstruction item={item} />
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

export default React.memo(CheckBoxTypeComponent)