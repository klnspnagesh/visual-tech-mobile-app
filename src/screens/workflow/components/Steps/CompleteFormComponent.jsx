import { View, Text, Pressable, StyleSheet } from 'react-native'
import React, { useCallback, useState } from 'react'
import { ContentTypes, notesTagsTypes } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import FormIcon from '../../../../assets/Images/Form.svg';
import RenderStepNameView from './RenderStepNameView';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import StepInstruction from './StepInstruction';
import Colors from '../../../../utils/Colors';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import { useFontSize } from '../../../../components/FontSizeContext';
import ViewFormButtonComponent from './ViewFormButtonComponent';
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation';
import { itemValidation } from '../utils/workflowStepUtils';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import StepNameIconsHeader from './StepNameIconsHeader';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';

const CompleteFormComponent = ({ item, route, sono,
    navigation, assignmentId
}) => {
    const { fontSize } = useFontSize();
    const expanded = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);

    // ── New store selectors for attach picker ─────────────────────────────────
    const openAttachNoteModal  = useWorkflowUIStore(s => s.openAttachNoteModal);
    const openCameraModal      = useWorkflowUIStore(s => s.openCameraModal);
    const openVideoModal       = useWorkflowUIStore(s => s.openVideoModal);
    const closeAttachNoteModal = useWorkflowUIStore(s => s.closeAttachNoteModal);
    // ─────────────────────────────────────────────────────────────────────────

    item = {
        ...item,
        attachment_list: item?.attachment_list?.length > 0
            ? [
                ...item?.attachment_list.reduce((map, item) => {
                    const key = item?.attachment_id;
                    if (!map.has(key)) {
                        map.set(key, item);
                    }
                    return map;
                }, new Map()).values()
            ]
            : []
    };

    const updateStep = useWorkflowDataStore(state => state.updateStep);
    const [errorModal, setErrorModal] = useState({
        visible: false,
        message: []
    });

    const handleCheckbox = useCallback(async (item) => {
        const AttachContentRules = [];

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

        const newStatus = item.step_complete == 1 ? 0 : 1;

        updateStep(item.workorder_step_id, { step_complete: newStatus });
        await updateStepComplete(item.workorder_step_id, !newStatus);

        const specificStep = {
            ...item,
            step_complete: newStatus
        };

        await processWorkflowCompletion({
            specificStep,
            sono,
            assignmentId
        });

    }, []);

    const completeStepLevel = useCallback(async specificStep => {
        try {
            updateStep(specificStep.workorder_step_id, specificStep);
            await processWorkflowCompletion({
                specificStep,
                sono,
                assignmentId
            });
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
        <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
            <StepNameIconsHeader
                item={item}
                IconComponent={FormIcon}
                iconSize={30}
                handleCheckbox={handleCheckbox}
                onOpenAttachPicker={handleOpenAttachPicker}
            />
{expanded && <>
            <StepInstruction item={item} />

            <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                    Content :
                </Text>
            </View>

            <ViewFormButtonComponent
                item={item}
                sono={sono}
                completeStepLevel={completeStepLevel}
                isCompleteFormComponent={true}
                interfacenumber={route?.params?.interfacenumber}
                navigation={navigation}
                assignmentId={assignmentId}
            />

</>}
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

export default React.memo(CompleteFormComponent);

const styles = StyleSheet.create({
    signatureLoadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,
    },
    singnatureLoadingInnerView: {
        flex: 1,
        height: 30,
        width: 100,
        backgroundColor: '#E9EBEC',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 6,
    },
    viewFormBtnContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,
    },
    viewFormBtnContainerInnerView: {
        flex: 1,
        flexDirection: 'row',
        height: 30,
        width: 120,
        backgroundColor: Colors.bgColor,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 6,
        borderColor: Colors.gray4,
        borderWidth: 1,
    },
    viewFormTxt: {
        color: 'black',
        letterSpacing: 0.5,
        fontSize: 14,
    },
    eyeIcon: { marginLeft: 5, alignSelf: 'center' },
});