import React, { useCallback, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Workorderstyles from '../WorkorderStyles';
import MemoryBoardIcon from '../../../../assets/Images/MemoryBoard.svg';
// import BlueMemoryBoardIcon from '../../../../assets/Images/BlueMemoryBoard.svg';
// Themed: the SVG's blue vanished on a blue body.
import BlueMemoryBoardIcon from '../../../../components/atoms/BlueMemoryBoardIcon';
import { useFontSize } from '../../../../components/FontSizeContext';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import {theme} from '../../../../theme';
import { FlexProps, JustifyContentProps } from '../../../../utils/Values';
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
  isRemotePreview = false,
}) => {
  const { fontSize } = useFontSize();
  const orientation = HandleModeChange();
  const isLandscape = orientation === 'LANDSCAPE';
  const statusData = useLabourStore(state => state.statusData);
  const iconSizeValue = 24;
    const headerNumber = (!interfaceNumber || interfaceNumber == '0') ? sono : interfaceNumber;
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] = useState(false);
  // Persist the preview-open flag in the store (keyed by assignId) rather than in
  // local state. On phones, rotating portrait<->landscape can make the FlatList
  // remount this cell, which would reset local state and close the modal. A
  // store-backed flag survives the remount. `selectedItem` is derived from the
  // `item` prop (re-supplied on remount) so it needs no separate state.
  const MemoryBoardPreview = useWorkOrderListStore(state => !!state.workOrdersById[assignId]?.memoryPreviewOpen);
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

        {isRemotePreview ? (
          // Not on the device yet, so there's nothing to pin: dimmed and display-only, like the
          // contact icon.
          <View style={[Workorderstyles.mBordView, styles.memoryBoardDisabled]}>
            <MemoryBoardIcon width={iconSizeValue} height={iconSizeValue} />
          </View>
        ) : (
        <View
          style={Workorderstyles.mBordView}
          pointerEvents={statusData?.complete_status == 1 ? 'none' : 'auto'}>
          {isRecentViewExist ? (
            <Pressable
             style={{padding:scale(4)}}
            testID={work_order_test_ids.work_order_memory_board_preview}
            accessible={true}
            accessibilityLabel={work_order_test_ids.work_order_memory_board_preview}
              hitSlop={{top: 5, bottom: 5, left: 10, right: 5}}              
              onPress={() => updateWorkOrderField(assignId, 'memoryPreviewOpen', true)}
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
        )}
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
          ModalVisible={() => updateWorkOrderField(assignId, 'memoryPreviewOpen', false)}
          handleModal={MemoryBoardPreview}
          navigation={navigation}
          assignmentId={assignId}
          preview={{ ...item, type: 'WORKORDER' }}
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
  // ✅ dynamic width; may shrink below its content so the memory board icon
  // stays on screen at a large text size.
  flexGrow: 1,
  flexShrink: 1,
  flexBasis: 0,
  minWidth: 0,
  alignItems: 'center',
  marginRight: scale(8),
},

  woNameText2: fontSize => ({
    fontSize: theme.fontSize.lg,
    color: Colors.black2,
    letterSpacing: theme.letterSpacing.tight,
    fontFamily: theme.fontFamily.bold,
    flexShrink: 1,
  }),
  woNameTextname: fontSize => ({
    fontSize: theme.fontSize.lg,
    color: Colors.black2,
    letterSpacing: theme.letterSpacing.tight,
    marginLeft: 4,
    fontFamily: theme.fontFamily.bold,
    flexShrink: 0,
    // Never shrinks, so at a large text size a long number pushed the row
    // past the screen edge; capped, it ellipsizes instead.
    maxWidth: '60%',
  }),
mBordView: {
  flexDirection: 'row',
  marginLeft: 'auto',
  alignItems: 'center',
},
memoryBoardDisabled: {
  padding: scale(4),
  opacity: 0.3,
},
hitSlopAvatar:{
  top:5,
  left:5,
  right:5
}
});