import React, { memo, useState } from "react";
import { View, Pressable, Image, Text, StyleSheet } from "react-native";
import { workflows_test_ids } from "../../../../../utils/AutomationTestId";
import WoStatusUpdateModal2 from "../../../WorkFlowModals/WoStatusUpdateModal2";
import { useFontSize } from "../../../../../components/FontSizeContext";
import { WorkFlowStyles } from "../../../WorkFlowStyles";
import { ORIGINALWOMASTERFIELDS, Status } from "../../../../../utils/constants";
import { FlexProps, increaseIconSize } from "../../../../../utils/Values";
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
            testID={workflows_test_ids.workflow_update_work_order_status}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_update_work_order_status}
            onPress={() =>
              setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
            }
            style={styles.flexIconRow}
          >

            <Text style={WorkFlowStyles.dropdownStatusTxt(fontSize)}>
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
      <Pressable style={StyleSheet.absoluteFillObject} onPress={onReadOnlyPress} />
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
    height: increaseIconSize(17, iconSize),
    width: increaseIconSize(13, iconSize),
    marginLeft: 8,
    marginRight: 5,
    resizeMode: 'contain',
  }),
flexIconRow:{flexDirection: FlexProps.DIRECTIONROW,padding:5,justifyContent:'center',alignItems:'center'},
});