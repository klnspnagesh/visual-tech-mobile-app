import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Vibration,
  Alert,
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
import {ADDEDITNOTE, EMP_NAME} from '../../utils/constants';
import {useNavigation} from '@react-navigation/native';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {useFontSize} from '../../components/FontSizeContext';
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';

const NotesItem = ({
  item,
  params,
  action,
  refresh,
  selectedNoteId,
  isCustomerName,
  isCustomerNotes,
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
  // route,
}) => {
  console.log(params, 'lineasd');
  const {fontSize, iconSize} = useFontSize();
  const [notesViewExpanded] = useState(true);
  const [showDeleteIcon, setShowDeleteIcon] = useState(false);
  const [noteDeleteModal, setNoteDeleteModal] = React.useState(false);
  // const [notesViewExpanded, setNotesViewExpanded] = useState(false);
  const [notesHistoryModalVisible, setNotesHistoryModalVisible] =
    useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [name, setname] = useState('');
  const [iconPosition, setIconPosition] = useState(0);
  const [isNoteModalVisible, setNoteModalVisible] = React.useState(false);
  const [selectedNoteItem, setselectedNoteItem] = useState('');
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
    }, 5000); // 10 seconds in milliseconds
  };

  const toggleModal = () => {
    setNoteModalVisible(!isNoteModalVisible);
  };

  // useEffect(() => {
  //   // Define an asynchronous function to fetch user from storage
  //   const getUserFromStorage = async () => {
  //     const employeeName = await getUserFromStorageAsync(Strings.EMP_NAME);

  //   };

  //   // Call the asynchronous function
  //   getUserFromStorage();
  // }, []);

  const handleDeletenote = noteId => {
    setNoteDeleteModal(true);
  };

  const handleOpenModal = (itemId, position) => {
    setSelectedItemId(itemId);
    setIconPosition(position);
    setNotesHistoryModalVisible(true);
  };

  const getUserFromStorage = React.useCallback(async () => {
    const name = await getUserFromStorageAsync(EMP_NAME);
    setname(name);
  }, []);

  React.useEffect(() => {
    getUserFromStorage();
  }, [getUserFromStorage]);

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
          selectedNoteId === item?.note_id && styles.SelectedNote,
        ]}>
        <TouchableOpacity
          onLongPress={() => handleLongPress(item.id)}
          delayLongPress={1000}
          onPressOut={handlePressOut}
          onPress={() => {
            const {date_created, ...newItem} = item;
            // Alert.alert(item);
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
            //     postEditGoBack: postEditGoBack,
            //     isCustomerNotes: isCustomerNotes,
            //     custNo: custNo,
            //     customerName: customerName,
            //     isEdited: true,
            //     handleinstantNotePush: handleinstantNotePush,
            //     handleCustomerSelectedNoteId: handleCustomerSelectedNoteId,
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
                      ? require('../../assets/Images/ChatUser.png')
                      : require('../../assets/Images/ChatUser.png')
                  }
                  // size={10}
                  style={styles.chatUserImage(iconSize)}
                  color={Colors.shadow}
                />

                <View style={styles.itemTitle}>
                  <Text
                    style={WoDetailsStyles.NoteSubjectView(fontSize)}
                    numberOfLines={1}>
                    {name}
                  </Text>
                  <Text style={styles.itemYou(fontSize)}>
                    {/* {+item?.owner === +id && <Text>(You)</Text>} */}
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
                    {moment(item?.created_date).format(YEARMONTHDATE.MMDDYYYY)}{' '}
                    - {moment(item?.created_date).format(YEARMONTHDATE.HHMMA)}
                  </Text>
                </View>

                {showDeleteIcon && (
                  <TouchableOpacity
                    onPress={() => handleDeletenote(item.note_id)}>
                    <Icon
                      name={IconNames.TRASH}
                      size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                      color={Colors.shadow}
                      style={{marginTop: 4}}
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
                  numberOfLinesTwo === true ? (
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
                ) : // <Text
                //   numberOfLines={2}
                //   style={WoDetailsStyles.NotesDetailTextView(fontSize)}>
                //   {item?.notes}
                // </Text>
                numberOfLinesTwo === true ? (
                  <Text
                    style={WoDetailsStyles.NotesDetailTextView(fontSize)}
                    numberOfLines={2}>
                    {item?.notes}
                  </Text>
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
        noteId={item?.note_id}
        content={item?.notes}
        navigation={navigation}
        params={params}
        onClose={handleCloseModal}
      />

      <AddEditNoteNewModal
        // propsNote={() => setAddEditNoteModal(false)}
        // props3={AddEditNoteModal}
        // params={addEditNoteParams}
        // flag={true}
        NoteModalVisible={isNoteModalVisible}
        // handleNoteModal={() => setNoteModalVisible(false)} // Close modal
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
        isEdited={true}
        handleinstantNotePush={handleinstantNotePush}
        handleCustomerSelectedNoteId={handleCustomerSelectedNoteId}
      />
    </View>
  );
};
const styles = StyleSheet.create({
  chatUserImage: iconSize => ({
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    width: increaseIconSize(IconSizes.LARGE, iconSize),
  }),
  custContentView: {marginTop: 3},
  itemYou: fontSize => ({marginLeft: 10}),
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

export default NotesItem;
