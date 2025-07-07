import React, {useState} from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  Image,
} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import CustomText from '../atoms/CustomText';
import CustomButton from '../atoms/CustomButton';
import Colors from '../../utils/Colors';
import {
  ChangePswdModal,
  FontsFamily,
  LettersSpacing,
  increaseFontSize,
  FontsValues,
  IconSizes,
  increaseIconSize,
  FlexProps,
  alignProps,
  JustifyContentProps,
} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import {useFontSize} from '../FontSizeContext';
import {
  FONTDECREASERANGE,
  FONTDECREASERANGEPIXEL,
  FONTINCREASERANGE,
  FONTINCREASERANGEPIXEL,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  textManagerModalValues,
} from '../../utils/constants';
import Strings from '../../utils/Strings';
 
const SaveIcon = require('../../assets/Images/saveLarge.png');
const CancelIcon = require('../../assets/Images/AddMain.png');
const DecreaseIcon = require('../../assets/Images/Arrow_drop_down.png');
const LogoIcon = require('../../assets/Images/SpacingFrame.png');
const IncreaseIcon = require('../../assets/Images/Arrow_drop_up.png');
 
const TextManagerModal = ({handlePswdModal, handleModal}) => {
  const {
    fontSize,
    iconSize,
    updateFontSize,
    updateIconSize,
    fontChnageSaveFun,
  } = useFontSize();
 
  const [fontSizeChange, setFontSizeChange] = useState(0);
  const [iconSizeChange, setIconSizeChange] = useState(0);
 
  const [deviceName, setDeviceName] = useState('');
 
  React.useEffect(() => {
    const getDeviceName = async () => {
      const name = await DeviceInfo.getDeviceName();
      setDeviceName(name);
    };
 
    getDeviceName();
  }, []);
 
  const handleCancel = () => {
    updateFontSize(fontSize - fontSizeChange);
    updateIconSize(iconSize - iconSizeChange);
    setFontSizeChange(0); // Reset tracking state
    setIconSizeChange(0); // Reset tracking state
    handlePswdModal(); // Close the modal
  };
 
  const handleSaveButton = () => {
    fontChnageSaveFun();
    setFontSizeChange(0); // Reset tracking state
    setIconSizeChange(0); // Reset tracking state
    handlePswdModal();
  };

  const handleIncreaseFont = () => {
    const increment = 0.5;
    const isPixelDevice = deviceName.toLowerCase().includes('pixel');
    const maxFontSize = isPixelDevice
      ? FONTINCREASERANGEPIXEL
      : FONTINCREASERANGE;
 
    if (fontSize < maxFontSize) {
      updateFontSize(fontSize + increment);
      setFontSizeChange(fontSizeChange + increment);
    }
  };

  const handleIncreaseIcon = () => {
    const increment = 0.5;
    const isPixelDevice = deviceName.toLowerCase().includes('pixel');
    const maxIconSize = isPixelDevice
      ? FONTINCREASERANGEPIXEL
      : FONTINCREASERANGE;
 
    if (iconSize < maxIconSize) {
      updateIconSize(iconSize + increment);
      setIconSizeChange(iconSizeChange + increment);
    }
  };

  const handleDecreaseFont = () => {
    const decrement = 0.5;
    const isPixelDevice = deviceName.toLowerCase().includes('pixel');
    const minFontSize = isPixelDevice
      ? FONTDECREASERANGEPIXEL
      : FONTDECREASERANGE;
 
    if (fontSize > minFontSize) {
      updateFontSize(fontSize - decrement);
      setFontSizeChange(fontSizeChange - decrement);
    }
  };

  const handleDecreaseIcon = () => {
    const decrement = 0.5;
    const isPixelDevice = deviceName.toLowerCase().includes('pixel');
    const minIconSize = isPixelDevice
      ? FONTDECREASERANGEPIXEL
      : FONTDECREASERANGE;
 
    if (iconSize > minIconSize) {
      updateIconSize(iconSize - decrement);
      setIconSizeChange(iconSizeChange - decrement);
    }
  };

  const handleResetFontIcon = () => {
    updateFontSize(0);
    updateIconSize(0);
  };

  return (
    <View>
      <Modal
        animationType={textManagerModalValues.Fade}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <TouchableOpacity onPress={handlePswdModal} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView}>
              <View style={styles.pswdmodalView}>
                <View style={styles.headerView}>
                  <CustomText
                    txtStyle={styles.headertext}
                    text={textManagerModalValues.HeaderText}
                  />
                  <View style={styles.iconViewupdate}>
                    <Icon
                      name={textManagerModalValues.Close}
                      size={14}
                      color={Colors.black}
                      onPress={handleCancel}
                      style={styles.iconNewView}
                    />
                  </View>
                </View>
                <View style={styles.middleView}>
                  <View style={styles.viewTxt}>
                    <View style={styles.fontTextView}>
                      <CustomText
                        txtStyle={styles.textdesc}
                        text={textManagerModalValues.SubTextHeader}
                      />
                    </View>
                    <View style={styles.piontsView}>
                      <Text style={styles.pointsText}>{fontSize} pt</Text>
                    </View>
                  </View>
                  <View style={styles.fontChangeView}>
                    <View>
                      <CustomButton
                        btnStyle={styles.customButton}
                        IconUrl={IncreaseIcon}
                        text={textManagerModalValues.Increase}
                        textStyle={styles.buttonText}
                        onClick={handleIncreaseFont}
                      />
                    </View>
                    <View>
                      <Text style={styles.letterView(fontSize)}>A</Text>
                    </View>
                    <View>
                      <CustomButton
                        btnStyle={styles.customButton}
                        IconUrl={DecreaseIcon}
                        text={textManagerModalValues.Decrease}
                        textStyle={styles.buttonText}
                        onClick={handleDecreaseFont}
                      />
                    </View>
                  </View>
                  <View style={styles.viewTxt}>
                    <View style={styles.fontTextView}>
                      <CustomText
                        txtStyle={styles.textdesc}
                        text={textManagerModalValues.SubIconHeader}
                      />
                    </View>
                    <View style={styles.piontsView}>
                      <Text style={styles.pointsText}>{iconSize} pt</Text>
                    </View>
                  </View>
                  <View style={styles.iconChangeView}>
                    <View>
                      <CustomButton
                        btnStyle={styles.customButton}
                        IconUrl={IncreaseIcon}
                        text={textManagerModalValues.Increase}
                        textStyle={styles.buttonText}
                        onClick={handleIncreaseIcon}
                      />
                    </View>
                    <View>
                      <Image
                        source={LogoIcon}
                        style={styles.iconSizeStyle(iconSize)}
                      />
                    </View>
                    <View>
                      <CustomButton
                        btnStyle={styles.customButton}
                        IconUrl={DecreaseIcon}
                        text={textManagerModalValues.Decrease}
                        textStyle={styles.buttonText}
                        onClick={handleDecreaseIcon}
                      />
                    </View>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.resetView}
                  onPress={handleResetFontIcon}>
                  <Text style={styles.resetText}>Reset</Text>
                </TouchableOpacity>
                <View style={styles.footerView}>
                  <View>
                    <CustomButton
                      btnStyle={styles.customBtn}
                      IconUrl={CancelIcon}
                      text={Strings.CANCEL}
                      iconStyle={styles.iconStyle}
                      textStyle={styles.buttonText}
                      onClick={handleCancel}
                    />
                  </View>
                  <View>
                    <CustomButton
                      btnStyle={styles.customBtn}
                      IconUrl={SaveIcon}
                      text={Strings.SAVE}
                      iconStyle={styles.iconSaveStyle}
                      textStyle={styles.buttonText}
                      onClick={handleSaveButton}
                    />
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default TextManagerModal;

