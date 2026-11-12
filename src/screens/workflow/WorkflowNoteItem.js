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
import {theme} from '../../theme';
import {
  newFigmaScreens,
  JustifyContentProps,
  YEARMONTHDATE,
  IconNames,
  alignProps,
  FlexProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import { useNavigation } from '@react-navigation/native';
import WorkflowNoteDeleteModal from '../notes/modals/WorkflowNoteDeteleModal';
import { useFontSize } from '../../components/FontSizeContext';
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import Avatar from '../../components/atoms/Avatar';

const getInitials = name =>
  name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '';

import UserCircleIcon from '../../assets/Images/UserCircle.svg';
import Strings from '../../utils/Strings';
import { useLoginDetailsStore } from '../../store/globalStore';
import { extractNoteDescription } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import {
  deleteNoteAsync,
  deleteNoteOffline,
  UpdateForDeleteNote,
} from '../../services/NotesService';
import { generateUuidGlobal } from '../../services/Uuid';
import { emitStepNotesUpdated } from '../notes/useWoStepNotes';
import ShowMessageModal from './WorkFlowModals/ShowMessageModal';
import DeleteIcon from '../../assets/Images/Delete.svg';
import CloseRoundIcon from '../../assets/Images/CloseRound.svg';
import { workflows_test_ids } from '../../utils/AutomationTestId';

const WorkflowNoteItem = ({
  item,
  params,
  action,
  refresh,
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
  onReCreateNote,
  stepItem,
}) => {
  const { fontSize } = useFontSize();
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
  const [showMessageModal, setShowMessageModal] = useState(false);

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

  const openEditNoteModal = () => {
    setselectedNoteItem(item);
    setNoteModalVisible(true);
  };

  const handleNotePress = async () => {
    openEditNoteModal();
  };

  const closeMessageModal = () => {
    setShowMessageModal(false);
  };

  const handleDeleteAndReCreateNote = async () => {
    const noteId = item?.note_id ?? item?.id;
    const uuidNo = await generateUuidGlobal();
    await removeNoteForStep?.(
      noteId,
      stepItem?.work_order_workflow_id,
      stepItem?.workorder_step_id,
    );
    await deleteNoteAsync(noteId, uuidNo);
    await deleteNoteOffline(noteId);
    await UpdateForDeleteNote(noteId);
    emitStepNotesUpdated(sono);
    closeMessageModal();
    onReCreateNote?.();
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

  const extractedNote = extractNoteDescription(item?.note || item?.content)

  return (
    <>
      <View
        style={[
          WoDetailsStyles.NotesWorkflowDisplayMainView,
          styles.SelectedNote,
        ]}>
        <Pressable
          testID={workflows_test_ids.workflow_note_item(item?.note_id ?? item?.id)}
          accessible={true}
          accessibilityLabel={workflows_test_ids.workflow_note_item(item?.note_id ?? item?.id)}
          onLongPress={() => handleLongPress(item)}
          onPressOut={handlePressOut}
          onPress={handleNotePress}>
          <View style={WoDetailsStyles.IconNoteView}>
            {/* Wraps the date below the title at a large text size. */}
            <View style={[WoDetailsStyles.threeiconsView, styles.wrapRow]}>
              <View style={[WoDetailsStyles.oneView, styles.shrink]}>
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
                    width={theme.iconSize.xl}
                    height={theme.iconSize.xl}
                  />
                )}
                </View>
               

                <View style={styles.itemTitle}>
                  <Text
                    style={[WoDetailsStyles.NoteSubjectView(fontSize), styles.shrink]}
                    numberOfLines={1}>
                    {item?.title ? item.title : techname}
                  </Text>
                  <Text style={styles.itemYou}>
                    {+item?.owner === +id}
                  </Text>
                </View>
              </View>

              <View style={[WoDetailsStyles.oneView, styles.shrink]}>
                <View style={[WoDetailsStyles.itemDateView, styles.shrink]}>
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
                    testID={workflows_test_ids.workflow_note_item_delete(item?.note_id ?? item?.id)}
                    accessible={true}
                    accessibilityLabel={workflows_test_ids.workflow_note_item_delete(item?.note_id ?? item?.id)}
                    onPress={() => handleDeletenote(item.note_id)}>
                    <Icon
                      name={IconNames.TRASH}
                      size={theme.iconSize.xs}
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
        wholeNoteItem={item}
        sono={sono}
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

      {showMessageModal && (
        <ShowMessageModal
          messageModalVisible={!!showMessageModal}
          showMessage={
            'This note is missing closing delimiter or is not properly formatted and connot be safely edited.Please recreate it or contact your administrator. Deleting it will not remove from the attached fields.'
          }
          multipleActions={true}
          secondaryResponseButton={'Delete and Re-Create Note'}
          primaryResponseButton={'Cancel'}
          closeModal={handleDeleteAndReCreateNote}
          handleMessageModal={closeMessageModal}
          secondaryButtonIcon={DeleteIcon}
          primaryButtonIcon={CloseRoundIcon}
        />
      )}
    </>
  );
};
const styles = StyleSheet.create({
  custContentView: { paddingHorizontal:2 },
  itemYou: { marginLeft: 7 },
  itemTitle: { flexDirection: FlexProps.DIRECTIONROW, flexShrink: 1 },
  wrapRow: { flexWrap: 'wrap', columnGap: 4 },
  shrink: { flexShrink: 1 },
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
  // A floor, not a fixed box: the avatar grows with the icon size, and a
  // fixed 30x30 holder let it spill over the author name beside it.
  imageHW: {minHeight: 30, minWidth: 30, marginRight: 4, alignItems: 'center', justifyContent: 'center'},
  mT5:{ marginTop: 5 }
});

export default React.memo(WorkflowNoteItem);
