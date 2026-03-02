import { View, Text } from 'react-native'
import React, { useCallback, useState } from 'react'
import { ContentTypes } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import SignatureIcon from '../../../../assets/Images/SignatureStep.svg';
import RenderStepNameView from './RenderStepNameView';
import RenderAttachmentIconButton from './RenderAttachmentIconButton';
import RenderNoteIconButton from './RenderNoteIconButton';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import StepInstruction from './StepInstruction';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import ViewFormButtonComponent from './ViewFormButtonComponent';
import { useFontSize } from '../../../../components/FontSizeContext';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import { itemValidation } from '../utils/workflowStepUtils';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import StepNameIconsHeader from './StepNameIconsHeader';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';

const SignatureComponent = ({ item,
  route, sono, navigation, assignmentId
}) => {
  const { fontSize } = useFontSize();
 const expanded = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);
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
    const specificStep = {
      ...item,
      step_complete: newStatus
    };

    updateStep(item.workorder_step_id, specificStep);
    await updateStepComplete(item.workorder_step_id, !newStatus);



    // 3. Use the shared helper
    await processWorkflowCompletion({
      specificStep,
      sono,
      assignmentId,
    });

  }, []);


  const completeStepLevel = useCallback(async specificStep => {
    try {
      updateStep(specificStep.workorder_step_id, specificStep);

      await processWorkflowCompletion({
        specificStep,
        sono,
        assignmentId,
      });

    } catch (error) {
      console.error("Error in completeStepLevel:", error);
    }
  }, []);


  return (
    <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
      <StepNameIconsHeader
        item={item}
        IconComponent={SignatureIcon}
        iconSize={30}
        handleCheckbox={handleCheckbox}
      />
       {!expanded && 
                  <View>
      <StepInstruction item={item} />
      <View>
        <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
          Content :
        </Text>
      </View>

      <ViewFormButtonComponent
        interfacenumber={route?.params?.interfacenumber}
        navigation={navigation}
        item={item}
        sono={sono}
        completeStepLevel={completeStepLevel}
        isCompleteFormComponent={false}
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
      </View>}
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

export default React.memo(SignatureComponent)