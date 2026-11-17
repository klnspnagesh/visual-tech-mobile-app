import React from 'react';
import {View, Text, Modal, ScrollView, StyleSheet} from 'react-native';
import {
  deleteNoteAsync,
  deleteNoteOffline,
} from '../../../services/NotesService';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import {
  ModalPositions,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import {generateUuidGlobal} from '../../../services/Uuid';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {notesTagsTypes, Varaitions} from '../../../utils/constants';
import DynamicButton from '../../../components/DynamicButton';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DeleteIcon from '../../../assets/Images/Delete.svg';
import { scale } from '../../../utils/Responsive';
import { updateWoColumnsBasedOnNoteDelete } from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { notes_test_ids } from '../../../utils/AutomationTestId';
import {theme} from '../../../theme';
import ModalHeader from '../../../components/molecules/ModalHeader';

const NoteDeleteModal = ({when, onClose, ...props}) => {
  const {fontSize} = useFontSize();
    const iconSizeValue = 22;
  const orientation = HandleModeChange();
  const [deleting, setDeleting] = React.useState(false);
  const deleteNote = async noteId => {
    setDeleting(true);
    const uuidNo = await generateUuidGlobal();

    const refType = props?.wholeNoteItem?.reference_type
    if (refType == notesTagsTypes.work_order || refType == notesTagsTypes.work_order_workflow_step) {
      await updateWoColumnsBasedOnNoteDelete(
        props?.wholeNoteItem,
        props?.wholeNoteItem?.work_order_id || props?.wholeNoteItem?.wrk_ord_nbr || props?.params?.sono
      );
    }

    const res = await deleteNoteAsync(noteId, uuidNo);
    await deleteNoteOffline(noteId);

    props?.navBack && props?.navigation.goBack();

    onClose(false);
    props.props(false);
    when(noteId);
    setDeleting(false);
  };

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={props.props3}>
      <View style={WorkFlowModalStyles.modalfirst}>
        <View style={WorkFlowModalStyles.centeredView}>
          <View style={WorkFlowModalStyles.pswdmodalView(orientation)}>
            <ModalHeader title={Strings.DELETE_NOTE} radius={10} />
            {/* <View style={styles.header}> */}
              {/* <Text style={styles.headerText}>{Strings.DELETE_NOTE}</Text> */}
            {/* </View> */}
            <View style={WorkFlowModalStyles.DelTAGmodalView}>
              <View style={WorkFlowModalStyles.completeWoView}>
                <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                  {Strings.DELETEDESC}
                </Text>
                <View>
                  <ScrollView
                    nestedScrollEnabled={true}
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
                  </ScrollView>
                  <View style={styles.buttons}>
                    <DynamicButton
                      testID={notes_test_ids.note_delete_confirm_cancel}
                      title={Strings.CANCEL}
                      Icon={CloseMainIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={props.props}
                    />
                    <DynamicButton
                      testID={notes_test_ids.note_delete_confirm_delete}
                      title={deleting ? Strings.DELETING : Strings.DELETE}
                      Icon={DeleteIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={() => deleteNote(props?.noteId)}
                    />
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default NoteDeleteModal;

const styles = StyleSheet.create({
  // Red header bar across the top of the card (pswdmodalView has no padding,
  // so no negative margins are needed).
  header: {
    alignSelf: 'stretch',
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  headerText: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    // color: Colors.modalHeaderText,
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'center',
     marginTop: scale(6),
     marginBottom: scale(6),
     gap: scale(10),
  }
});
