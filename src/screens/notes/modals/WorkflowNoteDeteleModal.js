import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
} from 'react-native';
import {
  deleteNoteAsync,
  deleteNoteOffline,
  UpdateForDeleteNote,
} from '../../../services/NotesService';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import CustomButton from '../../../components/atoms/CustomButton';
import {ModalPositions} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import {generateUuidGlobal} from '../../../services/Uuid';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { Varaitions } from '../../../utils/constants';

const WorkflowNoteDeleteModal = ({onClose, ...props}) => {
  const {fontSize } = useFontSize();
    const orientation = HandleModeChange();



  const decisionMaking = async (noteId, referenceId, referenceType) => {
    const uuidNo = await generateUuidGlobal();
            // if (res) {
    await props?.removeNoteForStep(noteId, referenceId, referenceType);
    // }
    let res = await deleteNoteAsync(noteId, uuidNo);
    let res2 = await deleteNoteOffline(noteId);
    let res3 = await UpdateForDeleteNote(noteId);


    props.props(false);
  };

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={props.props3}>
      <Pressable onPress={props.props} style={WorkFlowModalStyles.modalfirst}>
        <View style={WorkFlowModalStyles.centeredView}>
          <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView(orientation)}>
            <View style={WorkFlowModalStyles.DelTAGmodalView}>
              <View style={WorkFlowModalStyles.completeWoView}>
                <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                  {Strings.DELETEDESC1}
                </Text>
                  <View
                    style={{
                      maxHeight:
                        orientation === Varaitions.LANDSCAPE ? '70%' : 'auto',
                    }}>
                    <Text
                      style={WorkFlowModalStyles.deletetagname(fontSize)}
                      numberOfLines={5}>
                      {'    ' + props.content}
                      <Text style={{color: Colors.red}}> ?</Text>
                    </Text>
                  </View>
              </View>
              <View>
                <View style={WorkFlowModalStyles.buttons}>
                  <CustomButton
                    btnStyle={WorkFlowModalStyles.customButton}
                    text={Strings.CANCEL}
                    onClick={props.props}
                    textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                    imageUrl={require('../../../assets/Images/AddMain.png')}
                    imageStyle={{
                      transform: [{ rotate: '45deg' }],
                      height: 18,
                      width: 18,
                      marginTop: 1,
                      marginLeft: 1,
                    }}
                  />
                  <CustomButton
                    btnStyle={WorkFlowModalStyles.customButton}
                    text={Strings.DELETE}
                    onClick={() =>
                      decisionMaking(
                        props?.noteId,
                        props?.workOrderWorkflowId,
                        props?.workOrderStepId,
                      )
                    }
                    textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                    imageUrl={require('../../../assets/Images/trash.png')}
                    imageStyle={{
                      height: 18,
                      width: 18,
                      marginLeft: 1,
                      marginLeft: 3,
                    }}
                  />
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </Pressable>
    </Modal>
  );
};

export default WorkflowNoteDeleteModal;
