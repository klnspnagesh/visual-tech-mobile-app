import React, {useCallback, useState} from 'react';
import {Pressable} from 'react-native';
import AddMemoryBoardNote from '../../memoryBoard/AddMemoryBoardNote';
import MemoryBoardModalPreview from '../../memoryBoard/MemoryBoardModalPreview';
import {refreshEstimateChildren, useEstimateChildren} from '../data/estimateChildren';
import {notesTagsTypes} from '../../../utils/constants';
import {theme} from '../../../theme';
import MemoryBoardIcon from '../../../assets/Images/MemoryBoard.svg';
// import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
// Themed: the SVG's blue vanished on a blue body.
import BlueMemoryBoardIcon from '../../../components/atoms/BlueMemoryBoardIcon';

/**
 * The "M" memory board icon for an estimate, as on the work order card / details:
 * grey with no note (tap = AddMemoryBoardNote), blue with one (tap = the preview
 * modal: edit, remove). The note is a recent_view row with reference_type 110 and
 * no work order. Used on the estimate card and in Estimate Details > Info.
 */
const EstimateMemoryBoardButton = ({
  row,
  navigation,
  testID,
  hitSlop,
  size = theme.iconSize.base,
  tourRef, // optional page tour target ref (Estimate Details)
}) => {
  const estimateId = row?.estimate_id;
  const note = useEstimateChildren(estimateId).memoryBoardNote;
  const [addVisible, setAddVisible] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);

  const refresh = useCallback(() => refreshEstimateChildren(estimateId), [estimateId]);
  const closeAdd = useCallback(() => setAddVisible(false), []);
  const closePreview = useCallback(() => {
    setPreviewVisible(false);
    refresh(); // an edit changes the note text
  }, [refresh]);

  if (!row) {
    return null;
  }
  const hasNote = Boolean(note);
  const Icon = hasNote ? BlueMemoryBoardIcon : MemoryBoardIcon;
  const mBoardProps = {
    sono: estimateId,
    custNo: row.customer_id,
    customerName: row.customer_name,
    customerDesc: row.description,
  };

  return (
    <>
      <Pressable
        ref={tourRef}
        testID={testID}
        accessible={true}
        accessibilityLabel={testID}
        accessibilityState={{selected: hasNote}}
        hitSlop={hitSlop}
        onPress={() => (hasNote ? setPreviewVisible(true) : setAddVisible(true))}>
        <Icon width={size} height={size} />
      </Pressable>

      {addVisible && (
        <AddMemoryBoardNote
          ModalVisible={closeAdd}
          handleModal={addVisible}
          navigation={navigation}
          mBoardProps={mBoardProps}
          referenceType={notesTagsTypes.estimate}
          setIsInMemoryBoardState={refresh}
        />
      )}

      {previewVisible && (
        <MemoryBoardModalPreview
          ModalVisible={closePreview}
          handleModal={previewVisible}
          navigation={navigation}
          // id 0 / work_order_id 0: estimate notes belong to no work order, and the
          // remove looks the row up by (work_order_id, recent_view_id)
          preview={{
            ...note,
            type: 'WORKORDER',
            id: 0,
            work_order_id: 0,
            name: row.name,
            interface_number: row.estimate_number || row.interface_number || estimateId,
            description: row.description,
          }}
          referenceType={notesTagsTypes.estimate}
          wodetails={true}
          removeItem={refresh}
          mBoardProps={mBoardProps}
          setIsInMemoryBoardState={refresh}
        />
      )}
    </>
  );
};

export default React.memo(EstimateMemoryBoardButton);
