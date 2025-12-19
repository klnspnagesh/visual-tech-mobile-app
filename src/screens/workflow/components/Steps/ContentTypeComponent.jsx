import { View, Text, StyleSheet } from 'react-native'
import React, { useCallback, useState } from 'react'
import { WorkFlowStyles } from '../../WorkFlowStyles'
import { ContentTypes } from '../../../../utils/constants'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles'
import AttachContentIcon from '../../../../assets/Images/AttachContent.svg';
import RenderStepNameView from './RenderStepNameView'
import RenderAttachmentIconButton from './RenderAttachmentIconButton'
import RenderNoteIconButton from './RenderNoteIconButton'
import CheckMarakIconComponent from './CheckMarakIconComponent'
import StepInstruction from './StepInstruction'
import RenderNoteComponent from './RenderNoteComponent'
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments'
import { itemValidation } from '../utils/workflowStepUtils'
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository'
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation'
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal'
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore'


const ContentTypeComponent = ({ item, sono, route, navigation,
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

            await processWorkflowCompletion({
                specificStep,
                sono,
            });

        } catch (error) {
            console.error("Error in completeStepLevel:", error);
        }
    }, []);


    return (<View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
        <View style={WorkFlowStyles.mainItemView}>
            <View style={WorkflowLatestStyles.ImageNameView}>
                <View style={WorkFlowStyles.titleSubView}>
                    <AttachContentIcon
                        width={30}
                        height={30}
                        style={styles.marginTop5}
                    />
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
                        handleCheckbox={handleCheckbox}
                        item={item}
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

    </View>)
}

export default React.memo(ContentTypeComponent)


const styles = StyleSheet.create({
    marginTop5: { marginTop: 5 },
})