import { View, Text, Image } from 'react-native'
import React, { useCallback } from 'react'
import { ContentTypes, notesTagsTypes } from '../../../../utils/constants'
import { WorkFlowStyles } from '../../WorkFlowStyles'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles'
import { useFontSize } from '../../../../components/FontSizeContext'
import RenderStepNameView from './RenderStepNameView'
import RenderAttachmentIconButton from './RenderAttachmentIconButton'
import RenderNoteIconButton from './RenderNoteIconButton'
import CheckMarakIconComponent from './CheckMarakIconComponent'
import StepInstruction from './StepInstruction'
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore'
import { MathTruncHandler } from '../../../../components/MathTruncHandler'

const TableComponent = ({ item, handleCheckbox, navigation, route, sono, completeStepLevel }) => {
    const { fontSize, iconSize } = useFontSize();
    const expanded = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);

    // ── New store selectors for attach picker ─────────────────────────────────
    const openAttachNoteModal  = useWorkflowUIStore(s => s.openAttachNoteModal);
    const openCameraModal      = useWorkflowUIStore(s => s.openCameraModal);
    const openVideoModal       = useWorkflowUIStore(s => s.openVideoModal);
    const closeAttachNoteModal = useWorkflowUIStore(s => s.closeAttachNoteModal);
    // ─────────────────────────────────────────────────────────────────────────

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
            <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                    <View style={WorkFlowStyles.titleSubView}>
                        <Image
                            source={require('../../../../assets/Images/Table_light.png')}
                            style={WorkFlowStyles.titleAttachImgView(iconSize)}
                        />
                        <RenderStepNameView item={item} />
                    </View>

                    <View style={WorkFlowStyles.stepsIconsContainer}>
                        <RenderAttachmentIconButton
                            item={item}
                            onOpenAttachPicker={handleOpenAttachPicker}
                        />
                        <RenderNoteIconButton item={item} />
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

            <RenderWorkFlowAttachments
                navigation={navigation}
                route={route}
                sono={sono}
                completeStepLevel={completeStepLevel}
                item={item}
            />

            <RenderNotesSection />
        </View>
    );
};

export default React.memo(TableComponent);