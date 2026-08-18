import React, { memo, useMemo, useCallback } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { ContentTypes } from "../../../../utils/constants";
import { WorkFlowStyles } from "../../WorkFlowStyles";
import { increaseIconSize } from "../../../../utils/Values";
import AnchorIcon from "../../../../assets/Images/RedPencil.svg";
import BlackIcon from "../../../../assets/Images/BlackPencil.svg";
import EditPencilIcon from "../../../../assets/Images/EditPencil.svg";
import { useFontSize } from "../../../../components/FontSizeContext";
import useWorkflowUIStore from "../../WorkflowStore/stores/WorkflowUIStore";
import { gateStepAction } from "../utils/CompletionUtils/wfCompleteEvaluation";
import { workflows_test_ids } from "../../../../utils/AutomationTestId";
import { getRolePermission } from "../../../../utils/rolePermissions";

const RenderNoteIconButton = ({ item, sono, assignmentId }) => {
  const { iconSize } = useFontSize();
  const canCreateStepNote = getRolePermission('workOrders.details.tabs.workflows.stepNotes.create');
  const openAttachNoteModal = useWorkflowUIStore(state => state.openAttachNoteModal);
   const expanded = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);
  // ✅ Memoize derived values so they only recompute when `item` changes
  const { hasNotes, isRequired, Icon, iconStyle, iconSizeValue } = useMemo(() => {
    const choiceId = item?.choice_result;
    const matchedChoice = item?.step_choice?.find(
      (choice) => choice.choice_id === choiceId
    );

    const isRequiredCheck =
      // item?.step_required ?
         item?.type === ContentTypes.YESNO || item?.type === ContentTypes.MULTIPLECHOICE
          ? item?.note_required ? item?.note_required : matchedChoice?.note_required ?? item?.note_required
          : item?.note_required;
        // : item?.note_required;
        
    const hasNotesCheck = item?.notes?.workorder_workflow_step_notes?.length > 0;

    const SelectedIcon = hasNotesCheck
      ? EditPencilIcon
      : isRequiredCheck
      ? AnchorIcon
      : BlackIcon;

    const computedIconStyle = hasNotesCheck
      ? WorkFlowStyles.editimgstyle(iconSize)
      : WorkFlowStyles.pencilImgstyle(iconSize);

    const computedIconSize = increaseIconSize(24, iconSize);

    return {
      hasNotes: hasNotesCheck,
      isRequired: isRequiredCheck,
      Icon: SelectedIcon,
      iconStyle: computedIconStyle,
      iconSizeValue: computedIconSize,
    };
  }, [item, iconSize]);

  // ✅ Stable handler
  const handleNote = useCallback(async () => {
    if (!hasNotes && !canCreateStepNote) return;
    const noteCallbacks = useWorkflowUIStore.getState().noteStepCallbacks[item.workorder_step_id];

    await gateStepAction({
      specificStep: item,
      sono,
      assignmentId,
      onProceed: async () => {
        if (noteCallbacks?.openNoteModal) {
          noteCallbacks.openNoteModal();
        } else {
          openAttachNoteModal('note', item.workorder_step_id);
        }
      },
    });
  }, [item.workorder_step_id, item, sono, assignmentId, openAttachNoteModal, hasNotes, canCreateStepNote]);

  return (
    <View
      style={hasNotes ? WorkFlowStyles.editIconView2 : WorkFlowStyles.pencilView}
    >
      <Pressable
       testID={workflows_test_ids.workflow_step_note_icon(item?.workorder_step_id)}
       onPress={handleNote}
         accessible={true}
         accessibilityLabel={workflows_test_ids.workflow_step_note_icon(item?.workorder_step_id)}
         hitSlop={styles.hitSlopNoteStyle}>
        <View style={styles.mr2}>
          <Icon style={iconStyle} width={iconSizeValue} height={iconSizeValue} />
        </View>
      </Pressable>
    </View>
  );
};

export default memo(RenderNoteIconButton);

const styles = StyleSheet.create({
  mr2: {
    marginRight: 2,
  },
  hitSlopNoteStyle: {top: 10, bottom: 10, left: 5, right: 5}
});
