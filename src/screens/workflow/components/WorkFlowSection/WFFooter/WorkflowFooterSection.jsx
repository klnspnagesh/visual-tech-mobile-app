import React, { memo, useState } from "react";
import { View, Pressable, Image, Text, StyleSheet } from "react-native";
import { workflows_test_ids } from "../../../../../utils/AutomationTestId";
import WoStatusUpdateModal2 from "../../../WorkFlowModals/WoStatusUpdateModal2";
import { useFontSize } from "../../../../../components/FontSizeContext";
import { WorkFlowStyles } from "../../../WorkFlowStyles";
import { ORIGINALWOMASTERFIELDS, Status } from "../../../../../utils/constants";
import { FlexProps, scaleIconBox } from "../../../../../utils/Values";
import { theme, Surface, buttonPaint, useThemeColors } from "../../../../../theme";
import { useTabData } from "../../../../../navigation/CreateTopTabContext/TabDataContext";
import useLabourStore from "../../../../../components/TopDetailLabour/LabourStore";
import useWorkOrderDetailsStore from "../../../../workorderdetails/WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore";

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
    // Painted like web's buttons (theme/themeColors buttonPaint). The bordered
    // box is the View around the Pressable, so the pressed state is tracked
    // here to repaint that box too.
    const themeColors = useThemeColors();
    const [pressed, setPressed] = useState(false);
    const paint = buttonPaint(themeColors, pressed);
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
        <View
          style={[
            WorkFlowStyles.cmpltBtnSubView,
            // The border takes the fill too, so no grey outline rings it.
            { backgroundColor: paint.fill, borderColor: paint.fill },
          ]}
        >
          <Pressable
            testID={workflows_test_ids.workflow_update_work_order_status}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_update_work_order_status}
            onPress={() =>
              setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
            }
            onPressIn={() => setPressed(true)}
            onPressOut={() => setPressed(false)}
            style={styles.flexIconRow}
          >
            <Surface color={paint.fill}>
            <Text
              style={[
                WorkFlowStyles.dropdownStatusTxt(fontSize),
                styles.label,
                { color: paint.text },
              ]}
            >
              Update Work Order Status
            </Text>

              <Image
              source={require("../../../../../assets/Images/UnFilledDoc.png")}
              // The doc icon is a black PNG; tint it to the label colour.
              style={[styles.UnFilledDoc(iconSize), { tintColor: paint.text }]}
            />
            </Surface>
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