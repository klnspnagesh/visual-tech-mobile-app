import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Platform,
  Keyboard,
} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  LettersSpacing,
  paddingValues,
  alignProps,
  JustifyContentProps,
  FlexProps,
  ModalPositions,
  SearchDimensions,
  increaseFontSize,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {Varaitions, WINDOWWIDTH} from '../../utils/constants';
// import {BitMapColorPicker as ColorPicker} from 'react-native-bitmap-color-picker';
import {HandleModeChange} from '../../utils/OrientationChange';
import {useFontSize} from '../../components/FontSizeContext';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

const ColorPickerModal = ({
  handlecolorModal,
  handleCloseModal,
  navigation,
  onColorChange,
}) => {
  const {fontSize} = useFontSize();
  const [oldColor, setOldColor] = React.useState(Colors.gray_7);
  const colorPickerRef = React.useRef(null);
  let orientation = HandleModeChange();

  const changeColor = (colorRgb, resType) => {
    if (resType === Strings.END) {
      colorRgb = colorRgb === Colors.FEFEFE ? Colors.gray_7 : colorRgb;
      setOldColor(colorRgb);
      onColorChange(colorRgb);
    }
  };

  const handleSaveColor = () => {
    Keyboard.dismiss();
    handlecolorModal();
    setOldColor(oldColor);
    onColorChange(oldColor);
  };
  const handleCancelColor = () => {
    Keyboard.dismiss()
    handlecolorModal();
    setOldColor(Colors.gray_7);
    onColorChange(Colors.gray_7);
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleCloseModal}>
                <KeyboardAvoidingView
             style={{flex: 1}}
             behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
             keyboardVerticalOffset={Platform.OS === 'ios' ? 133 : 0}
             >
               <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <TouchableOpacity onPress={()=>{Keyboard.dismiss(); handlecolorModal()}} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView}>
              <View style={styles.pswdmodalView(orientation)}>
                <View style={[styles.viewTxt]}>
                  <View style={[styles.inputStyle2]}>
                    <ColorPicker
                      ref={colorPickerRef}
                      oldColor={oldColor}
                      onColorChange={changeColor}
                      style={styles.colorPicker}
                    />

                    <View style={styles.loginInputBox}>
                      <CustomTextInput
                        style={styles.customTIPswdstyle(fontSize)}
                        placeholder={oldColor}
                        inputStyle={styles.inputStyle(fontSize)}
                        value={Strings.HEX + oldColor}
                        onChangeText={text => {}}
                        editable={false}
                      />
                    </View>
                  </View>
                  <View style={styles.buttons}>
                    <CustomButton
                      btnStyle={styles.customButton}
                      text={Strings.SAVE}
                      textStyle={styles.buttonText(fontSize)}
                      onClick={handleSaveColor}
                    />
                    <CustomButton
                      btnStyle={styles.customButton2}
                      text={Strings.CANCEL}
                      textStyle={styles.buttonText2(fontSize)}
                      onClick={handleCancelColor}
                    />
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
        </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

export default ColorPickerModal;
const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: {
    fontSize: FontsValues.SEMIMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingTop: paddingValues.PADDING_10,
    paddingHorizontal: paddingValues.PADDING_10,
    textAlign: alignProps.ITEMSCENTER,
  },
  pswdmodalView: orientation => ({
    margin: 20,
    marginTop: orientation === Varaitions.LANDSCAPE ? 0 : 300,
    backgroundColor: Colors.white,
    height: 330,
    width: (WINDOWWIDTH * 75) / 100,
    borderRadius: 4,
  }),
  textdesc: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
  },
  viewTxt: {
    padding: paddingValues.PADDING_10,
  },
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  customButton: {
    marginTop: 10,
    width: SearchDimensions.WIDTH40,
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.black3,
    height: 35,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  customButton2: {
    marginTop: 10,
    width: SearchDimensions.WIDTH40,
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
    height: 35,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.black3,
    borderWidth: 1,
  },
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.white,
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
  tagNameView: {paddingHorizontal: paddingValues.PADDING_8},
  tagNameTxt: {fontFamily: FontsFamily.SOFIAPROMEDIUM},
  txtinpt: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  inptstyle: {
    marginTop: 4,
    height: 30,
    width: SearchDimensions.WIDTH95,
    borderColor: Colors.shadow,
    borderWidth: 1,
    borderRadius: 5,
  },
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  loginInputBox: {
    marginTop: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: JustifyContentProps.CONTENTCENTER,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
    marginBottom: 5,
  },
  customTIPswdstyle: fontSize => ({
    height: 35,
    backgroundColor: Colors.customTxInpt,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    paddingHorizontal: paddingValues.PADDING_2,
    marginTop: 5,
    borderBottomColor: Colors.inptContainerColor,
  }),
  inputStyle: fontSize => ({
    paddingVertical: 0,
    paddingHorizontal: 0,
    color: Colors.gray_7,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginBottom: 5,
  }),
  inputStyle2: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  colorPicker: {width: 210, height: 210},
});
