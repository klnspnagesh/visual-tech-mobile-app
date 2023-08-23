import React from 'react';
import {View, Text, Modal, TouchableOpacity, Image} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {ADDEDITNOTE} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {WoDetailsStyles} from '../../workorderdetails/WoDetailsStyles';
import Strings from '../../../utils/Strings';
import styles from './NoteDeleteModalStyles';
const AddMainImg = '../../../assets/Images/AddMain.png';
import NotesSearchModal from '../../notes/modals/NotesSearchModal';

const NoteSearchHeaderModal = ({
  visible,
  onClose,
  iconPosition,
  params,
  screenName,
}) => {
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
          <View style={[styles.modalContent4, {top: modalTopPosition}]}>
            <TouchableOpacity
              onPress={() => {
                SubNavigation({
                  to: ADDEDITNOTE,
                  params: {...params, flag: true, action: screenName}, // Add flag: true to params
                  navigation: navigation,
                });
              }}>
              <View style={WoDetailsStyles.iconandText2}>
                <Image
                  source={require(AddMainImg)}
                  style={WoDetailsStyles.addImage2}
                />
                <Text style={WoDetailsStyles.addText2}>{Strings.ADDTION}</Text>
              </View>
            </TouchableOpacity>
            {/*Note*** Need this below functionality for global search in Future as referance*/}

            {/*
            const VectorSearchImg = '../../../assets/Images/Vectorsearch.png';
            <TouchableOpacity onPress={() =>setNoteshistoryModal(true)}>
              <View style={WoDetailsStyles.iconandText3}>
                <Image
                  source={require(VectorSearchImg)}
                  style={WoDetailsStyles.searchImage}
                />
                <Text style={WoDetailsStyles.editText}>{Strings.SEARCH}</Text>
              </View>
            </TouchableOpacity> */}
          </View>
        </TouchableOpacity>
      </Modal>

      <NotesSearchModal
        handleNotesHistoryModal={() => handleCloseFun()}
        handleModal={NoteshistoryModal}
        navigation={navigation}
        params={params}
      />
    </View>
  );
};

export default NoteSearchHeaderModal;
