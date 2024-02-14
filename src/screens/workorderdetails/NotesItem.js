import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import NoteEditDeleteModal from '../notes/modals/NoteEditDeleteModal';
import {WoDetailsStyles} from './WoDetailsStyles';
import {
  FlexProps,
  IconSizes,
  JustifyContentProps,
  YEARMONTHDATE,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {HandleModeChange} from '../../utils/OrientationChange';
import NoteDeleteModal from '../notes/modals/NoteDeteleModal';
import {WINDOWWIDTH} from '../../utils/constants';

const NotesItem = ({
  item,
  params,
  action,
  refresh,
  selectedNoteId,
  lock,
  id,
  when,
  isDetailsNotes,
  handleDetailsSelectedNoteId,
  navigation,
}) => {
  const [notesViewExpanded, setNotesViewExpanded] = useState(true);
  const [showDeleteIcon, setShowDeleteIcon] = useState(false);
  const [noteDeleteModal, setNoteDeleteModal] = React.useState(false);
  // const [notesViewExpanded, setNotesViewExpanded] = useState(false);
  const [notesHistoryModalVisible, setNotesHistoryModalVisible] =
    useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [iconPosition, setIconPosition] = useState(0);
  let orientation = HandleModeChange();
  useEffect(() => {
    setSelectedItemId('');
    setNotesHistoryModalVisible(false);
  }, [refresh]);

  const handleLongPress = item => {
    console.log(item, 'line41');
    setShowDeleteIcon(true);
  };

  const handlePressOut = () => {
    setShowDeleteIcon(false);
  };

  const handleDeletenote = noteId => {
    // Send noteId to delete function
    // Close delete modal
    console.log(noteId, 'line52');
    setNoteDeleteModal(true);
  };

  const handleOpenModal = (itemId, position) => {
    setSelectedItemId(itemId);
    setIconPosition(position);
    setNotesHistoryModalVisible(true);
  };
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
        <TouchableOpacity
          onLongPress={() => handleLongPress(item.id)}
          // onPressOut={handlePressOut}
          style={WoDetailsStyles.IconNoteView}
          onPress={() => setNotesViewExpanded(!notesViewExpanded)}>
          <View style={WoDetailsStyles.IconNoteView}>
            <View style={WoDetailsStyles.threeiconsView}>
              <View style={WoDetailsStyles.oneView}>
                <Image
                  source={
                    notesViewExpanded
                      ? require('../../assets/Images/profile.png')
                      : require('../../assets/Images/profile.png')
                  }
                  size={IconSizes.SMALL}
                  color={Colors.shadow}
                />

                <View style={{flexDirection: 'row'}}>
                  <Text
                    style={WoDetailsStyles.NoteSubjectView}
                    numberOfLines={1}>
                    {item?.title}
                  </Text>
                  <Text style={{marginLeft: 10}}>
                    {+item?.owner === +id && <Text>(You)</Text>}
                  </Text>
                </View>
                {/* <Text style={WoDetailsStyles.NoteSubjectView} numberOfLines={1}>
                  {item?.title}
                  <Text>{+item?.owner === +id && <Text>(You)</Text>}</Text>
                </Text> */}
              </View>

              <View style={WoDetailsStyles.oneView}>
                <View style={WoDetailsStyles.itemDateView}>
                  <Text style={WoDetailsStyles.reqDatesTxt}>
                    {moment(item?.date_created).format(YEARMONTHDATE.MMDDYYYY)}-
                    {moment(item?.date_created).format(YEARMONTHDATE.HHMMA)}
                  </Text>
                </View>

                {showDeleteIcon && (
                  <TouchableOpacity onPress={() => handleDeletenote(item.id)}>
                    <Icon
                      name={'trash'}
                      size={IconSizes.VERYSMALL}
                      color={Colors.shadow}
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </TouchableOpacity>
        {notesViewExpanded === true && (
          <View style={{marginTop: 3}}>
            <View style={WoDetailsStyles.NotesDetailMainView}>
              {item?.content ? (
                <Text
                  style={WoDetailsStyles.NotesDetailTextView}
                  numberOfLines={3}>
                  {item?.content}
                </Text>
              ) : (
                <Text style={WoDetailsStyles.NotesDetailTextView}>
                  {item?.notes}
                </Text>
              )}
            </View>
          </View>
        )}
      </View>

      {/* {lock ? (
        <View style={WoDetailsStyles.lineCenterView2}>
          <View style={WoDetailsStyles.lineViewNotes2} />
        </View>
      ) : (
        <View style={WoDetailsStyles.lineCenterView}>
          <View style={WoDetailsStyles.lineViewNotes(orientation)} />
        </View>
      )} */}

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
          iconPosition={iconPosition}
          isDetailsNotes={isDetailsNotes}
          handleDetailsSelectedNoteId={handleDetailsSelectedNoteId}
        />
      )}

      <NoteDeleteModal
        props={() => setNoteDeleteModal(false)}
        props3={noteDeleteModal}
        when={when}
        owner={item?.owner}
        noteId={item?.id}
        content={item?.content}
        navigation={navigation}
        params={params}
        onClose={handleCloseModal}
      />
    </View>
  );
};
const styles = StyleSheet.create({
  SelectedNote: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: 'center',
    padding: 8,
    backgroundColor: Colors.tochableColor,
    width: (WINDOWWIDTH * 98) / 100,
    borderRadius: 4,
  },
});

export default NotesItem;
