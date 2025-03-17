import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import NoteDelete2Styles from './NoteDeleteModalStyles';
import {deleteNoteAsync, deleteNoteOffline} from '../../../services/NotesService';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import CustomButton from '../../../components/atoms/CustomButton';
import {ModalPositions} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import { generateUuidGlobal } from '../../../services/Uuid';

const NoteDeleteModal = ({when, onClose, ...props}) => {
  const {fontSize} = useFontSize();

  const deleteNote = async noteId => {
    const uuidNo = await generateUuidGlobal();
    let res = await deleteNoteAsync(noteId , uuidNo);
    let resOffline = await deleteNoteOffline(noteId);

    props?.navBack && props?.navigation.goBack();

    onClose(false);
    props.props(false);
    when(noteId);
  };


  

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={props.props3}>
      <TouchableOpacity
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
                  />
                  <CustomButton
                    btnStyle={WorkFlowModalStyles.customButton}
                    text={Strings.CANCEL}
                    textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                    onClick={props.props}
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
