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
import useWorkflowStore from '../../WorkflowStore/stores/workflowStore';
import { updateStepComplete, workflowCmpltStatus } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { getWoFlowStepAndType } from '../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';

const MultipleChoiceComponent = ({item, sono,
    route,navigation
}) => {
  const { fontSize } = useFontSize()
  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: []
  });
  const updateStep = useWorkflowStore(state => state.updateStep);
  const updateWorkflow = useWorkflowStore(state => state.updateWorkflow);

  const handleCheckbox = useCallback(async (item, specificflow) => {
    const AttachContentRules = [];

    // ✅ Validate email and phone number if applicable
    let valid_email = true;
    let valid_phoneNumber = true;
    const workflowId = Number(item.work_order_workflow_id);

    const validationErrors = itemValidation(
      item,
      specificflow,
      valid_email,
      valid_phoneNumber,
    );
    AttachContentRules.push(...validationErrors);

    // ✅ Update UI once
    if (validationErrors.length > 0) {
      setErrorModal({
        visible: true,
        message: AttachContentRules
      });
    }
    // ✅ Workflow step handling
    if (!AttachContentRules.length) {
      const newStepComplete = item.step_complete == 1 ? 0 : 1;
      updateStep(item?.workorder_step_id, { step_complete: newStepComplete });
      await updateStepComplete(item?.workorder_step_id, !newStepComplete);

      if (newStepComplete === 0) {
        return
      }

      let WFStepData = await getWoFlowStepAndType(sono, workflowId);


      for (const series of WFStepData) {
        const parentComplete = areAllStepsCompleted(series.children);
        if (series.step_complete !== parentComplete) {
          const newCompleteValue = parentComplete ? 1 : 0;
          series.step_complete = newCompleteValue; // Update in-memory too!

          updateStep(series.workorder_step_id, {
            step_complete: newCompleteValue,
          });
          updateStepComplete(series.workorder_step_id, parentComplete);
        }
      }
      const workflowCompleteStatus = areAllStepsCompleted(WFStepData);


      updateWorkflow(workflowId, {
        workflow_complete: workflowCompleteStatus,
      });

      workflowCmpltStatus(workflowId, workflowCompleteStatus);
    }
  }, [item])

  const completeStepLevel = async specificStep => {
    try {
      const workflowId = Number(specificStep.work_order_workflow_id);
      const stepId = Number(specificStep.workorder_step_id);

      // Update the individual step that was just completed
      updateStep(stepId, specificStep);

      if(specificStep.step_complete === 0){
        return;
      }

      let WFStepData = await getWoFlowStepAndType(sono, workflowId);


      // 1. Update all parent (series) steps based on their children
      for (const series of WFStepData) {
        const parentComplete = areAllStepsCompleted(series.children);
        if (series.step_complete !== parentComplete) {
          const newCompleteValue = parentComplete ? 1 : 0;
          series.step_complete = newCompleteValue; // Update in-memory too!

          await updateStep(series.workorder_step_id, {
            step_complete: newCompleteValue,
          });
          await updateStepComplete(series.workorder_step_id, parentComplete);
        }
      }

      const workflowCompleteStatus = areAllStepsCompleted(WFStepData);

      await updateWorkflow(workflowId, {
        workflow_complete: workflowCompleteStatus,
      });

      await workflowCmpltStatus(workflowId, workflowCompleteStatus);

    } catch (error) {
      console.error('Error in completeStepLevel:', error);
      throw error; // Consider rethrowing or proper handling
    }
  };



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