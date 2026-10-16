import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Vibration,
  Pressable
} from 'react-native';

import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import NoteEditDeleteModal from '../notes/modals/NoteEditDeleteModal';
import { WoDetailsStyles } from './WoDetailsStyles';
import {theme} from '../../theme';
import {
  newFigmaScreens,
  YEARMONTHDATE,
  IconNames,
  scaleIconBox,
} from '../../utils/Values';
import Colors from '../../utils/Colors';

import NoteDeleteModal from '../notes/modals/NoteDeteleModal';

import { useNavigation } from '@react-navigation/native';
import { useFontSize } from '../../components/FontSizeContext';
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import { HandleModeChange } from '../../utils/OrientationChange';

import UserCircleIcon from '../../assets/Images/UserCircle.svg';
import Avatar from '../../components/atoms/Avatar';

const getInitials = name =>
  name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '';
import {MathTruncHandler} from '../../components/MathTruncHandler';
import { notes_test_ids, work_order_test_ids } from '../../utils/AutomationTestId';
import Strings from '../../utils/Strings';
import { useLoginDetailsStore } from '../../store/globalStore';
import { extractNoteDescription } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import {deleteNoteAsync, deleteNoteOffline } from '../../services/NotesService';
import { generateUuidGlobal } from '../../services/Uuid';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import AddIconSvg from '../../assets/Images/AddIcon.svg';
import DeleteIcon from '../../assets/Images/Delete.svg';
import { getRolePermission } from '../../utils/rolePermissions';
import { isStepNote } from '../notes/useWoStepNotes';
const NotesItem = ({
  item,
  params,
  action,
  refresh,
  selectedNoteId,
  isCustomerName,
  isCustomerNotes,
  isEdited,
  lock,
  id,
  when,
  isDetailsNotes,
  handleDetailsSelectedNoteId,
  numberOfLinesTwo,
  EsLintIssue,
  postEditGoBack,
  custNo,
  customerName,
  handleinstantNotePush,
  handleCustomerSelectedNoteId,
  onReCreateNote,
  index,
}) => {
  const isWorkflowStepNote = isStepNote(item);
  // Shared between Customer notes and Work Order notes - branch on isCustomerNotes
  // to check the matching permission tree for each.
  const canEditCustomerNotes = isCustomerNotes
    ? getRolePermission('customers.details.notes.edit')
    : getRolePermission('workOrders.details.notes.edit');
  const canDeleteCustomerNotes = isCustomerNotes
    ? getRolePermission('customers.details.notes.delete')
    : getRolePermission('workOrders.details.notes.delete');
  const userDetailsObj = React.useMemo(() => {
    try {
      return typeof item?.userDetails === 'string'
        ? JSON.parse(item.userDetails)
        : item?.userDetails || {};
    } catch {
      return {};
    }
  }, [item?.userDetails]);
  const { fontSize } = useFontSize();
  const [notesViewExpanded] = useState(true);
  const [showDeleteIcon, setShowDeleteIcon] = useState(false);
  const [noteDeleteModal, setNoteDeleteModal] = React.useState(false);
  const [notesHistoryModalVisible, setNotesHistoryModalVisible] =
    useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [techAvatar, setTechAvatar] = useState('');
  const [iconPosition, setIconPosition] = useState(0);
  const [isNoteModalVisible, setNoteModalVisible] = React.useState(false);
  const [selectedNoteItem, setselectedNoteItem] = useState('');
  const [NotesTechEdit, setNotesTechEdit] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(null);
  const [stepNoteAlertVisible, setStepNoteAlertVisible] = useState(false);
  const navigation = useNavigation();

  const orientation = HandleModeChange();
  useEffect(() => {
    setSelectedItemId('');
    setNotesHistoryModalVisible(false);
  }, [refresh]);

  const handleLongPress = item2 => {
    if (isWorkflowStepNote) {
      setStepNoteAlertVisible(true);
      return;
    }
    Vibration.vibrate(500);
    setShowDeleteIcon(true);
  };

  const handlePressOut = () => {
    setTimeout(() => {
      setShowDeleteIcon(false);
    }, 5000);
  };

  const toggleModal = () => {
    setNoteModalVisible(!isNoteModalVisible);
  };

  const openEditNoteModal = () => {
    setselectedNoteItem(item);
    setNoteModalVisible(true);
  };

  const handleNotePress = async () => {
    if (isWorkflowStepNote) {
      setStepNoteAlertVisible(true);
      return;
    }
    if (!canEditCustomerNotes) return;
    openEditNoteModal();
  };

  const closeMessageModal = () => {
    setShowMessageModal(false)
  };

  const handleDeleteAndReCreateNote = async () => {
    
    const uuidNo = await generateUuidGlobal();
    await deleteNoteAsync(item?.note_id, uuidNo);
    await deleteNoteOffline(item?.note_id);
    when?.(item?.note_id);
    
    closeMessageModal();
    onReCreateNote?.();
  };

  const handleReCreateNote = () => {
    closeMessageModal();
    onReCreateNote?.();
  };

  const handleDeletenote = noteId => {
    if (!canDeleteCustomerNotes) return;
    setNoteDeleteModal(true);
  };

  const handleOpenModal = (itemId, position) => {
    setSelectedItemId(itemId);
    setIconPosition(position);
    setNotesHistoryModalVisible(true);
  };

  
  useEffect(() => {
    if (!item?.userDetails) {
      setTechAvatar('');
      return;
    }
 
    try {
      const details =
        typeof item.userDetails === 'string'
          ? JSON.parse(item.userDetails)
          : item.userDetails;
      const name = details?.full_name || details?.fullname || `${details?.first_name} ${details?.last_name}`
      setTechAvatar(name ?? '');
    } catch (e) {
      setTechAvatar('');
    }
  }, [item?.userDetails]);

  EsLintIssue && handleOpenModal();

  const handleCloseModal = () => {
    setSelectedItemId('');
    setNotesHistoryModalVisible(false);
  };
useEffect(() => {
  const fetchUser = async () => {
    try {
      const techCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID]
      if (userDetailsObj?.technician_code === techCode) {
        setNotesTechEdit(true);
      } else {
        setNotesTechEdit(false);
      }
    } catch (e) {
      console.error('Error fetching user:', e);
    }
  };

  fetchUser();
}, [userDetailsObj]);

  const extractedNote = extractNoteDescription(item?.note || item?.content)

  return (
    <View>
      <View
        key={index}
        style={
          WoDetailsStyles.NotesDisplayMainView
        }>
        <Pressable
        testID={isWorkflowStepNote ? work_order_test_ids.work_order_step_note_card(item?.note_id) : work_order_test_ids.work_order_notes_card_click}
        accessible={true}
        accessibilityLabel={isWorkflowStepNote ? work_order_test_ids.work_order_step_note_card(item?.note_id) : work_order_test_ids.work_order_notes_card_click}
          style={{
            borderRadius: 3,
            padding: 7,
            borderWidth: 1,
            borderColor: Colors.gray4,
          }}
          onLongPress={() => handleLongPress(item?.id)}
          delayLongPress={1000}
          onPressOut={handlePressOut}
          onPress={handleNotePress}>
          <View style={WoDetailsStyles.IconNoteView}>
            <View style={[WoDetailsStyles.threeiconsView, styles.headerRow]}>
              <View style={[WoDetailsStyles.oneView, styles.headerLeft]}>
                {techAvatar ? (
                  <Avatar.Text
                    size={30}
                    label={getInitials(techAvatar)}
                    style={{ backgroundColor: '#dddddd', marginRight: 3 }}
                    labelStyle={{ color: 'black' }}
                  />
                ) : (
                  <UserCircleIcon
                    width={theme.iconSize.xl}
                    height={theme.iconSize.xl}
                  />
                )}

                <View style={styles.itemTitle}>
                  <Text
                    style={[WoDetailsStyles.NoteSubjectView(fontSize), styles.authorName]}
                    numberOfLines={1}>
                    {techAvatar}
                  </Text>
                  {isWorkflowStepNote ? (
                    <View
                      testID={work_order_test_ids.work_order_step_note_label(item?.note_id)}
                      accessibilityLabel={work_order_test_ids.work_order_step_note_label(item?.note_id)}
                      style={styles.stepChip}>
                      <Text style={styles.stepChipText} numberOfLines={1}>
                        {Strings.STEP_NOTE_CHIP}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.itemYou(fontSize)}></Text>
                  )}
                </View>
              </View>

              <View style={[WoDetailsStyles.oneView, styles.dateBlock]}>
                <View style={WoDetailsStyles.itemDateView}>
                  <Text style={WoDetailsStyles.reqDatesTxt(fontSize)}>
                    {moment(item?.modified_date).format(YEARMONTHDATE.MMDDYYYY)}{' '}
                    - {moment(item?.modified_date).format(YEARMONTHDATE.HHMMA)}
                  </Text>
                </View>

                {showDeleteIcon && canDeleteCustomerNotes && (
                  <Pressable testID={notes_test_ids.note_delete_button}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.note_delete_button}
                    onPress={() => handleDeletenote(item.note_id)}>
                    <Icon
                      name={IconNames.TRASH}
                      size={theme.iconSize.px22}
                      color={Colors.shadow}
                      style={{ marginTop: 4 }}
                    />
                  </Pressable>
                )}
              </View>
            </View>
          </View>

          {notesViewExpanded === true && (
            <View style={styles.custContentView}>
              <View style={WoDetailsStyles.NotesDetailMainView}>
                {item?.content ? (
                  numberOfLinesTwo === true ? (
                    <Text
                      style={WoDetailsStyles.NotesDetailItemTextView(
                        fontSize,
                        orientation,
                      )}>
                      {extractedNote}
                    </Text>
                  ) : (
                    <Text
                      style={WoDetailsStyles.NotesDetailItemTextView(
                        fontSize,
                        orientation,
                      )}>
                      {extractedNote}
                    </Text>
                  )
                ) : numberOfLinesTwo === true ? (
                  <Text
                    style={WoDetailsStyles.NotesDetailItemTextView(
                      fontSize,
                      orientation,
                    )}>
                    {extractedNote}
                  </Text>
                ) : (
                  <Text
                    style={WoDetailsStyles.NotesDetailItemTextView(
                      fontSize,
                      orientation,
                    )}>
                    {extractedNote}
                  </Text>
                )}
              </View>
            </View>
          )}
        </Pressable>
      </View>

      {lock ? (
        <View />
      ) : (
        notesHistoryModalVisible && (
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
        )
      )}

      {noteDeleteModal && (
        <NoteDeleteModal
          props={() => setNoteDeleteModal(false)}
          props3={noteDeleteModal}
          when={when}
          owner={item?.owner}
          noteId={item?.note_id}
          content={extractedNote}
          navigation={navigation}
          params={params}
          onClose={handleCloseModal}
          wholeNoteItem={item}
        />
      )}

      {stepNoteAlertVisible && (
        <ShowMessageModal
          messageModalVisible={stepNoteAlertVisible}
          handleMessageModal={() => setStepNoteAlertVisible(false)}
          showMessage={Strings.STEP_NOTE_WORKFLOW_ONLY}
          multipleActions={false}
          primaryResponseButton={'Ok'}
        />
      )}

      {showMessageModal && (
        <ShowMessageModal
          messageModalVisible={!!showMessageModal}
          showMessage={
            'This note is missing closing delimiter or is not properly formatted and connot be safely edited.Please recreate it or contact your administrator. Deleting it will not remove from the attached fields.'
          }
          multipleActions={true}
          secondaryResponseButton={'Delete and Re-Create Note'}
          primaryResponseButton={'Re-Create Note'}
          closeModal={handleDeleteAndReCreateNote}
          handleMessageModal={handleReCreateNote}
          secondaryButtonIcon={DeleteIcon}
          primaryButtonIcon={AddIconSvg}
        />
      )}

     {isNoteModalVisible &&  NotesTechEdit && (
        <AddEditNoteNewModal
          NoteModalVisible={isNoteModalVisible}
          handleNoteModal={toggleModal}
          sono={params?.sono}
          route={params}
          params={params}
          item={selectedNoteItem}
          flag={false} // Add flag: true to params
          isDetailsNotes={isDetailsNotes}
          navigateTwoStop={true}
          handleDetailsSelectedNoteId={handleDetailsSelectedNoteId}
          newFigmaScreens={newFigmaScreens.NotesScreenVersion}
          when={when}
          postEditGoBack={postEditGoBack}
          isCustomerNotes={isCustomerNotes}
          custNo={custNo}
          customerName={customerName}
          isEdited={isEdited}
          handleinstantNotePush={handleinstantNotePush}
          handleCustomerSelectedNoteId={handleCustomerSelectedNoteId}
        />
      )}
    </View>
  );
};
const styles = StyleSheet.create({
  chatUserImage: iconSize => ({
    height: scaleIconBox(theme.iconSize.px25),
    width: scaleIconBox(theme.iconSize.px25),
  }),
  custContentView: { marginTop: 3 },
  headerLeft: { flexShrink: 1 },
  authorName: { flexShrink: 1 },
  // The author name gives way, not the "Step" label.
  stepChip: {
    flexShrink: 0,
    marginLeft: 6,
    marginTop: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: theme.radius.sm,
    backgroundColor: Colors.blue_1,
  },
  stepChipText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xxs,
    color: Colors.blue_8,
  },
  itemYou: fontSize => ({ marginLeft: 10 }),
  itemTitle: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  // At large text the date/time drops under the author instead of running
  // off the card.
  headerRow: { flexWrap: 'wrap', rowGap: 2 },
  dateBlock: { marginLeft: 'auto' },
});

export default NotesItem;
