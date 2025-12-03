import { View, Text } from 'react-native'
import React, { useCallback, useState } from 'react'
import { ContentTypes } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import StatusListIcon from '../../../../assets/Images/StatusList.svg';
import RenderStepNameView from './RenderStepNameView';
import RenderAttachmentIconButton from './RenderAttachmentIconButton';
import RenderNoteIconButton from './RenderNoteIconButton';
import { useFontSize } from '../../../../components/FontSizeContext';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import StepInstruction from './StepInstruction';
import RadioFormComponent from './RadioFormComponent';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import { areAllStepsCompleted, itemValidation } from '../utils/workflowStepUtils';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import { updateStepComplete, workflowCmpltStatus } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { getWoFlowStepAndType } from '../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';

const MultipleChoiceComponent = ({item, sono,
    route,navigation
}) => {
  const { fontSize } = useFontSize()
  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: []
  });
  const updateStep = useWorkflowDataStore(state => state.updateStep);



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
            <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <StatusListIcon width={30} height={30} />
                   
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

             <StepInstruction item={item}/>

              <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                  Content :
                </Text>
              </View>



     <RadioFormComponent
       isMultiForm={true}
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

export default React.memo(MultipleChoiceComponent)