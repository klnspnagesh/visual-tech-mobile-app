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
import {WorkFlowModalStyles} from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import CustomButton from '../../../components/atoms/CustomButton';
import {ModalPositions} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';

const NoteDeleteModal = ({when, onClose, ...props}) => {
  const {fontSize, iconSize} = useFontSize();
  console.log(props, 'lineprops');

  const deleteNote = async noteId => {
    console.log(noteId, 'line242');
    let res = await deleteNoteAsync(noteId);
    console.log(res, 'line343');
    props?.navBack && props?.navigation.goBack();

    onClose(false);
    props.props(false);
    when(noteId);
  };

  return (
    <Modal
      animationType={ModalPositions.FADE}
      transparent={true}
      propagateSwipe={true}
      visible={props.props3}>
      <TouchableOpacity
        // onPress={handleDeleteTagModal}
        style={WorkFlowModalStyles.modalfirst}>
        <View style={WorkFlowModalStyles.centeredView}>
          <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView}>
            <View style={WorkFlowModalStyles.DelTAGmodalView}>
              <View style={WorkFlowModalStyles.completeWoView}>
                <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                  {Strings.DELETEDESC}
                </Text>
                <View>
                  <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                    <Text
                      numberOfLines={2}
                      style={NoteDelete2Styles.custdescTxtStyle(fontSize)}>
                      {'    ' + props.content}
                    </Text>
                    <Text style={{color: Colors.red}}> ?</Text>
                  </Text>
                </View>
              </View>
              <View>
                <View style={WorkFlowModalStyles.buttons}>
                  <CustomButton
                    btnStyle={WorkFlowModalStyles.customButton2}
                    text={Strings.DELETION}
                    textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                    onClick={() => deleteNote(props.noteId)}
                    // onClick={DeleteTag}
                  />
                  <CustomButton
                    btnStyle={WorkFlowModalStyles.customButton}
                    text={Strings.CANCEL}
                    textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                    onClick={props.props}
                    // onClick={handleDeleteTagModal}
                  />
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

export default NoteDeleteModal;
