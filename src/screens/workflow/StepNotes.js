import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import NoteEditDeleteModal from '../notes/modals/NoteEditDeleteModal';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import {FlexProps} from '../../utils/Values';
import {WorkFlowStyles} from './WorkFlowStyles';
import {useFontSize} from '../../components/FontSizeContext';

const StepNotes = ({
  item,
  params,
  action,
  refresh,
  selectedNoteId,
  lock,
  id,
  when,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [sItem, setItem] = useState(item);
  const [notesViewExpanded, setNotesViewExpanded] = useState(true);
  const [notesHistoryModalVisible, setNotesHistoryModalVisible] =
    useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  useEffect(() => {
    setSelectedItemId('');
    setNotesHistoryModalVisible(false);
    setItem(item);
  }, [item, refresh]);

  const handleCloseModal = () => {
    setSelectedItemId('');
    setNotesHistoryModalVisible(false);
  };
  return (
    <View>
      <View
        key={item?.id}
        style={[
          WoDetailsStyles.NotesDisplayMainView,
          selectedNoteId === item?.id && styles.SelectedNote,
        ]}>
        <View>
          <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
            <Text style={WorkFlowStyles.StepNOTESTEXT(fontSize)}>Notes :</Text>
          </View>

          <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
          </View>
        </View>
        <View style={WoDetailsStyles.IconNoteView}>
          <View style={WoDetailsStyles.threeiconsView}>
            <View style={WoDetailsStyles.oneView}>
            </View>

            <View style={WoDetailsStyles.oneView}>

            </View>
          </View>
        </View>

        {notesViewExpanded === true && (
          <View>
            <View>
              {item?.content ? (
                <Text style={WoDetailsStyles.NotesDetailTextView(fontSize)}>
                  {item?.content}
                </Text>
              ) : (
                <Text style={WoDetailsStyles.NotesDetailTextView(fontSize)}>
                  {item?.notes}
                </Text>
              )}
            </View>
          </View>
        )}
      </View>
      {lock ? (
        <View style={WoDetailsStyles.lineCenterView2}>
          <View style={WoDetailsStyles.lineViewNotes2} />
        </View>
      ) : (
        <View style={WoDetailsStyles.lineCenterView}>

        </View>
      )}

      {lock ? (
        <View />
      ) : (
        <NoteEditDeleteModal
          visible={notesHistoryModalVisible && selectedItemId === item?.id}
          onClose={handleCloseModal}
          itemId={item?.id}
          item={item}
          params={params}
          action={action}
          when={when}
        />
      )}
    </View>
  );
};
const styles = StyleSheet.create({
  noteView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  iconStyle: {marginLeft: 4, marginTop: 2},
  SelectedNote: {
  },
});

export default StepNotes;
