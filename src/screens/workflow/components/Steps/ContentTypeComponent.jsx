import { View, Text, StyleSheet, Platform } from 'react-native'
import React, { useCallback, useState } from 'react'
import { WorkFlowStyles } from '../../WorkFlowStyles'
import { ContentTypes, notesTagsTypes } from '../../../../utils/constants'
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
import StepNameIconsHeader from './StepNameIconsHeader'
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore'
import { MathTruncHandler } from '../../../../components/MathTruncHandler'

const ContentTypeComponent = ({ item, sono, route, navigation, assignmentId }) => {

    const updateStep = useWorkflowDataStore(state => state.updateStep);
    const expanded   = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);

    const openAttachNoteModal  = useWorkflowUIStore(s => s.openAttachNoteModal);
    const openCameraModal      = useWorkflowUIStore(s => s.openCameraModal);
    const openVideoModal       = useWorkflowUIStore(s => s.openVideoModal);
    const closeAttachNoteModal = useWorkflowUIStore(s => s.closeAttachNoteModal);

    const [errorModal, setErrorModal] = useState({
        visible: false,
        message: [],
    });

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

    // ── Reads registered callbacks from store — no duplicate processing ──────
    const handleOpenAttachPicker = useCallback(() => {
        const callbacks = useWorkflowUIStore.getState().stepCallbacks[item.workorder_step_id];
        if (!callbacks) return;

        openAttachNoteModal('attachment', item.workorder_step_id, {
            item,
            route,
            sono,
            reference_id:     MathTruncHandler(item?.workorder_step_id),
            reference_type:   notesTagsTypes.work_order_step,
            handleimgChange:  callbacks.handleimgChange,
            handleTakeaPhoto: callbacks.handleTakeaPhoto,
            handleTakeaVideo: callbacks.handleTakeaVideo,
        });
    }, [item, route, sono, openAttachNoteModal]);
    // ─────────────────────────────────────────────────────────────────────────

    return (
        <View style={
            item?.type === ContentTypes.CREATESERIES
                ? WorkflowLatestStyles.SubmainBorderView
                : WorkflowLatestStyles.mainBorderView
        }>
            <StepNameIconsHeader
                item={item}
                IconComponent={AttachContentIcon}
                iconSize={30}
                handleCheckbox={handleCheckbox}
                onOpenAttachPicker={handleOpenAttachPicker}
            />

            {expanded && <StepInstruction item={item} />}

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
    );
};

export default React.memo(ContentTypeComponent);

const styles = StyleSheet.create({
    marginTop5: { marginTop: 5 },
});