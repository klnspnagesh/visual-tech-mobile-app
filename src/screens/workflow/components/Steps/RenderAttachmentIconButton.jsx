import React, { useCallback } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { ContentTypes } from "../../../../utils/constants";
import GalleryIcon from '../../../../assets/Images/ImageGallery.svg';
import GalleryAddIcon from '../../../../assets/Images/GalleryAdd.svg';
import ReqGalleryAddIcon from '../../../../assets/Images/ReqGallery.svg';
import Colors from "../../../../utils/Colors";
import useWorkflowUIStore from "../../WorkflowStore/stores/WorkflowUIStore";
import { gateStepAction } from "../utils/CompletionUtils/wfCompleteEvaluation";
import { workflows_test_ids } from "../../../../utils/AutomationTestId";
import { getRolePermission } from "../../../../utils/rolePermissions";
import { workflowPermission } from '../../WorkflowParent';
import { useFontSize } from "../../../../components/FontSizeContext";
import { scaleIconBox } from "../../../../utils/Values";

const RenderAttachmentIconButton = ({ item, sono, assignmentId, onOpenAttachPicker }) => {
    // Re-renders on an icon-size change so the ring below is re-measured.
    useFontSize();
    const canViewWorkflowAttachments = getRolePermission(workflowPermission('attachments.view'));
    const canCreateWorkflowAttachments = getRolePermission(workflowPermission('attachments.create'));

    // Fallback to old behaviour for step components not yet updated
    const openAttachNoteModal = useWorkflowUIStore(state => state.openAttachNoteModal);

    const hasAttachments = item?.attachment_list?.length > 0;
    const choiceId = item?.choice_result;
    const matchedChoice = item?.step_choice.find((choice) => choice.choice_id === choiceId);
    const { type, step_required, image_required } = item;
    const isChoiceStep = type === ContentTypes.YESNO || type === ContentTypes.MULTIPLECHOICE;

    const isRequired =
        type === ContentTypes.CONTENT_TYPE
            ? step_required
            : isChoiceStep
            ? image_required || (matchedChoice?.image_required ?? image_required)
            : image_required;

    const Icon = hasAttachments ? GalleryIcon : isRequired ? ReqGalleryAddIcon : GalleryAddIcon;
    const iconSizeValue = 24;

    const handleAttachments = useCallback(async () => {
        if (hasAttachments ? !canViewWorkflowAttachments : !canCreateWorkflowAttachments) return;
        await gateStepAction({
            specificStep: item,
            sono,
            assignmentId,
            onProceed: async () => {
                if (onOpenAttachPicker) {
                    onOpenAttachPicker();
                } else {
                    openAttachNoteModal("attachment", item.workorder_step_id);
                }
            },
        });
    }, [onOpenAttachPicker, item.workorder_step_id, openAttachNoteModal, item, sono, assignmentId, hasAttachments, canViewWorkflowAttachments, canCreateWorkflowAttachments]);

    return (
        <View style={styles.atachmentContainer(hasAttachments)}>
            <Pressable
              testID={workflows_test_ids.workflow_step_attachment_icon(item?.workorder_step_id)}
              onPress={handleAttachments}
              accessible={true}
              accessibilityLabel={workflows_test_ids.workflow_step_attachment_icon(item?.workorder_step_id)}
              hitSlop={styles.hitSlopStyleAttachment}>
                <View style={styles.marginRight3}>
                    <Icon width={iconSizeValue} height={iconSizeValue} />
                </View>
            </Pressable>
        </View>
    );
};

export default React.memo(RenderAttachmentIconButton);

const styles = StyleSheet.create({
    atachmentContainer: (hasAttachments) => {
        if (hasAttachments) {
            return {
                marginTop: 2,
                // The .svg inside grows with the icon setting; the ring follows it.
                height: scaleIconBox(24),
                width: scaleIconBox(24),
                borderRadius: 12,
                borderColor: Colors.gray4,
                justifyContent: 'center',
                alignItems: 'center',
            }
        } else {
            return { marginTop: 2, }
        }
    },
    marginRight3: { marginRight: 3 },
    hitSlopStyleAttachment: { top: 10, bottom: 10, left: 10, right: 0 },
});