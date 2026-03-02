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



const WoCardHeader = ({
  name,
  interfaceNumber,
  sono,
  handleExpandCollapse,
  assignId,
  isRecentViewExist,
  navigation,
  item
}) => {
  const { fontSize, iconSize } = useFontSize();
  const statusData = useLabourStore(state => state.statusData);
  const iconSizeValue = increaseIconSize(22, iconSize);
  const [memoryBoardNote, setmemoryBoardNote] = useState([]);
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] = useState(false);
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);

  useEffect(() => {
    getMemoryInfo();
  }, [getMemoryInfo]);

  const getMemoryInfo = useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view',
        [],
        async (_, results) => {
          if (results.rows.length > 0) {
            const memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }
            const res = await fetchSingeResultSet(memoryNoteData);
            setmemoryBoardNote(res);
          } else {
            /* empty */
          }
        },
        (_, _error) => { },
      );
    });
  }, []);

  const handleCloseAddMemoryBoardModal = useCallback(() => {
    setAddMemoryBoardModalVisible(false);
  }, []);

  const removeItem = useCallback((woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          note.recent_view_id !== recentViewId || note.work_order_id !== woId,
      );
    });
    setIsInMemoryBoard(false);
  }, []);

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
              onPress={() => {
                setMemoryBoardPreview(!MemoryBoardPreview);
                setSelectedItem({ ...item, type: 'WORKORDER' });
              }}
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
          setIsInMemoryBoardState={() => setIsInMemoryBoard(true)}
        />
      )}
      {MemoryBoardPreview && (
        <MemoryBoardModalPreview
          ModalVisible={() => setMemoryBoardPreview(false)}
          handleModal={MemoryBoardPreview}
          navigation={navigation}
          preview={selectedItem}
          removeItem={removeItem}
          mBoardProps={{
            sono: sono,
          }}
          setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
        />
      )}
    </View>
  );
};

export default React.memo(WoCardHeader);