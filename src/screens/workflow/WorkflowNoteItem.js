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
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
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

import {EMP_NAME} from '../../utils/constants';
import {useNavigation} from '@react-navigation/native';
import WorkflowNoteDeleteModal from '../notes/modals/WorkflowNoteDeteleModal';
import {useFontSize} from '../../components/FontSizeContext';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';

import UserCircleIcon from '../../assets/Images/UserCircle.svg';
import Strings from '../../utils/Strings';

const WorkflowNoteItem = ({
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
  removeNoteForStep,
  EsLintIssue,
  editNoteForStepSoftReload,
  sono,
  isEdited,
}) => {
  const {fontSize, iconSize} = useFontSize();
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
  const [techAvatar, setTechAvatar] = useState('');

  const navigation = useNavigation();

  const getTechName = async () => {
    const name = await getUserFromStorageAsync(EMP_NAME);
    const avatar = await getUserFromStorageAsync(Strings.TECH_AVATAR);
    settechName(name);
    setTechAvatar(avatar);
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

  EsLintIssue && handleOpenModal();

  const handleCloseModal = item2 => {
    setSelectedItemId('');
    setNotesHistoryModalVisible(false);
  };

  const iconSizeValue = increaseIconSize(22, iconSize);
  return (
    <View>
      <View
        key={item?.id}
        style={[
          WoDetailsStyles.NotesWorkflowDisplayMainView,
          selectedNoteId === item?.id && styles.SelectedNote,
        ]}>
        <TouchableOpacity
          onLongPress={() => handleLongPress(item)}
          onPressOut={handlePressOut}
          onPress={() => {
            const {date_created, ...newItem} = item;
            setNoteModalVisible(!isNoteModalVisible);
            setselectedNoteItem(item);
          }}>
          <View style={WoDetailsStyles.IconNoteView}>
            <View style={WoDetailsStyles.threeiconsView}>
              <View style={WoDetailsStyles.oneView}>
                {techAvatar ? (
                  <Image
                    source={{uri: techAvatar}}
                    style={{
                      height: increaseIconSize(IconSizes.LARGE, iconSize),
                      width: increaseIconSize(IconSizes.LARGE, iconSize),
                      // marginRight: 4,
                      borderRadius: 20,
                    }}
                  />
                ) : (
                  <UserCircleIcon
                    width={iconSizeValue}
                    height={iconSizeValue}
                  />
                )}
                {/* <Image
                  source={
                    notesViewExpanded
                      ? require('../../assets/Images/profile.png')
                      : require('../../assets/Images/profile.png')
                  }
                  size={increaseIconSize(IconSizes.SMALL, iconSize)}
                  color={Colors.shadow}
                  style={{marginTop: 4}} */}
                {/* /> */}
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
                  <TouchableOpacity
                    onPress={() => handleDeletenote(item.note_id)}>
                    <Icon
                      name={IconNames.TRASH}
                      size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                      color={Colors.shadow}
                      style={{marginTop: 5}}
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
                    {item?.note}
                  </Text>
                )}
              </View>
            </View>
          )}
        </TouchableOpacity>
      </View>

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

      <WorkflowNoteDeleteModal
        props={() => setNoteDeleteModal(false)}
        props3={noteDeleteModal}
        content={item?.content || item?.note}
        navigation={navigation}
        onClose={handleCloseModal}
        referenceId={item?.reference_id}
        referenceType={item?.reference_type}
        noteId={item?.note_id ? item?.note_id : item?.id}
        removeNoteForStep={removeNoteForStep}
      />

      <AddEditNoteNewModal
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
      />
    </View>
  );
};
const styles = StyleSheet.create({
  custContentView: {marginTop: 3},
  itemYou: fontSize => ({marginLeft: 7}),
  itemTitle: {flexDirection: FlexProps.DIRECTIONROW},
  SelectedNote: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.ITEMSCENTER,
    marginTop: 2,
    width: '99%',
    borderRadius: 4,
  },
});

export default WorkflowNoteItem;
