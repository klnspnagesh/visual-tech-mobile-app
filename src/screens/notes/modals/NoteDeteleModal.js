import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import NoteDelete2Styles from './NoteDeleteModalStyles';
import CustomText from '../../../components/atoms/CustomText';
import {deleteNoteAsync} from '../../../services/NotesService';
import Strings from '../../../utils/Strings';
import styles from './NoteDeleteModalStyles';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {NOTES} from '../../../utils/constants';

const NoteDeleteModal = ({...props}) => {
  const deleteNote = async noteId => {
    await deleteNoteAsync(noteId);
    props.props();
    SubNavigation({
      to: NOTES,
      params: {...props.params, flag: true}, // Add the flag in the params object
      navigation: props.navigation,
    });
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      propagateSwipe={true}
      visible={props.props3}>
      <TouchableOpacity
        style={NoteDelete2Styles.mainView}
        onPress={props.props}>
        <TouchableWithoutFeedback>
          <View style={NoteDelete2Styles.modalView}>
            <View style={NoteDelete2Styles.ImageGalleryView}>
              <View style={NoteDelete2Styles.fisrtView}>
                <CustomText
                  txtStyle={NoteDelete2Styles.ImageGallerytxt}
                  text={Strings.AREYOUSUREDELETE}
                />
              </View>
            </View>
            <View>
              <Text
                numberOfLines={2}
                style={NoteDelete2Styles.custdescTxtStyle}>
                {'    ' + props.content}
              </Text>
            </View>
            <View style={styles.buttonContainerView4}>
              <View style={styles.buttonContainer4}>
                <TouchableOpacity onPress={() => deleteNote(props.noteId)}>
                  <View style={NoteDelete2Styles.button2View}>
                    <Text style={NoteDelete2Styles.button2Text}>Yes</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity onPress={props.props}>
                  <View style={NoteDelete2Styles.button1View}>
                    <Text style={NoteDelete2Styles.button1Text}>No</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </TouchableOpacity>
    </Modal>
  );
};

export default NoteDeleteModal;
