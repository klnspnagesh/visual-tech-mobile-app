import React, { memo, useState } from "react";
import { View, TouchableOpacity, Image, Text, StyleSheet } from "react-native";
import { WorkflowsTestIds } from "../../../../../utils/AutomationTestId";
import WoStatusUpdateModal2 from "../../../WorkFlowModals/WoStatusUpdateModal2";
import { useFontSize } from "../../../../../components/FontSizeContext";
import { WorkFlowStyles } from "../../../WorkFlowStyles";
import { Status } from "../../../../../utils/constants";
import { FlexProps, increaseIconSize } from "../../../../../utils/Values";

function WorkflowFooterSection({
  workflows,
  jobStatus,
  navigation,
  sono,
  handleWoStatusFun,
}) {
    const { fontSize, iconSize } = useFontSize();
    const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] = useState(false);
    if (!workflows || workflows.length === 0) return null;

    const isCompleted = jobStatus === Status.COMPLETED;

  return (
    <>     
    <View
      pointerEvents={isCompleted ? Status.NONE : Status.AUTO}
    >
      <View style={WorkFlowStyles.cmpltBtnMainView}>
        <View style={WorkFlowStyles.cmpltBtnSubView}>
          <TouchableOpacity
            testID={WorkflowsTestIds.wfUpdateWoStatus}
            onPress={() =>
              setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
            }
            style={styles.flexIconRow}
          >
            <Image
              source={require("../../../../../assets/Images/UnFilledDoc.png")}
              style={styles.UnFilledDoc(iconSize)}
            />
            <Text style={WorkFlowStyles.dropdownStatusTxt(fontSize)}>
              Update Work Order Status
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={WorkFlowStyles.bottomView} />
    </View>
     {workFlowStatusModalVisible && (
          <WoStatusUpdateModal2
            modalVisible={workFlowStatusModalVisible}
            handleModal={() =>
              setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
            }
            navigation={navigation}
            sono={sono}
            jobStatus={jobStatus}
            handleWoStatusFun={handleWoStatusFun}
          />
        )}</>
  );
}

export default memo(WorkflowFooterSection);

const styles = StyleSheet.create({
  UnFilledDoc: iconSize => ({
    height: increaseIconSize(17, iconSize),
    width: increaseIconSize(13, iconSize),
    marginRight: 5,
    resizeMode: 'contain',
  }),
flexIconRow:{flexDirection: FlexProps.DIRECTIONROW,padding:5,justifyContent:'center',alignItems:'center'},
});