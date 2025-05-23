import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import {notesTagsTypes, Varaitions, ViewType} from '../../utils/constants';

import {
  FontsFamily,
  LettersSpacing,
  JustifyContentProps,
  alignProps,
  FlexProps,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CustomText from '../../components/atoms/CustomText';
import Strings from '../../utils/Strings';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomIcon from '../../components/atoms/CustomIcon';
import {addMemoryBoardNoteAsync} from '../../services/MemoryBoardNoteService';

import {findByRecordeRcentViewExists} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useFontSize} from '../../components/FontSizeContext';
import {generateUuidGlobal} from '../../services/Uuid';
import CustomButton from '../../components/atoms/CustomButton';
import {useRef} from 'react';
const CloseImg = require('../../assets/Images/CloseOverlay.png');

const AddMemoryBoardNote = ({
  ModalVisible,
  handleModal,
  mBoardProps,
  workflow,
  customer,
  EQUIPMENTINFO,
  EQUIPMENTID,
  setIsInMemoryBoardState,
  savePushInMemoryBoard,
}) => {
  console.log(handleModal, 'kaljfklsdjfkljds');
  const {fontSize, iconSize} = useFontSize();
  const [description, setDescription] = React.useState('');
  const [descriptionError, setDescriptionError] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const memoryNoteRef = useRef(null);
  const handleChange = text => {
    if (text.length > 200) {
      text = text.slice(0, 200);
      setDescription(text);
      setDescriptionError(true);
      Alert.alert(
        'Character Limit Exceeded',
        'You can only enter up to 200 characters.',
      );
    } else {
      setDescription(text);
      setDescriptionError(false);
    }
  };

  React.useEffect(() => {
    if (handleModal) {
      const timeout = setTimeout(() => {
        memoryNoteRef.current?.focus();
      }, 100); // slight delay to ensure modal is mounted
      return () => clearTimeout(timeout);
    }
  }, [handleModal]);

  const saveMemoryBoardNote = async uuidNo => {
    try {
      if (description.trim() !== '') {
        setLoading(true);
        let InpObj = {};

        if (EQUIPMENTINFO) {
          InpObj = {
            view_type: ViewType.MEMORY_BOARD,
            reference_type: notesTagsTypes.equipment,
            reference_id: Math.trunc(EQUIPMENTID),
            resolve: 1,
            note: description,
            work_order_id: Math.trunc(mBoardProps.sono),
            recent_view_id: 0,
          };
        } else if (workflow) {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: notesTagsTypes?.work_order_work_flow,
            reference_id: Math.trunc(mBoardProps.workflowId),
            resolve: 1,
            note: description,
            work_order_id: Math.trunc(mBoardProps.sono),
            recent_view_id: 0,
          };
        } else if (customer) {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: notesTagsTypes?.customer,
            reference_id: Math.trunc(mBoardProps.sono), //sono here is customernum
            resolve: 1,
            note: description,
            work_order_id: Math.trunc(mBoardProps.sono),
            recent_view_id: 0,
          };
        } else {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: notesTagsTypes.work_order,
            reference_id: Math.trunc(mBoardProps.sono),
            resolve: 1,
            note: description,
            work_order_id: Math.trunc(mBoardProps.sono),
            recent_view_id: 0,
          };
        }

        const flag = await findByRecordeRcentViewExists(
          InpObj?.view_type,
          InpObj?.reference_id,
          InpObj?.reference_type,
          InpObj?.work_order_id,
        );
        console.log(InpObj, 'sdfjkalfgjgk', flag);
        if (!flag) {
          const result = await addMemoryBoardNoteAsync(InpObj, uuidNo);

          if (result?.success) {
            !workflow && setIsInMemoryBoardState();
            workflow && savePushInMemoryBoard(InpObj?.reference_id);
            setDescription('');
            setLoading(false);
            ModalVisible(false);
          } else {
            Alert.alert(
              'Error',
              'Failed to add memory board note. Backend server return false.',
            );
          }
        } else {
          console.log('afjlksdhohgowrnjffvhn');
          Alert.alert('Warning', 'This memory board note already exists.');
        }
      } else {
        setDescriptionError(true);
        Alert.alert('Error', 'Please enter a description.');
      }
    } catch (error) {
      console.log(error, 'afjsdlkfjsdlkfj');
      setLoading(false);
    }
  };

  const handleCancelButton = () => {
    setDescription('');
    ModalVisible();
  };
  const maxChars = 200;
  const remainingChars = maxChars - description.length;
  const orientation = HandleModeChange();

  return (
    <View>
      <Modal
        animationType={Strings.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}
        onRequestClose={handleCancelButton}>
        <View style={styles.modalfirst}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.centeredView}>
            <TouchableWithoutFeedback
              style={styles.settingsmodalView(orientation)}
              onPress={() => Keyboard.dismiss()}>
              <View
                style={styles.settingsmodalView(orientation)}
                pointerEvents={loading === true ? 'none' : 'auto'}>
                <View style={styles.settingstxtView}>
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={`Add Memory Board Note`}
                  />

                  <TouchableOpacity onPress={handleCancelButton}>
                    <CustomIcon
                      imageUrl={CloseImg}
                      imageStyle={styles.closeImg(iconSize)}
                    />
                  </TouchableOpacity>
                </View>

                <View>
                  <Text
                    style={{
                      marginRight: 10,
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                      letterSpacing: LettersSpacing.NORMAL,
                      color: Colors.Icon_black,
                    }}>
                    Note :
                  </Text>
                </View>
                <View style={styles.memorycontainer}>
                  <TextInput
                    multiline
                    placeholder="Please enter description."
                    value={description}
                    onChangeText={handleChange}
                    style={{padding: 8}}
                    ref={memoryNoteRef}
                    // style={styles.textInput}
                  />
                  <Text style={styles.remainingCount}>
                    {remainingChars}/{maxChars}
                  </Text>
                </View>

                <View>
                  <View style={styles.buttons}>
                    <CustomButton
                      btnStyle={styles.cancelButton}
                      text={Strings.CANCEL}
                      textStyle={styles.buttonText2(fontSize)}
                      onClick={handleCancelButton}
                      imageUrl={require('../../assets/Images/AddMain.png')}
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
                      text={
                        loading ? (
                          <ActivityIndicator
                            size="small"
                            color={Colors.blue7}
                          />
                        ) : (
                          Strings.SAVE
                        )
                      }
                      // text={Strings.SAVE}
                      textStyle={styles.buttonText(fontSize)}
                      onClick={async () => {
                        const uuidNo = await generateUuidGlobal();
                        saveMemoryBoardNote(uuidNo);
                      }}
                      imageUrl={
                        !loading && require('../../assets/Images/saveLarge.png')
                      }
                      imageStyle={{
                        height: 18,
                        width: 18,
                        // marginLeft: 1,
                        marginLeft: 3,
                      }}
                    />
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
};

export default AddMemoryBoardNote;
const styles = StyleSheet.create({
  modalfirst: {
    height: '100%',
    width: '100%',
    backgroundColor: Colors.modalbgColor,
  },
  errorBorder: {
    borderColor: 'red',
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  settingstxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  settingsmodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: orientation === Varaitions.LANDSCAPE ? '90%' : '40%',
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '95%',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
    overflow: 'hidden',
  }),
  centeredView: {
    height: '100%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
  memorycontainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    height: '70%',
  },

  closeImg: iconSize => ({
    height: increaseIconSize(20, iconSize),
    width: increaseIconSize(20, iconSize),
    marginLeft: 5,
  }),
  btnsView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 6,
  },
  firstBtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 30,
    width: '48%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  secondbtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 30,
    width: '48%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  IconStyle: {marginRight: 3, marginTop: 1},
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
  textInput: {
    // margin: 8,
    paddingLeft: 10,
    paddingRight: 10,
    paddingBottom: 14, // give bottom space for the character counter

    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: 14,
    // textAlignVertical: 'top',
  },

  remainingCount: {
    position: 'absolute',
    bottom: 6,
    right: 10,
    fontSize: 12,
    color: Colors.gray3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
});