const styles = StyleSheet.create({
  iconChangeView: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '70%',
    alignSelf: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  fontChangeView: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '70%',
    alignSelf: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: {
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    textAlign: alignProps.ITEMSCENTER,
    fontSize: FontsValues.MEDIUM,
  },
  pswdmodalView: {
    backgroundColor: Colors.white,
    height: (WINDOWHEIGHT * 35) / 100,
    width: ChangePswdModal.WIDTH,
    borderRadius: 10,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  textdesc: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.gray9,
    textAlign: 'center',
    width: '100%',
    alignSelf: 'center',
  },
  viewTxt: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    alignItems: 'center',
  },
  fontTextView: {
    width: '80%',
    alignItems: 'flex-end',
  },
  headerView: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: '15%',
    width: '100%',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 15,
  },
  footerView: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: '20%',
    width: '100%',
    justifyContent: JustifyContentProps.SPACEAROUND,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 10,
    paddingBottom: 15,
  },
  centeredView: {
    flex: 1,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  customButton: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: 90,
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.inptContainerColor,
    height: 40,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.black,
    paddingRight: 5,
  },
  customBtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: (WINDOWWIDTH * 40) / 100,
    alignSelf: alignProps.ITEMSCENTER,
    borderBottomWidth: 3,
    height: 40,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
  },
  buttonText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
    fontSize: FontsValues.SMALL,
    paddingLeft: 10,
  },
  iconViewupdate: {
    backgroundColor: '#d2d6d3',
    height: 20,
    width: 20,
    borderRadius: 10,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: alignProps.ITEMSCENTER,
  },
  letterView: fontSize => ({
    color: Colors.black,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
  }),
  iconSizeStyle: iconSize => ({
    width: increaseIconSize(IconSizes.SIZE30, iconSize),
    height: increaseIconSize(IconSizes.SIZE30, iconSize),
  }),
  middleView: {
    height: '60%',
    width: '100%',
    justifyContent: JustifyContentProps.SPACEAROUND,
    alignItems: alignProps.ITEMSCENTER,
  },
  iconStyle: {
    tintColor: Colors.black,
    transform: [{rotate: '45deg'}],
    width: 18,
    height: 18,
    marginLeft: 3,
    marginTop: 1,
  },
  iconSaveStyle: {
    tintColor: Colors.black,
    width: 18,
    height: 18,
    marginLeft: 3,
    marginTop: 1,
  },
  resetView: {
    alignItems: 'center',
    alignSelf: 'flex-end',
    width: '20%',
  },
  piontsView: {
    alignItems: 'center',
    alignSelf: 'center',
    width: '16%',
  },
  resetText: {
    color: Colors?.black,
    textDecorationLine: 'underline',
    fontSize: FontsValues.MEDIUM,
    textAlign: 'left',
  },
  pointsText: {
    color: Colors?.black,
    fontSize: FontsValues.MEDIUM,
    textAlign: 'left',
  },
});
