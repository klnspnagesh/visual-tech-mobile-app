import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import NoteDelete2Styles from './NoteDeleteModalStyles';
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
import NetInfo from '@react-native-community/netinfo';
import {useFontSize} from '../../../components/FontSizeContext';
import {generateUuidGlobal} from '../../../services/Uuid';
import { WorkOrderUseContext } from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';

const WorkflowNoteDeleteModal = ({onClose, ...props}) => {
  const [internetConnection, setinternetConnection] = React.useState(true);
  const {fontSize, iconSize} = useFontSize();
  const {handleworkflowStepNoteDeleteUpdate} = WorkOrderUseContext();

  NetInfo.fetch().then(state => {
    setinternetConnection(!state.isConnected);
  });

  const decisionMaking = async (
    noteId,
    referenceId,
    referenceType,
  ) => {
    const uuidNo = await generateUuidGlobal();
    let res = await deleteNoteAsync(noteId, uuidNo);
    let res2 = await deleteNoteOffline(noteId);
    let res3 = await UpdateForDeleteNote(noteId);
    handleworkflowStepNoteDeleteUpdate();

    if (res) {
      props?.removeNoteForStep(noteId, referenceId, referenceType);
    }
    props.props(false);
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
                  {Strings.DELETEDESC1}
                </Text>
                <View>
                  <Text style={WorkFlowModalStyles.deletetagname}>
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
                    btnStyle={WorkFlowModalStyles.customButton}
                    text={Strings.DELETION}
                    textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                    onClick={() =>
                      decisionMaking(
                        props?.noteId,
                        props?.workOrderWorkflowId,
                        props?.workOrderStepId,
                      )
                    }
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

export default WorkflowNoteDeleteModal;
