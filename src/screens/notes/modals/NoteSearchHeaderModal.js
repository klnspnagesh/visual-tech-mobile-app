import React from 'react';
import {View, Text, Modal, TouchableOpacity, Image} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {ADDEDITNOTE} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import NotesHistoryModal from '../../notes/modals/NotesHistoryModal';
import {WoDetailsStyles} from '../../workorderdetails/WoDetailsStyles';
import Strings from '../../../utils/Strings';
import styles from './NoteDeleteModalStyles';
const AddMainImg = '../../../assets/Images/add_main.png';
const VectorSearchImg = '../../../assets/Images/Vectorsearch.png';

const NoteSearchHeaderModal = ({visible, onClose, iconPosition, params}) => {
  const modalTopPosition = iconPosition - 29;
  const navigation = useNavigation();
  const [NoteshistoryModal, setNoteshistoryModal] = React.useState(false);

  const handleCloseFun = () => {
    setNoteshistoryModal(false);
  };

  return (
    <View>
      <Modal visible={visible} animationType="fade" transparent>
        <TouchableOpacity
          activeOpacity={1}
          style={styles.modalContainer3}
          onPress={onClose}>
          <View style={[styles.modalContent3, {top: modalTopPosition}]}>
            <TouchableOpacity
              onPress={() => {
                SubNavigation({
                  to: ADDEDITNOTE,
                  params: {...params, flag: true}, // Add flag: true to params
                  navigation: navigation,
                });
              }}>
              <View style={WoDetailsStyles.iconandText2}>
                <Image
                  source={require(AddMainImg)}
                  style={WoDetailsStyles.addImage}
                />
                <Text style={WoDetailsStyles.addText}>{Strings.ADDTION}</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity>
              <View style={WoDetailsStyles.iconandText3}>
                <Image
                  source={require(VectorSearchImg)}
                  style={WoDetailsStyles.searchImage}
                />
                <Text style={WoDetailsStyles.editText}>{Strings.SEARCH}</Text>
              </View>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
      <NotesHistoryModal
        handleNotesHistoryModal={() => handleCloseFun()}
        handleModal={NoteshistoryModal}
        navigation={navigation}
        params={''}
        dateCreated={''}
      />
    </View>
  );
};

export default NoteSearchHeaderModal;
