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
} from '../../utils/Values';
import Colors from '../../utils/Colors';

// import NoteDeleteModal from '../notes/modals/NoteDeteleModal';

import {SubNavigation} from '../../navigation/SubNavigation';
import {ADDEDITNOTE, EMP_NAME} from '../../utils/constants';
import {useNavigation} from '@react-navigation/native';
import WorkflowNoteDeleteModal from '../notes/modals/WorkflowNoteDeteleModal';
import {useFontSize} from '../../components/FontSizeContext';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';

const WorkflowNoteItem = ({
  item,
  stepItem,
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
  // const [notesViewExpanded, setNotesViewExpanded] = useState(false);
  const [notesHistoryModalVisible, setNotesHistoryModalVisible] =
    useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [iconPosition, setIconPosition] = useState(0);
  const [techname, settechName] = React.useState('');
  const [isNoteModalVisible, setNoteModalVisible] = React.useState(false);
  const [selectedNoteItem, setselectedNoteItem] = useState('');

  const navigation = useNavigation();

  const getTechName = async () => {
    const name = await getUserFromStorageAsync(EMP_NAME);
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
    }, 7000); // 10 seconds in milliseconds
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
    // item.notes = '';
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
          // onLongPress={() => handleLongPress(item.id)}
          onLongPress={() => handleLongPress(item)}
          onPressOut={handlePressOut}
          onPress={() => {
            const {date_created, ...newItem} = item;

            setNoteModalVisible(!isNoteModalVisible);
            setselectedNoteItem(item);

            // SubNavigation({
            //   to: ADDEDITNOTE,
            //   params: {
            //     ...params,
            //     item: newItem,
            //     flag: false, // Add flag: true to params
            //     isDetailsNotes: isDetailsNotes,
            //     navigateTwoStop: true,
            //     handleDetailsSelectedNoteId: handleDetailsSelectedNoteId,
            //     newFigmaScreens: newFigmaScreens.NotesScreenVersion,
            //     when: when,
            //     isWorkflows: true,
            //     sono: sono,
            //     customerName: 'WorkflowStep',
            //     editNoteForStepSoftReload: editNoteForStepSoftReload,
            //   },

            //   navigation: navigation,
            // });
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
                    {item?.title ? item.title : techname}
                  </Text>
                  <Text style={styles.itemYou(fontSize)}>
                    {/* {+item?.owner === +id && <Text>(You)</Text>} */}
                    {+item?.owner === +id}
                  </Text>
                </View>
                {/* <Text style={WoDetailsStyles.NoteSubjectView} numberOfLines={1}>
                  {item?.title}
                  <Text>{+item?.owner === +id && <Text>(You)</Text>}</Text>
                </Text> */}
              </View>

              <View style={WoDetailsStyles.oneView}>
                <View style={WoDetailsStyles.itemDateView}>
                {item?.modified_date ? (
                  <Text style={WoDetailsStyles.reqDatesTxt(fontSize)}>
                    {moment(item?.modified_date).format(YEARMONTHDATE.MMDDYYYY)}{' '}
                    - {moment(item?.modified_date).format(YEARMONTHDATE.HHMMA)}
                  </Text>
                ) : (
                  <Text style={WoDetailsStyles.reqDatesTxt(fontSize)}>
                    {moment(item?.date_created).format(YEARMONTHDATE.MMDDYYYY)}{' '}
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

      <WorkflowNoteDeleteModal
        props={() => setNoteDeleteModal(false)}
        props3={noteDeleteModal}
        content={item?.content || item?.note}
        navigation={navigation}
        onClose={handleCloseModal}
        referenceId={item?.reference_id}
        referenceType={item?.reference_type}
        // workOrderWorkflowId={item?.workorder_workflow_id}
        // workOrderStepId={item?.workorder_step_id}
        noteId={item?.note_id ? item?.note_id : item?.id}
        removeNoteForStep={removeNoteForStep}
      />

      <AddEditNoteNewModal
        // propsNote={() => setAddEditNoteModal(false)}
        // props3={AddEditNoteModal}
        // params={addEditNoteParams}
        // flag={true}
        NoteModalVisible={isNoteModalVisible}
        refreshdiscription={selectedNoteItem?.note}
        // handleNoteModal={() => setNoteModalVisible(false)} // Close modal
        handleNoteModal={toggleModal}
        sono={sono}
        route={params}
        params={params}
        item={selectedNoteItem}
        flag={false} // Add flag: true to params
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
  itemTitle: {flexDirection: 'row'},
  SelectedNote: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: 'center',
    padding: 10,
    // backgroundColor: '#E9EBEC',
    width: '98%',
    borderRadius: 4,
  },
});

export default WorkflowNoteItem;
