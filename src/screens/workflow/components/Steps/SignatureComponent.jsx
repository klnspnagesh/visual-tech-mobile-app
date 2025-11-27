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
import useWorkflowStore from '../../WorkflowStore/stores/workflowStore';
import { itemValidation } from '../utils/workflowStepUtils';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';

const SignatureComponent = ({ item,
  route, sono, navigation, completeworkflowLevel
}) => {
  const { fontSize } = useFontSize();

  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: []
  });
  const updateStep = useWorkflowStore(state => state.updateStep);

  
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

            <SignatureIcon width={30} height={30} />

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
        completeworkflowLevel={completeworkflowLevel}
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

export default React.memo(SignatureComponent)