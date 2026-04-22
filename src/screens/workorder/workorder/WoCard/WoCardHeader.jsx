import React, { useCallback, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import Workorderstyles from '../WorkorderStyles';
import MemoryBoardIcon from '../../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../../assets/Images/BlueMemoryBoard.svg';
import { useFontSize } from '../../../../components/FontSizeContext';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { increaseIconSize } from '../../../../utils/Values';
import AddMemoryBoardNote from '../../../memoryBoard/AddMemoryBoardNote';
import MemoryBoardModalPreview from '../../../memoryBoard/MemoryBoardModalPreview';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';



const WoCardHeader = ({
  name,
  interfaceNumber,
  sono,
  handleExpandCollapse,
  assignId,
  navigation,
  item,
  runWithTimesheetGuard
}) => {
  const { fontSize, iconSize } = useFontSize();
  const statusData = useLabourStore(state => state.statusData);
  const iconSizeValue = increaseIconSize(22, iconSize);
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

  return (
    <View>
      <Pressable 
      testID={work_order_test_ids.work_order_card_header_toggle}
        style={Workorderstyles.woCustNameMainView}
        onPress={() => handleExpandCollapse(assignId)}>
        <View style={Workorderstyles.namenumView}>
          <Text 
          testID={work_order_test_ids.work_order_card_name}
            numberOfLines={1}
            style={Workorderstyles.woNameText2(fontSize)}>
            {name}
          </Text>
          <Text 
          testID={work_order_test_ids.work_order_card_interface_number}
            style={Workorderstyles.woNameTextname(fontSize)}
            numberOfLines={1}>
            #{headerNumber}
          </Text>
        </View>

        <View
          style={Workorderstyles.mBordView}
          pointerEvents={statusData?.complete_status == 1 ? 'none' : 'auto'}>
          {isRecentViewExist ? (
            <Pressable
              hitSlop={Workorderstyles.hitSlopAvatar}
              testID={work_order_test_ids.work_order_memory_board_preview}
              
              onPress={runWithTimesheetGuard(async () => {
                setMemoryBoardPreview(!MemoryBoardPreview);
                setSelectedItem({ ...item, type: 'WORKORDER' });
              })}
              >
              <BlueMemoryBoardIcon
                width={iconSizeValue}
                height={iconSizeValue}
              />
            </Pressable>
          ) : (
            <Pressable
              hitSlop={Workorderstyles.hitSlopAvatar}
              testID={work_order_test_ids.work_order_memory_board_add}
              onPress={runWithTimesheetGuard(async () => {
                setAddMemoryBoardModalVisible(true);
              })}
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