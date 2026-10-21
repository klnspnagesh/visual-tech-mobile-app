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
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments'
import RenderNoteComponent from './RenderNoteComponent'
import { workflowReferenceTypes } from '../../WorkflowParent';

const TableComponent = ({ item, navigation, route, sono, completeStepLevel, assignmentId }) => {
    const { fontSize, iconSize } = useFontSize();
    const openAttachNoteModal = useWorkflowUIStore(s => s.openAttachNoteModal);
    // ─────────────────────────────────────────────────────────────────────────
const expanded  = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);
    // ── Reads registered callbacks from store — no duplicate processing ──────
    const handleOpenAttachPicker = useCallback(() => {
        const callbacks = useWorkflowUIStore.getState().stepCallbacks[item.workorder_step_id];
        if (!callbacks) return;

        openAttachNoteModal('attachment', item.workorder_step_id, {
            item,
            route,
            sono,
            reference_id:     MathTruncHandler(item?.workorder_step_id),
            reference_type:   workflowReferenceTypes().step,
            handleimgChange:  callbacks.handleimgChange,
            handleTakeaPhoto: callbacks.handleTakeaPhoto,
            handleTakeaVideo: callbacks.handleTakeaVideo,
        });
    }, [item, route, sono, openAttachNoteModal]);

    const handleCheckbox = () => {
        
    }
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
                            sono={sono}
                            assignmentId={assignmentId}
                            onOpenAttachPicker={handleOpenAttachPicker}
                        />
                        <RenderNoteIconButton item={item} sono={sono} assignmentId={assignmentId} />
                        <CheckMarakIconComponent
                            item={item}
                            sono={sono} 
                            assignmentId={assignmentId}
                            handleCheckbox={handleCheckbox}
                        />
                    </View>
                </View>
            </View>
{expanded && <>
            <StepInstruction item={item} />

            <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                    Content :
                </Text>
            </View>
</>}
            <RenderNoteComponent
                item={item}
                route={route}
                sono={sono}
                completeStepLevel={completeStepLevel}
            />

            <RenderWorkFlowAttachments
                navigation={navigation}
                route={route}
                sono={sono}
                assignmentId={assignmentId}
                completeStepLevel={completeStepLevel}
                item={item}
            />

        </View>
    );
};

export default React.memo(TableComponent);