import React, { memo, useState } from "react";
import { View, Pressable, Image, Text, StyleSheet } from "react-native";
import { workflows_test_ids } from "../../../../../utils/AutomationTestId";
import WoStatusUpdateModal2 from "../../../WorkFlowModals/WoStatusUpdateModal2";
import { useFontSize } from "../../../../../components/FontSizeContext";
import { WorkFlowStyles } from "../../../WorkFlowStyles";
import { ORIGINALWOMASTERFIELDS, Status } from "../../../../../utils/constants";
import { FlexProps, scaleIconBox } from "../../../../../utils/Values";
import { theme } from "../../../../../theme";
import { useTabData } from "../../../../../navigation/CreateTopTabContext/TabDataContext";
import useLabourStore from "../../../../../components/TopDetailLabour/LabourStore";
import useWorkOrderDetailsStore from "../../../../workorderdetails/WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore";
import { useWalkthroughTarget } from "../../../../../components/organisms/walkthrough/walkthroughRegistry";
import { WORKFLOWS_TOUR_ID } from "../../../WorkFlowWalkthrough";

function WorkflowFooterSection({
  workflows,
  navigation,
  sono,
  assignmentId,
  isReadOnly,
  onReadOnlyPress,
}) {
    const { fontSize, iconSize } = useFontSize();
    const showHideFields = useWorkOrderDetailsStore(state => state.showHideFields);
    const statusData = useLabourStore(state => state.statusData);
    const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] = useState(false);
    const statusTourRef = useWalkthroughTarget(WORKFLOWS_TOUR_ID, 'statusFooter');
    if (!workflows || workflows.length === 0) return null;
    const statusPreference =
              showHideFields?.find(item => item?.master_field == ORIGINALWOMASTERFIELDS.WOSTATUS);
    const isCompleted = statusData?.complete_status == 1;
    const isDisabled = isCompleted || isReadOnly;

  return (
    <>
    {statusPreference?.view &&
    <View
      pointerEvents={isDisabled ? Status.NONE : Status.AUTO}
      style={{opacity: isCompleted ? 0.5 : 1}}
    >
      <View style={WorkFlowStyles.cmpltBtnMainView}>
        <View style={WorkFlowStyles.cmpltBtnSubView}>
          <Pressable
            ref={statusTourRef}
            testID={workflows_test_ids.workflow_update_work_order_status}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_update_work_order_status}
            onPress={() =>
              setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
            }
            style={styles.flexIconRow}
          >

            <Text style={[WorkFlowStyles.dropdownStatusTxt(fontSize), styles.label]}>
              Update Work Order Status
            </Text>

              <Image
              source={require("../../../../../assets/Images/UnFilledDoc.png")}
              style={styles.UnFilledDoc(iconSize)}
            />
          </Pressable>
        </View>
      </View>

      <View style={WorkFlowStyles.bottomView} />
    </View>
    }
    {isReadOnly && statusPreference?.view && (
      <Pressable
        testID={workflows_test_ids.workflow_footer_readonly_overlay}
        accessible={true}
        accessibilityLabel={workflows_test_ids.workflow_footer_readonly_overlay}
        style={StyleSheet.absoluteFillObject}
        onPress={onReadOnlyPress}
      />
    )}
     {workFlowStatusModalVisible && (
          <WoStatusUpdateModal2
            modalVisible={workFlowStatusModalVisible}
            handleModal={() =>
              setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
            }
            navigation={navigation}
            sono={sono}
            assignmentId={assignmentId}
            status={statusData.status}
          />
        )}</>
  );
}

export default memo(WorkflowFooterSection);

const styles = StyleSheet.create({
  UnFilledDoc: iconSize => ({
    height: scaleIconBox(17),
    width: scaleIconBox(13),
    marginLeft: 8,
    marginRight: 5,
    resizeMode: 'contain',
  }),
  // Fills the button so the whole padded area is tappable, and carries the
  // horizontal padding that gives the label consistent breathing room.
  flexIconRow: {
    // flex: 1,
    flexShrink: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.control.paddingX,
    paddingVertical: theme.spacing.xs,
  },
  // Wraps centred beside the icon when the text is large, instead of running
  // to the button's edges with "Status" stranded on the left.
  label: {
    flexShrink: 1,
    textAlign: 'center',
  },
});