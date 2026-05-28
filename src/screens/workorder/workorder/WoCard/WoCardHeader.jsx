import React, { useCallback, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Workorderstyles from '../WorkorderStyles';
import MemoryBoardIcon from '../../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../../assets/Images/BlueMemoryBoard.svg';
import { useFontSize } from '../../../../components/FontSizeContext';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { FlexProps, FontsFamily, FontsValues, increaseFontSize, increaseIconSize, JustifyContentProps, LettersSpacing } from '../../../../utils/Values';
import AddMemoryBoardNote from '../../../memoryBoard/AddMemoryBoardNote';
import MemoryBoardModalPreview from '../../../memoryBoard/MemoryBoardModalPreview';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { scale } from '../../../../utils/Responsive';
import Colors from '../../../../utils/Colors';
import { HandleModeChange } from '../../../../utils/OrientationChange';



const WoCardHeader = ({
  name,
  interfaceNumber,
  sono,
  handleExpandCollapse,
  assignId,
  navigation,
  item,
}) => {
  const { fontSize, iconSize } = useFontSize();
  const orientation = HandleModeChange();
  const isLandscape = orientation === 'LANDSCAPE';
  const statusData = useLabourStore(state => state.statusData);
  const iconSizeValue = increaseIconSize(24, iconSize);
    const headerNumber = (!interfaceNumber || interfaceNumber == '0') ? sono : interfaceNumber;
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] = useState(false);
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const isRecentViewExist = useWorkOrderListStore(state => state.workOrdersById[assignId]?.isRecentViewExist);
  const updateWorkOrderField = useWorkOrderListStore.getState().updateWorkOrderField;


  const handleCloseAddMemoryBoardModal = useCallback(() => {
    setAddMemoryBoardModalVisible(false);
  }, []);

  const removeMemoryItem = useCallback((woId, recentViewId) => {
    updateWorkOrderField(assignId, 'isRecentViewExist', false);
  }, [assignId]);

  const saveMemoryBoardCallBack = useCallback(() => {
    updateWorkOrderField(assignId, 'isRecentViewExist', true);
  }, [assignId]);

  let displayHeaderNumber = headerNumber;
  if (!isLandscape && headerNumber?.length > 10) {
    displayHeaderNumber = `${headerNumber.substring(0, 15)}...`;
  }

  return (
    <View>
      <Pressable
      testID={work_order_test_ids.work_order_card_header_toggle}
      accessible={true}
      accessibilityLabel={work_order_test_ids.work_order_card_header_toggle}
        style={styles.woNameMainView}
        onPress={() => handleExpandCollapse(assignId)}>
        <View style={styles.namenumView}>
          <Text
            numberOfLines={isLandscape ? 0 : 1}
            style={[
              styles.woNameText2(fontSize),
              // { flexShrink: 1 }
            ]}
          >
            {name}
          </Text>
          <Text
            testID={work_order_test_ids.work_order_card_interface_number}
            accessible={true}
            accessibilityLabel={work_order_test_ids.work_order_card_interface_number}
            style={styles.woNameTextname(fontSize)}
            numberOfLines={isLandscape ? 0 : 1}>
            #{displayHeaderNumber}
          </Text>
        </View>

        <View
          style={Workorderstyles.mBordView}
          pointerEvents={statusData?.complete_status == 1 ? 'none' : 'auto'}>
          {isRecentViewExist ? (
            <Pressable
            testID={work_order_test_ids.work_order_memory_board_preview}
            accessible={true}
            accessibilityLabel={work_order_test_ids.work_order_memory_board_preview}
              hitSlop={{top: 5, bottom: 5, left: 10, right: 5}}              
              onPress={() => {
                setMemoryBoardPreview(!MemoryBoardPreview);
                setSelectedItem({ ...item, type: 'WORKORDER' });
              }}
              >
              <BlueMemoryBoardIcon
                width={iconSizeValue}
                height={iconSizeValue}
              />
            </Pressable>
          ) : (
            <Pressable
                hitSlop={{top: 5, bottom: 5, left: 10,right:5}}
              testID={work_order_test_ids.work_order_memory_board_add}
              accessible={true}
              accessibilityLabel={work_order_test_ids.work_order_memory_board_add}
               style={{padding:scale(4)}}
              onPress={() => setAddMemoryBoardModalVisible(true)}
            >
              <MemoryBoardIcon
                width={iconSizeValue}
                height={iconSizeValue}
              />
            </Pressable>
          )}
        </View>
      </Pressable>
      {AddMemoryBoardModalVisible && (
        <AddMemoryBoardNote
          ModalVisible={handleCloseAddMemoryBoardModal}
          handleModal={AddMemoryBoardModalVisible}
          WORKORDER={true}
          mBoardProps={{
            sono: sono
          }}
          setIsInMemoryBoardState={saveMemoryBoardCallBack}
        />
      )}
      {MemoryBoardPreview && (
        <MemoryBoardModalPreview
          ModalVisible={() => setMemoryBoardPreview(false)}
          handleModal={MemoryBoardPreview}
          navigation={navigation}
          assignmentId={assignId}
          preview={selectedItem}
          removeItem={removeMemoryItem}
          mBoardProps={{
            sono: sono,
          }}
          setIsInMemoryBoardState={removeMemoryItem}
        />
      )}
    </View>
  );
};

export default React.memo(WoCardHeader);

const styles = StyleSheet.create({
woNameMainView: {
  paddingHorizontal: scale(4),
  flexDirection: 'row',
  alignItems: 'center',
},

namenumView: {
  flexDirection: 'row',
  flex: 1,              // ✅ dynamic width
  alignItems: 'center',
  marginRight: scale(8),
},

  woNameText2: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: Colors.black2,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    flexShrink: 1,
  }),
  woNameTextname: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: Colors.black2,
    letterSpacing: LettersSpacing.NORMAL,
    marginLeft: 4,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    flexShrink: 0,
  }),
mBordView: {
  flexDirection: 'row',
  marginLeft: 'auto',
  alignItems: 'center',
},
hitSlopAvatar:{
  top:5,
  left:5,
  right:5
}
});