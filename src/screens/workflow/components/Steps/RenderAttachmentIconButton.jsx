import React, { useCallback } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { ContentTypes } from "../../../../utils/constants";
import { increaseIconSize } from "../../../../utils/Values";
import GalleryIcon from '../../../../assets/Images/ImageGallery.svg';
import GalleryAddIcon from '../../../../assets/Images/GalleryAdd.svg';
import ReqGalleryAddIcon from '../../../../assets/Images/ReqGallery.svg';
import Colors from "../../../../utils/Colors";
import { useFontSize } from "../../../../components/FontSizeContext";
import useWorkflowUIStore from "../../WorkflowStore/stores/WorkflowUIStore";

const RenderAttachmentIconButton = ({ item }) => {
    const { iconSize } = useFontSize();
    const openAttachNoteModal = useWorkflowUIStore(state => state.openAttachNoteModal);
const toggleStep = useWorkflowUIStore(state => state.toggleStep);
    const hasAttachments = item?.attachment_list?.length > 0;
    const choiceId = item?.choice_result
    const matchedChoice = item?.step_choice.find((item) => item.choice_id === choiceId)
    const isRequired = item?.type === ContentTypes.CONTENT_TYPE ? item?.step_required :
        (item?.type === ContentTypes.YESNO || item?.type === ContentTypes.MULTIPLECHOICE) ? matchedChoice?.image_required ?? item?.image_required : item?.image_required;

    const Icon = hasAttachments ? GalleryIcon : isRequired ? ReqGalleryAddIcon : GalleryAddIcon;
    const iconSizeValue = increaseIconSize(24, iconSize);
    const handleAttachments = useCallback(() => {       
    openAttachNoteModal("attachment", item.workorder_step_id);
    //  toggleStep(item.workorder_step_id)
    }, [item.workorder_step_id]);
    return (
        <View style={styles.atachmentContainer(hasAttachments)}>
            <Pressable onPress={handleAttachments}  
              accessible={true}
              accessibilityLabel={`attachment-${Number(isRequired)}-${Number(hasAttachments)}`} // attachment-0-0, attachment-1-0, attachment-0-1, attachment-1-1
              hitSlop={styles.hitSlopStyleAttachment}>
                <View
                    style={styles.marginRight3}
                >
                    <Icon
                        width={iconSizeValue}
                        height={iconSizeValue}
                    />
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
                height: 24,
                width: 24,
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
    hitSlopStyleAttachment: {top: 10, bottom: 10, left: 10, right: 0}
})