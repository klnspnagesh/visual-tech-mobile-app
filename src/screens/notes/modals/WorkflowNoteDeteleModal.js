import React from 'react';
// import {
  // View,
  // Text,
  // Modal,
  // Pressable,
  // TouchableWithoutFeedback,
  // StyleSheet,
// } from 'react-native';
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
import { notesTagsTypes, Varaitions } from '../../../utils/constants';
import { updateWoColumnsBasedOnNoteDelete } from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { notes_test_ids } from '../../../utils/AutomationTestId';
import { emitStepNotesUpdated } from '../useWoStepNotes';
// import {theme} from '../../../theme';
import ModalHeader from '../../../components/molecules/ModalHeader';

const WorkflowNoteDeleteModal = ({onClose, ...props}) => {
  const {fontSize } = useFontSize();
    const orientation = HandleModeChange();
  const [deleting, setDeleting] = React.useState(false);


  const decisionMaking = async (noteId, referenceId, referenceType) => {
    setDeleting(true);
    const uuidNo = await generateUuidGlobal();
            // if (res) {
    await props?.removeNoteForStep(noteId, referenceId, referenceType);

    const refType = props?.wholeNoteItem?.reference_type
    if (refType == notesTagsTypes.work_order || refType == notesTagsTypes.work_order_workflow_step) {
      await updateWoColumnsBasedOnNoteDelete(
        props?.wholeNoteItem,
        props?.wholeNoteItem?.work_order_id || props?.wholeNoteItem?.wrk_ord_nbr || props?.params?.sono
      );
    }
    // }
    let res = await deleteNoteAsync(noteId, uuidNo);
    let res2 = await deleteNoteOffline(noteId);
    let res3 = await UpdateForDeleteNote(noteId);
    emitStepNotesUpdated(props?.sono);


    props.props(false);
    setDeleting(false);
  };

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={props.props3}>
      <Pressable
        testID={notes_test_ids.note_edit_delete_backdrop}
        accessible={true}
        accessibilityLabel={notes_test_ids.note_edit_delete_backdrop}
        onPress={props.props} style={WorkFlowModalStyles.modalfirst}>
        <View style={WorkFlowModalStyles.centeredView}>
          <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView(orientation)}>
            <View style={WorkFlowModalStyles.DelTAGmodalView}>
              {/* <View style={styles.header}> */}
                {/* <Text style={styles.headerText}>{Strings.DELETE_NOTE}</Text> */}
              {/* </View> */}
              <ModalHeader title={Strings.DELETE_NOTE} radius={10} />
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
                    testID={notes_test_ids.note_delete_confirm_cancel}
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
                    testID={notes_test_ids.note_delete_confirm_delete}
                    btnStyle={WorkFlowModalStyles.customButton}
                    text={deleting ? Strings.DELETING : Strings.DELETE}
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

// Red header bar across the top of the card (DelTAGmodalView has no padding,
// so no negative margins are needed).
// const styles = StyleSheet.create({
  // header: {
    // alignSelf: 'stretch',
    // marginBottom: 8,
    // paddingHorizontal: 12,
    // paddingVertical: 8,
    // // backgroundColor: Colors.modalHeaderBg,
    // borderTopLeftRadius: 10,
    // borderTopRightRadius: 10,
  // },
  // headerText: {
    // fontSize: theme.fontSize.lg,
    // fontWeight: 'bold',
    // // color: Colors.modalHeaderText,
  // },
// });

export default WorkflowNoteDeleteModal;
