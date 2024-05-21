import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Vibration,
} from 'react-native';

import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import NoteEditDeleteModal from '../notes/modals/NoteEditDeleteModal';
import {WoDetailsStyles} from './WoDetailsStyles';
import {
  newFigmaScreens,
  IconSizes,
  JustifyContentProps,
  YEARMONTHDATE,
  IconNames,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';

import NoteDeleteModal from '../notes/modals/NoteDeteleModal';

import {SubNavigation} from '../../navigation/SubNavigation';
import {ADDEDITNOTE} from '../../utils/constants';
import {useNavigation} from '@react-navigation/native';
import {useFontSize} from '../../components/FontSizeContext';

const NotesItemFlows = ({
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
  numberOfLinesTwo,
  EsLintIssue,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [notesViewExpanded] = useState(true);
  const [showDeleteIcon, setShowDeleteIcon] = useState(false);
  const [noteDeleteModal, setNoteDeleteModal] = React.useState(false);
  // const [notesViewExpanded, setNotesViewExpanded] = useState(false);
  const [notesHistoryModalVisible, setNotesHistoryModalVisible] =
    useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [iconPosition, setIconPosition] = useState(0);
  const navigation = useNavigation();

  useEffect(() => {
    setSelectedItemId('');
    setNotesHistoryModalVisible(false);
  }, [refresh]);

  const handleLongPress = item2 => {
    Vibration.vibrate(500);
    setShowDeleteIcon(true);
  };

  const handlePressOut = () => {
    setTimeout(() => {
      setShowDeleteIcon(false);
    }, 7000); // 10 seconds in milliseconds
  };

  const handleDeletenote = noteId => {
    setNoteDeleteModal(true);
  };

  const handleOpenModal = (itemId, position) => {
    setSelectedItemId(itemId);
    setIconPosition(position);
    setNotesHistoryModalVisible(true);
  };

  EsLintIssue && handleOpenModal();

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
          onPressOut={handlePressOut}
          onPress={() => {
            const {date_created, ...newItem} = item;
            SubNavigation({
              to: ADDEDITNOTE,
              params: {
                ...params,
                item: newItem,
                flag: false, // Add flag: true to params
                isDetailsNotes: isDetailsNotes,
                navigateTwoStop: true,
                handleDetailsSelectedNoteId: handleDetailsSelectedNoteId,
                newFigmaScreens: newFigmaScreens.NotesScreenVersion,
                when: when,
              },
              navigation: navigation,
            });
          }}>
          <View style={WoDetailsStyles.IconNoteView}>
            <View style={WoDetailsStyles.threeiconsView}>
              <View style={WoDetailsStyles.oneView}>
                <Image
                  source={
                    notesViewExpanded
                      ? require('../../assets/Images/profile.png')
                      : require('../../assets/Images/profile.png')
                  }
                  size={increaseIconSize(IconSizes.SMALL, iconSize)}
                  color={Colors.shadow}
                />

                <View style={styles.itemTitle}>
                  <Text
                    style={WoDetailsStyles.NoteSubjectView(fontSize)}
                    numberOfLines={1}>
                    {item?.title}
                  </Text>
                  <Text style={styles.itemYou}>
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
                  <Text style={WoDetailsStyles.reqDatesTxt(fontSize)}>
                    {moment(item?.date_created).format(YEARMONTHDATE.MMDDYYYY)}-
                    {moment(item?.date_created).format(YEARMONTHDATE.HHMMA)}
                  </Text>
                </View>

                {showDeleteIcon && (
                  <TouchableOpacity onPress={() => handleDeletenote(item.id)}>
                    <Icon
                      name={IconNames.TRASH}
                      size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                      color={Colors.shadow}
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>

          {notesViewExpanded === true && (
            <View style={styles.custContentView}>
              <View style={WoDetailsStyles.NotesDetailMainView}>
                {item?.content ? (
                  numberOfLinesTwo ? (
                    <Text
                      style={WoDetailsStyles.NotesDetailTextView(fontSize)}
                      numberOfLines={2}>
                      {item?.content}
                    </Text>
                  ) : (
                    <Text style={WoDetailsStyles.NotesDetailTextView(fontSize)}>
                      {item?.content}
                    </Text>
                  )
                ) : (
                  <Text style={WoDetailsStyles.NotesDetailTextView(fontSize)}>
                    {item?.notes}
                  </Text>
                )}
              </View>
            </View>
          )}
        </TouchableOpacity>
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
  custContentView: {marginTop: 3},
  itemYou: {marginLeft: 10},
  itemTitle: {flexDirection: 'row'},
  SelectedNote: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: 'center',
    padding: 10,
    backgroundColor: '#E9EBEC',
    width: '98%',
    borderRadius: 4,
  },
});

export default NotesItemFlows;
