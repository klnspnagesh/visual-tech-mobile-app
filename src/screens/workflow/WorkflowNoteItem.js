import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Vibration,
} from 'react-native';

import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import NoteEditDeleteModal from '../notes/modals/NoteEditDeleteModal';
import { WoDetailsStyles } from '../workorderdetails/WoDetailsStyles';
import {
  newFigmaScreens,
  IconSizes,
  JustifyContentProps,
  YEARMONTHDATE,
  IconNames,
  increaseIconSize,
  alignProps,
  FlexProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import { useNavigation } from '@react-navigation/native';
import WorkflowNoteDeleteModal from '../notes/modals/WorkflowNoteDeteleModal';
import { useFontSize } from '../../components/FontSizeContext';
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import { Avatar } from 'react-native-paper';

const getInitials = name =>
  name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '';

import UserCircleIcon from '../../assets/Images/UserCircle.svg';
import Strings from '../../utils/Strings';
import { useLoginDetailsStore } from '../../store/globalStore';

const WorkflowNoteItem = ({
  item,
  params,
  action,
  refresh,
  lock,
  id,
  when,
  isDetailsNotes,
  handleDetailsSelectedNoteId,
  numberOfLinesTwo,
  removeNoteForStep,
  EsLintIssue,
  editNoteForStepSoftReload,
  sono,
  isEdited,
}) => {
  const { fontSize, iconSize } = useFontSize();
  const [notesViewExpanded] = useState(true);
  const [showDeleteIcon, setShowDeleteIcon] = useState(false);
  const [noteDeleteModal, setNoteDeleteModal] = React.useState(false);
  const [notesHistoryModalVisible, setNotesHistoryModalVisible] =
    useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [iconPosition, setIconPosition] = useState(0);
  const [techname, settechName] = React.useState('');
  const [isNoteModalVisible, setNoteModalVisible] = React.useState(false);
  const [selectedNoteItem, setselectedNoteItem] = useState('');

  const navigation = useNavigation();

  const getTechName = async () => {
    const name = useLoginDetailsStore.getState()?.[Strings.TECH_NAME]
    settechName(name);
  };

  useEffect(() => {
    getTechName();
  }, []);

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
    }, 7000);
  };

  const handleDeletenote = noteId => {
    setNoteDeleteModal(true);
  };

  const toggleModal = () => {
    setNoteModalVisible(!isNoteModalVisible);
  };

  const handleOpenModal = (itemId, position) => {
    setSelectedItemId(itemId);
    setIconPosition(position);
    setNotesHistoryModalVisible(true);
  };

  void (EsLintIssue && handleOpenModal);

  const handleCloseModal = item2 => {
    setSelectedItemId('');
    setNotesHistoryModalVisible(false);
  };

  const extractDescription = raw => {
    if (!raw) return raw;
    const match = raw.match(/^\["([\s\S]*)"(?:\s*\|[\s\S]*)?\]$/);
    return match ? match[1] : raw;
  };

  const extractedNote = extractDescription(item?.note || item?.content)

  return (
    <>
      <View
        style={[
          WoDetailsStyles.NotesWorkflowDisplayMainView,
          styles.SelectedNote,
        ]}>
        <Pressable
          onLongPress={() => handleLongPress(item)}
          onPressOut={handlePressOut}
          onPress={() => {
            const { date_created, ...newItem } = item;
            setNoteModalVisible(!isNoteModalVisible);
            setselectedNoteItem(item);
          }}>
          <View style={WoDetailsStyles.IconNoteView}>
            <View style={WoDetailsStyles.threeiconsView}>
              <View style={WoDetailsStyles.oneView}>
                <View style={styles.imageHW}>
                   {techname ? (
                  <Avatar.Text
                    label={getInitials(techname)}
                    style={{ backgroundColor: '#dddddd' }}
                    labelStyle={{ color: 'black' }}
                    size={30}
                  />
                ) : (
                  <UserCircleIcon
                    width={30}
                    height={30}
                  />
                )}
                </View>
               

                <View style={styles.itemTitle}>
                  <Text
                    style={WoDetailsStyles.NoteSubjectView(fontSize)}
                    numberOfLines={1}>
                    {item?.title ? item.title : techname}
                  </Text>
                  <Text style={styles.itemYou(fontSize)}>
                    {+item?.owner === +id}
                  </Text>
                </View>
              </View>

              <View style={WoDetailsStyles.oneView}>
                <View style={WoDetailsStyles.itemDateView}>
                  {item?.modified_date ? (
                    <Text style={WoDetailsStyles.reqDatesTxt(fontSize)}>
                      {moment(item?.modified_date).format(
                        YEARMONTHDATE.MMDDYYYY,
                      )}{' '}
                      -{' '}
                      {moment(item?.modified_date).format(YEARMONTHDATE.HHMMA)}
                    </Text>
                  ) : (
                    <Text style={WoDetailsStyles.reqDatesTxt(fontSize)}>
                      {moment(item?.date_created).format(
                        YEARMONTHDATE.MMDDYYYY,
                      )}{' '}
                      - {moment(item?.date_created).format(YEARMONTHDATE.HHMMA)}
                    </Text>
                  )}
                </View>

                {showDeleteIcon && (
                  <Pressable
                    onPress={() => handleDeletenote(item.note_id)}>
                    <Icon
                      name={IconNames.TRASH}
                      size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                      color={Colors.shadow}
                      style={styles.mT5}
                    />
                  </Pressable>
                )}
              </View>
            </View>
          </View>

          {notesViewExpanded === true && (
            <View style={styles.custContentView}>
              <View style={WoDetailsStyles.NotesDetailMainView}>
                {extractedNote ? (
                  numberOfLinesTwo ? (
                    <Text
                      style={WoDetailsStyles.NotesDetailTextView(fontSize)}
                      numberOfLines={2}>
                      {extractedNote}
                    </Text>
                  ) : (
                    <Text style={WoDetailsStyles.NotesDetailTextView(fontSize)}>
                      {extractedNote}
                    </Text>
                  )
                ) : (
                  <Text style={WoDetailsStyles.NotesDetailTextView(fontSize)}>
                    {extractedNote}
                  </Text>
                )}
              </View>
            </View>
          )}
        </Pressable>
      </View>

      {notesHistoryModalVisible && selectedItemId === item?.id  && (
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

      {noteDeleteModal && (<WorkflowNoteDeleteModal
        props={() => setNoteDeleteModal(false)}
        props3={noteDeleteModal}
        content={extractedNote}
        navigation={navigation}
        onClose={handleCloseModal}
        referenceId={item?.reference_id}
        referenceType={item?.reference_type}
        noteId={item?.note_id ? item?.note_id : item?.id}
        removeNoteForStep={removeNoteForStep}
      />)}

      {isNoteModalVisible && (<AddEditNoteNewModal
        NoteModalVisible={isNoteModalVisible}
        refreshdiscription={selectedNoteItem?.note}
        handleNoteModal={toggleModal}
        sono={sono}
        route={params}
        params={params}
        item={selectedNoteItem}
        flag={false}
        isDetailsNotes={isDetailsNotes}
        navigateTwoStop={true}
        handleDetailsSelectedNoteId={handleDetailsSelectedNoteId}
        newFigmaScreens={newFigmaScreens.NotesScreenVersion}
        when={when}
        isWorkflows={true}
        customerName={'WorkflowStep'}
        selectedWorkflowstepItem={selectedNoteItem}
        editNoteForStepSoftReload={editNoteForStepSoftReload}
        isEdited={isEdited}
      />)}
    </>
  );
};
const styles = StyleSheet.create({
  custContentView: { paddingHorizontal:2 },
  itemYou: fontSize => ({ marginLeft: 7 }),
  itemTitle: { flexDirection: FlexProps.DIRECTIONROW },
  SelectedNote: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.ITEMSCENTER,
    marginTop: 2,
    width: '99%',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray5,
    padding: 8,
  },
  imageHW: {height:30,width:30},
  mT5:{ marginTop: 5 }
});

export default React.memo(WorkflowNoteItem);
