import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  LettersSpacing,
  alignProps,
  JustifyContentProps,
  FlexProps,
  ModalPositions,
  increaseFontSize,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import CustomText from '../../components/atoms/CustomText';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';
import ColorPickerModal from './ColorPickerModal';
import {useFontSize} from '../../components/FontSizeContext';
import {postTagsAsync} from '../../services/TagService';
import DeviceInfo from 'react-native-device-info';
import {HandleModeChange} from '../../utils/OrientationChange';
const ColorModal = ({
  handlecolorModal,
  handleCloseModal,
  navigation,
  serviceId,
  equipmentId,
  custNo,
  onNewTagPush,
  handleClearAction,
  workorderworkflowId,
  onNewTagPushWorkFlow,
  customertag,
  referenceType,
}) => {
  const {fontSize} = useFontSize();
  const [ColorPickerModalVisible, setColorPickerModalVisible] =
    React.useState(false);
  const [oldColor, setOldColor] = React.useState(Colors.gray_7);
  const [title, setTitle] = React.useState('');
  const [isValid, setIsValid] = React.useState(false);
  const [isTagSaving, setIsTagSaving] = React.useState(false);
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');

  const orientation = HandleModeChange();

  const handleColorChange = color => {
    setOldColor(color);
  };

  const generateUuid = async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    let res = await DeviceInfo.getUniqueId();
    if (Platform.OS === 'ios') {
      res = res.replace(/-/g, '');
    }
    return `${res}${day}${month}${year}${hours}${minutes}${seconds}`;
  };

  const handleSaveColor = async () => {
    if (title && title.trim() === '') {
      return;
    }

    setIsTagSaving(true);

    const uuid = await generateUuid();
    let res;
    const error = !title ? Strings.TAGERROR : '';

    if (!error) {
      const handleSuccessCase = async resp => {
        handlecolorModal();

        setTitle('');
        seterrTxt('');

        const fakeRes = {
          referenceType: referenceType,
          referenceId: equipmentId || serviceId,
          name: title,
          color: oldColor,
          uuid: uuid,
          work_order_id: serviceId,
          id: resp?.tag_id,
        };

        if (serviceId) {
          onNewTagPush(fakeRes);
        }

        if (workorderworkflowId) {
          onNewTagPushWorkFlow(fakeRes);
        }
        handleClearAction();
      };

      const getReferenceId = (
        equipmentId,
        workorderworkflowId,
        custNo,
        serviceId,
      ) => {
        if (equipmentId) {
          return equipmentId;
        } else if (workorderworkflowId) {
          return workorderworkflowId;
        } else if (custNo) {
          return custNo;
        } else {
          return serviceId;
        }
      };

      try {
        const inpObj = {
          work_order_id: customertag === true ? 0 : serviceId,
          referenceType: referenceType,
          referenceId: getReferenceId(
            equipmentId,
            workorderworkflowId,
            custNo,
            serviceId,
          ),
          name: title,
          color: oldColor,
        };
        setIsTagSaving(true);

        res = await postTagsAsync(inpObj, uuid);
        console.log(res, 'respostTagsAsync');
        if (
          res?.tag_data !== '' &&
          res?.tag_data !== undefined &&
          res?.tag_data !== null
        ) {
          await handleSuccessCase(res);
        } else if (
          res?.data?.tag_data !== '' &&
          res?.data?.tag_data !== undefined &&
          res?.data?.tag_data !== null
        ) {
          await handleSuccessCase(res?.data);
        }
        setIsTagSaving(false);
        setTimeout(() => {
          setIsTagSaving(false);
          Alert.alert('Success', 'Tag saved successfully!');
        }, 2000);
      } catch (err) {
        setIsTagSaving(false);
      }
    } else {
      setisvalid(true);
      seterrTxt(error);
      setIsTagSaving(false);
    }
    title && setOldColor(Colors.gray_7);
  };

  const handleCancelColor = () => {
    setTitle('');
    setIsValid(false);
    setOldColor(Colors.gray_7);
    handleClearAction();
    setIsTagSaving(false);
    handlecolorModal();
  };

  // Effect to listen to keyboard dismissal
  React.useEffect(() => {
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        if (title.length > 0 && title.length <= 2000) {
          handleSaveColor(); // Automatically save when keyboard is dismissed
        }
      },
    );

    // Cleanup the listener
    return () => {
      keyboardDidHideListener.remove();
    };
  }, [title]);

  return (
    <Modal
      useNativeDriver={true}
      supportedOrientations={['portrait', 'landscape']}
      animationInTiming={250}
      animationOutTiming={250}
      backdropTransitionOutTiming={0}
      hideModalContentWhileAnimating={true}
      animationIn={ModalPositions.SLIDEINRIGHT}
      animationOut={ModalPositions.SLIDEOUTRIGHT}
      backdropOpacity={0.3}
      transparent={true}
      propagateSwipe={true}
      visible={handleCloseModal}>
      <TouchableOpacity
        onPress={handlecolorModal}
        style={styles.modalBackground}>
        <View style={styles.centeredView(orientation)}>
          <KeyboardAvoidingView
            style={{flex: 1}}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <TouchableWithoutFeedback>
              <ScrollView
                contentContainerStyle={{
                  flex: 1,
                  justifyContent: 'center',
                  padding: 16,
                }}>
                <View style={styles.modalContent(orientation)}>
                  <View style={styles.headerContainer}>
                    <View style={{flexDirection: 'row'}}>
                      <CustomText
                        txtStyle={styles.headerText(fontSize)}
                        text={'Add Tag'}
                      />
                      <View></View>
                    </View>
                    <TouchableOpacity onPress={handleCancelColor}>
                      <View>
                        <Image
                          source={require('../../assets/Images/Overlay_Close.png')}
                          style={{
                            height: 18,
                            width: 18,
                            resizeMode: 'contain',
                          }}
                        />
                      </View>
                    </TouchableOpacity>
                  </View>

                  <View>
                    {isValid && !title && (
                      <CustomText
                        txtStyle={styles.errorText(fontSize)}
                        text={errTxt}
                      />
                    )}
                    <View style={{marginTop: 10}}>
                      <CustomTextInput
                        style={styles.textInput(fontSize, orientation)}
                        placeholder={Strings.TAGNAMEPLACEHOLDER}
                        inputStyle={styles.inputStyle(fontSize, orientation)}
                        value={title}
                        multiline={true}
                        onChangeText={text => {
                          if (text.length <= 2000) {
                            setTitle(text);
                            setIsValid(false);
                          } else {
                            Alert.alert(
                              'Warning',
                              'Tag length exceeded 2000 characters!',
                            );
                          }
                        }}
                        onBlur={() => {
                          if (title.length > 0 && title.length <= 2000) {
                            handleSaveColor(); // Automatically save when input is blurred
                            Keyboard.dismiss(); // Dismiss the keyboard
                          }
                        }}
                      />
                    </View>

                    <View style={styles.buttons}>
                      <CustomButton
                        btnStyle={styles.cancelButton}
                        text={Strings.CANCEL}
                        textStyle={styles.buttonText2(fontSize)}
                        onClick={handleCancelColor}
                        imageUrl={require('../../assets/Images/AddMain.png')}
                        imageStyle={{
                          transform: [{rotate: '45deg'}],
                          height: 18,
                          width: 18,
                          marginTop: 1,
                          marginLeft: 1,
                        }}
                      />

                      {isTagSaving ? (
                        <View style={styles.saveButton}>
                          <ActivityIndicator
                            size={'small'}
                            color={Colors.blue7}
                          />
                        </View>
                      ) : (
                        <CustomButton
                          btnStyle={styles.saveButton}
                          text={Strings.SAVE}
                          textStyle={styles.buttonText(fontSize)}
                          onClick={handleSaveColor}
                          imageUrl={require('../../assets/Images/saveLarge.png')}
                          imageStyle={{
                            height: 18,
                            width: 18,
                            marginLeft: 1,
                            marginLeft: 3,
                          }}
                        />
                      )}
                    </View>
                  </View>
                </View>
              </ScrollView>
            </TouchableWithoutFeedback>
          </KeyboardAvoidingView>
        </View>
      </TouchableOpacity>
      {/* <ColorPickerModal
        handlecolorModal={() => setColorPickerModalVisible(false)}
        handleCloseModal={ColorPickerModalVisible}
        navigation={navigation}
        onColorChange={handleColorChange}
      /> */}
    </Modal>
  );
};

export default ColorModal;

const styles = StyleSheet.create({
  modalBackground: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
  centeredView: _orientation => ({
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  }),
  modalContent: orientation => ({
    backgroundColor: Colors.white,

    width: orientation === Varaitions.LANDSCAPE ? '70%' : '90%',
    borderRadius: 10,
    padding: 10,
  }),
  headerContainer: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  headerText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
  }),
  bodyContainer: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 20,
  },
  labelText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    marginTop: 5,
  }),
  textInput: (fontSize, _orientation) => ({
    height: 'auto',

    borderWidth: 1.5,
    borderColor: Colors.gray4,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    borderRadius: 5,
    alignItems: 'center',
  }),
  inputStyle: (fontSize, orientation) => ({
    paddingVertical: 5,
    paddingHorizontal: 0,
    color: Colors.gray_7,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    maxHeight:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWWIDTH * 15) / 100
        : (WINDOWHEIGHT * 30) / 100,
  }),
  errorText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    color: Colors.red2,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  }),
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
  saveButton: {
    width: '48.8%',
    backgroundColor: Colors.white,
    height: 37,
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
    width: '48.8%',
    backgroundColor: Colors.white,
    height: 37,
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
});
