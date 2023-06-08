import React from 'react';
import { View, Text, Modal, TouchableOpacity, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ADDEDITNOTE } from '../../../utils/constants';
import { SubNavigation } from '../../../navigation/SubNavigation';
import NotesHistoryModal from '../../notes/modals/NotesHistoryModal';
import NoteDeleteModal from './NoteDeteleModal';
import { WoDetailsStyles } from '../../workorderdetails/WoDetailsStyles';
import Strings from '../../../utils/Strings';
import styles from './NoteDeleteModalStyles';
const HistoryImg = '../../../assets/Images/history.png';
const DeleteImg = '../../../assets/Images/Delete.png';
const PencilImg = '../../../assets/Images/pencil.png';

const NoteEditDeleteModal = ({ visible, onClose, iconPosition, item, params, action }) => {
  const modalTopPosition = iconPosition - 29;
  const navigation = useNavigation();
  const [NoteshistoryModal, setNoteshistoryModal] = React.useState(false);
  const [noteDeleteModal, setNoteDeleteModal] = React.useState(false);

  const handleCloseFun = () => {
    setNoteshistoryModal(false);
  };

  const actionStyles = action ? styles.modalContent5 : styles.modalContent6;

  return (
    <View>
      <Modal visible={visible} animationType="fade" transparent>
        <TouchableOpacity activeOpacity={1} style={styles.modalContainer5} onPress={onClose}>
          <View style={[actionStyles, { top: modalTopPosition }]}>

            {action && (
              <TouchableOpacity onPress={() => {
                const { date_created, ...newItem } = item;
                SubNavigation({
                  to: ADDEDITNOTE,
                  params: {
                    ...params,
                    item: newItem,
                    flag: false, // Add flag: true to params
                  },
                  navigation: navigation,
                });
              }}>
                <View style={WoDetailsStyles.iconandText}>
                  <Image source={require(PencilImg)} style={WoDetailsStyles.histImage} />
                  <Text style={WoDetailsStyles.editText}>{Strings.EDITION}</Text>
                </View>
              </TouchableOpacity>
            )}
            {action && (
              <TouchableOpacity onPress={() => setNoteDeleteModal(true)}>
                <View style={WoDetailsStyles.iconandText}>
                  <Image source={require(DeleteImg)} style={WoDetailsStyles.histImage} />
                  <Text style={WoDetailsStyles.deleteText}>{Strings.DELETION}</Text>
                </View>
              </TouchableOpacity>
            )}

            <TouchableOpacity onPress={() => setNoteshistoryModal(true)}>
              <View style={WoDetailsStyles.iconandText3}>
                <Image source={require(HistoryImg)} style={WoDetailsStyles.histImage} />
                <Text style={WoDetailsStyles.editText}>{Strings.HISTORY}</Text>
              </View>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
      <NotesHistoryModal
        handleNotesHistoryModal={() => handleCloseFun()}
        handleModal={NoteshistoryModal}
        navigation={navigation}
        params={item}
        dateCreated={item.date_created}
      />

      <NoteDeleteModal
        props={() => setNoteDeleteModal(false)}
        props3={noteDeleteModal}
        owner={item.owner}
        noteId={item.id}
        content={item.content}
        navigation={navigation}
        params={params}
      />
    </View>
  );
};

export default NoteEditDeleteModal;
