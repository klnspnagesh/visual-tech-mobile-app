import React from 'react';
import {View, Text, Modal,Pressable} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {ADDEDITNOTE} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import NotesHistoryModal from '../../notes/modals/NotesHistoryModal';
import NoteDeleteModal from './NoteDeteleModal';
import {WoDetailsStyles} from '../../workorderdetails/WoDetailsStyles';
import Strings from '../../../utils/Strings';
import styles from './NoteDeleteModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes, increaseIconSize} from '../../../utils/Values';
import {useFontSize} from '../../../components/FontSizeContext';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { notes_test_ids } from '../../../utils/AutomationTestId';

const NoteEditDeleteModal = ({
  visible,
  onClose,
  iconPosition,
  item,
  params,
  action,
  when,
  isDetailsNotes,
  handleDetailsSelectedNoteId,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const modalTopPosition = iconPosition - 29;
  const navigation = useNavigation();
  const [NoteshistoryModal, setNoteshistoryModal] = React.useState(false);
  const [noteDeleteModal, setNoteDeleteModal] = React.useState(false);
  const [userID, setuserID] = React.useState();
  const noteEditDeleteHeight = 85;
  const noteEditModalHeight = 50;

  const handleCloseFun = () => {
    setNoteshistoryModal(false);
  };

  React.useEffect(() => {
    (async () => {
      const user = useLoginDetailsStore.getState()?.[Strings.EMPID];;
      setuserID(parseInt(user, 10));
    })();
  }, []);

  const actionStyles = action ? styles.modalContent5 : styles.modalContent6;
  return (
    <View>
      <Modal visible={visible} animationType="fade" transparent supportedOrientations={['portrait', 'landscape']}>
        <Pressable
          testID={notes_test_ids.note_edit_delete_backdrop}
          accessible={true}
          accessibilityLabel={notes_test_ids.note_edit_delete_backdrop}
          activeOpacity={1}
          style={styles.modalContainer5}
          onPress={onClose}>
          <View
            style={[
              actionStyles,
              {
                top: modalTopPosition,
                height:
                  userID === item?.owner
                    ? noteEditDeleteHeight
                    : noteEditModalHeight,
              },
            ]}>
            {userID === item?.owner && (
              <Pressable
                testID={notes_test_ids.note_edit_delete_edit}
                accessible={true}
                accessibilityLabel={notes_test_ids.note_edit_delete_edit}
                hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}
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
                    },
                    navigation: navigation,
                  });
                }}>
                <View style={WoDetailsStyles.iconandText}>
                  <Icon
                    name="pencil"
                    size={increaseIconSize(IconSizes.SMALL, iconSize)}
                  />
                  <Text style={WoDetailsStyles.editText(fontSize)}>
                    {Strings.EDITION}
                  </Text>
                </View>
              </Pressable>
            )}
            {userID === item?.owner && (
              <Pressable
                testID={notes_test_ids.note_edit_delete_delete}
                accessible={true}
                accessibilityLabel={notes_test_ids.note_edit_delete_delete}
                onPress={() => setNoteDeleteModal(true)} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                <View style={WoDetailsStyles.iconandText}>
                  <Icon
                    name="trash"
                    size={increaseIconSize(IconSizes.SMALL, iconSize)}
                  />
                  <Text style={WoDetailsStyles.deleteText(fontSize)}>
                    {Strings.DELETION}
                  </Text>
                </View>
              </Pressable>
            )}

            <Pressable
              testID={notes_test_ids.note_edit_delete_history}
              accessible={true}
              accessibilityLabel={notes_test_ids.note_edit_delete_history}
              onPress={() => setNoteshistoryModal(true)} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
              <View style={WoDetailsStyles.iconandText3}>
                <Icon
                  name="book"
                  size={increaseIconSize(IconSizes.SMALL, iconSize)}
                  style={WoDetailsStyles.mtop}
                />
                <Text style={WoDetailsStyles.editText(fontSize)}>
                  {Strings.HISTORY}
                </Text>
              </View>
            </Pressable>
          </View>
        </Pressable>
        <NotesHistoryModal
        handleNotesHistoryModal={() => {
          handleCloseFun();
          onClose;
        }}
        handleModal={NoteshistoryModal}
        navigation={navigation}
        params={item}
        dateCreated={item?.date_created}
        onClose={onClose}
      />

      <NoteDeleteModal
        props={() => setNoteDeleteModal(false)}
        props3={noteDeleteModal}
        when={(i)=>{when(i)}}
        owner={item?.owner}
        noteId={item?.id}
        content={item?.content}
        navigation={navigation}
        params={params}
        onClose={onClose}
        wholeNoteItem={item}
      />
      </Modal>
    
    </View>
  );
};

export default NoteEditDeleteModal;
