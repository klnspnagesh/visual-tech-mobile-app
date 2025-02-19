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
import {deleteWorkflowNoteByIdsInLocal} from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import NetInfo from '@react-native-community/netinfo';
import {deleteWorkflowNoteInLocal} from '../../../sqlDatabase/LocalDbComponents/NotesRepository';
import {useFontSize} from '../../../components/FontSizeContext';
import {generateUuidGlobal} from '../../../services/Uuid';
import { WorkOrderUseContext } from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';

const WorkflowNoteDeleteModal = ({onClose, ...props}) => {
  const [internetConnection, setinternetConnection] = React.useState(true);
  const {fontSize, iconSize} = useFontSize();
  const {handleworkflowStepNoteDeleteUpdate} = WorkOrderUseContext();

  NetInfo.fetch().then(state => {
    // setConnectionStatus(state.type);
    setinternetConnection(!state.isConnected);
  });

  const decisionMaking = async (
    noteId,
    referenceId,
    referenceType,
    // workOrderWorkflowId,
    // workOrderStepId,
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
    // <Modal
    //   animationType="fade"
    //   transparent={true}
    //   propagateSwipe={true}
    //   visible={props.props3}>
    //   <TouchableOpacity
    //     style={NoteDelete2Styles.mainView}
    //     onPress={props.props}>
    //     <TouchableWithoutFeedback>
    //       <View style={NoteDelete2Styles.modalView}>
    //         <View style={NoteDelete2Styles.ImageGalleryView}>
    //           <View style={NoteDelete2Styles.fisrtView}>
    //             <CustomText
    //               txtStyle={NoteDelete2Styles.ImageGallerytxt}
    //               text={Strings.AREYOUSUREDELETE}
    //             />
    //           </View>
    //         </View>
    //         <View>
    //           <Text
    //             numberOfLines={2}
    //             style={NoteDelete2Styles.custdescTxtStyle}>
    //             {'    ' + props.content}
    //           </Text>
    //         </View>
    //         <View style={styles.buttonContainerView4}>
    //           <View style={styles.buttonContainer4}>
    //             <TouchableOpacity onPress={() => deleteNote(props.noteId)}>
    //               <View>
    //                 <Text>Yes</Text>
    //               </View>
    //             </TouchableOpacity>
    //             <TouchableOpacity onPress={props.props}>
    //               <View>
    //                 <Text>No</Text>
    //               </View>
    //             </TouchableOpacity>
    //           </View>
    //         </View>
    //       </View>
    //     </TouchableWithoutFeedback>
    //   </TouchableOpacity>
    // </Modal>
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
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
                    btnStyle={WorkFlowModalStyles.customButton2}
                    text={Strings.DELETION}
                    textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                    onClick={() =>
                      decisionMaking(
                        props?.noteId,
                        props?.workOrderWorkflowId,
                        props?.workOrderStepId,
                      )
                    }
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

export default WorkflowNoteDeleteModal;
