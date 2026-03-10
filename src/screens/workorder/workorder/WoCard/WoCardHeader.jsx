import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import styles from './WoCardStyles';
import Workorderstyles from '../WorkorderStyles';
import MemoryBoardIcon from '../../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../../assets/Images/BlueMemoryBoard.svg';
import db from '../../../../sqlDatabase/SqliteMainDb';
import { fetchSingeResultSet } from '../../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import { useFontSize } from '../../../../components/FontSizeContext';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { increaseIconSize } from '../../../../utils/Values';
import AddMemoryBoardNote from '../../../memoryBoard/AddMemoryBoardNote';
import MemoryBoardModalPreview from '../../../memoryBoard/MemoryBoardModalPreview';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';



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
        style={Workorderstyles.woCustNameMainView}
        onPress={() => handleExpandCollapse(assignId)}>
        <View style={Workorderstyles.namenumView}>
          <Text
            numberOfLines={1}
            style={Workorderstyles.woNameText2(fontSize)}>
            {name}
          </Text>
          <Text
            style={Workorderstyles.woNameTextname(fontSize)}
            numberOfLines={1}>
            #{interfaceNumber}
          </Text>
        </View>

        <View
          style={Workorderstyles.mBordView}
          pointerEvents={statusData?.complete_status == 1 ? 'none' : 'auto'}>
          {isRecentViewExist ? (
            <Pressable
              hitSlop={Workorderstyles.hitSlopAvatar}
              testID='woMBoard'
              onPress={runWithTimesheetGuard(async () => {
                setMemoryBoardPreview(!MemoryBoardPreview);
                setSelectedItem({ ...item, type: 'WORKORDER' });
              })}
              style={Workorderstyles.unCollapseIconFigma(iconSize)}>
              <BlueMemoryBoardIcon
                width={iconSizeValue}
                height={iconSizeValue}
              />
            </Pressable>
          ) : (
            <Pressable
              hitSlop={Workorderstyles.hitSlopAvatar}
              testID='woBlueMBoard'
              style={Workorderstyles.statusTouchableOpacity}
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