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
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';
import ColorPickerModal from './ColorPickerModal';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {useFontSize} from '../../components/FontSizeContext';
import {postTagsAsync} from '../../services/TagService';
import DeviceInfo from 'react-native-device-info';
const ColorModal = ({
  handlecolorModal,
  handleCloseModal,
  navigation,
  serviceId,
  equipmentId,
  workflowId,
  custNo,
  onNewTagPush,
  handleClearAction,
  workorderworkflowId,
  onNewTagPushWorkFlow,
  customertag,
  uuid,
  referenceType,
  equipmentTag,
  workflowTag,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [ColorPickerModalVisible, setColorPickerModalVisible] =
    React.useState(false);
  const [oldColor, setOldColor] = React.useState(Colors.gray_7);
  const [title, setTitle] = React.useState('');
  const [isValid, setIsValid] = React.useState(false);
  const [isTagSaving, setIsTagSaving] = React.useState(false);
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [internetConnection, setInternetConnection] = React.useState(true);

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
    if (title && title.trim() == '') {
      return;
    }

    setIsTagSaving(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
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
          referenceId: equipmentId ? equipmentId : serviceId,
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

      try {
        const inpObj = {
          work_order_id: customertag === true ? 0 : serviceId,
          referenceType: referenceType,
          referenceId: equipmentId
            ? equipmentId
            : workorderworkflowId
            ? workorderworkflowId
            : custNo
            ? custNo
            : serviceId,
          name: title,
          color: oldColor,
        };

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
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.centeredView}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContent}>
              <View style={styles.headerContainer}>
                <View style={{flexDirection: 'row'}}>
                  <CustomText
                    txtStyle={styles.headerText(fontSize)}
                    text={'Add Tag'}
                  />

                  <View>
                  </View>
                </View>
                <TouchableOpacity onPress={handleCancelColor}>
                  <View>
                    <Image
                      source={require('../../assets/Images/Overlay_Close.png')}
                      style={{
                        height: 20,
                        width: 20,
                        resizeMode: 'contain',
                      }}
                    />
                  </View>
                </TouchableOpacity>
              </View>

              <View>
                <View style={styles.inputContainer}>
                  {isValid && !title && (
                    <CustomText
                      txtStyle={styles.errorText(fontSize)}
                      text={errTxt}
                    />
                  )}
                  <View style={{marginTop: 10}}>
                    <CustomTextInput
                      style={styles.textInput(fontSize)}
                      placeholder={Strings.TAGNAMEPLACEHOLDER}
                      inputStyle={styles.inputStyle(fontSize)}
                      value={title}
                      multiline={true}
                      onChangeText={text => {
                        setTitle(text);
                        setIsValid(false);
                      }}
                    />
                  </View>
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
                      height: 20,
                      width: 20,
                    }}
                  />

                  {isTagSaving ? (
                    <View style={styles.saveButton}>
                      <ActivityIndicator size={'small'} color={Colors.black} />
                    </View>
                  ) : (
                    <CustomButton
                      btnStyle={styles.saveButton}
                      text={Strings.SAVE}
                      textStyle={styles.buttonText(fontSize)}
                      onClick={handleSaveColor}
                      imageUrl={require('../../assets/Images/saveLarge.png')}
                      imageStyle={{
                        height: 20,
                        width: 20,
                        marginLeft: 5,
                      }}
                    />
                  )}
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </TouchableOpacity>
      <ColorPickerModal
        handlecolorModal={() => setColorPickerModalVisible(false)}
        handleCloseModal={ColorPickerModalVisible}
        navigation={navigation}
        onColorChange={handleColorChange}
      />
    </Modal>
  );
};

export default ColorModal;

const styles = StyleSheet.create({
  modalBackground: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.white,
    width: (WINDOWWIDTH * 90) / 100,
    borderRadius: 10,
    padding: 10,
  },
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
  textInput: fontSize => ({
    height: 'auto', // Allows height to adjust based on content
    borderWidth: 1.5,
    borderColor: Colors.gray4,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    borderRadius: 5,
    alignItems: 'center',
  }),
  inputStyle: fontSize => ({
    paddingVertical: 5,
    paddingHorizontal: 0,
    color: Colors.gray_7,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    maxHeight: (WINDOWHEIGHT * 60) / 100,
  }),
  errorText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    color: Colors.red2,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  }),
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  saveButton: {
    flexDirection: 'row',
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: 'black',
    borderWidth: 1,
  },
  cancelButton: {
    flexDirection: 'row',
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.black3,
    borderWidth: 1,
  },
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: alignProps.UPPERCASE,
  }),
  buttonText2: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: alignProps.UPPERCASE,
  }),
});
