import React from 'react';
import {View, Text, Modal, ScrollView, StyleSheet} from 'react-native';
import {
  deleteNoteAsync,
  deleteNoteOffline,
} from '../../../services/NotesService';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import CustomButton from '../../../components/atoms/CustomButton';
import {
  alignProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
  JustifyContentProps,
  LettersSpacing,
  ModalPositions,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import {generateUuidGlobal} from '../../../services/Uuid';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {Varaitions} from '../../../utils/constants';

const NoteDeleteModal = ({when, onClose, ...props}) => {
  const {fontSize} = useFontSize();
  const orientation = HandleModeChange();
  const deleteNote = async noteId => {
    const uuidNo = await generateUuidGlobal();
    const res = await deleteNoteAsync(noteId, uuidNo);
    await deleteNoteOffline(noteId);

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
      <View style={WorkFlowModalStyles.modalfirst}>
        <View style={WorkFlowModalStyles.centeredView}>
          <View style={WorkFlowModalStyles.pswdmodalView(orientation)}>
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
                  <View>
                    <View style={WorkFlowModalStyles.buttons}>
                      <CustomButton
                        btnStyle={styles.cancelButton}
                        text={Strings.CANCEL}
                        onClick={props.props}
                        textStyle={styles.buttonText2(fontSize)}
                        imageUrl={require('../../../assets/Images/AddMain.png')}
                        imageStyle={{
                          transform: [{rotate: '45deg'}],
                          height: 18,
                          width: 18,
                          marginTop: 1,
                          marginLeft: 1,
                        }}
                      />

                      <CustomButton
                        btnStyle={styles.saveButton}
                        text={Strings.DELETE}
                        onClick={() => deleteNote(props?.noteId)}
                        textStyle={styles.buttonText(fontSize)}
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
  saveButton: {
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
    // elevation: 5,
  },
  cancelButton: {
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
    // elevation: 5,
  },
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
    // textTransform: alignProps.UPPERCASE,
  }),
  buttonText2: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    // textTransform: alignProps.UPPERCASE,
  }),
  buttonText3: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    // textTransform: alignProps.UPPERCASE,
  }),
});
