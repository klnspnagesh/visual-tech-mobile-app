import React from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  Image,
} from 'react-native';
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
  FONTINCREASERANGE,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../utils/constants';

const TextManagerModal = ({handlePswdModal, handleModal, navigation, when}) => {
  const {fontSize, iconSize, updateFontSize, updateIconSize} = useFontSize();

  const handleIncreaseFont = () => {
    if (fontSize < FONTINCREASERANGE) {
      updateFontSize(fontSize + 1);
    }
  };

  const handleIncreaseIcon = () => {
    if (iconSize < FONTINCREASERANGE) {
      updateIconSize(iconSize + 1);
    }
  };

  const handleDecreaseFont = () => {
    if (fontSize > FONTDECREASERANGE) {
      updateFontSize(fontSize - 1);
    }
  };

  const handleDecreaseIcon = () => {
    if (iconSize > FONTDECREASERANGE) {
      updateIconSize(iconSize - 1);
    }
  };

  return (
    <View>
      <Modal
        animationType="fade"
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
                    text={'Adjust Icon/Text'}
                  />
                  <View style={styles.iconViewupdate}>
                    <Icon
                      name="close"
                      size={14}
                      color={'black'}
                      onPress={handlePswdModal}
                      style={styles.iconNewView}
                    />
                  </View>
                </View>
                <View style={styles.middleView}>
                  <View style={styles.viewTxt}>
                    <CustomText
                      txtStyle={styles.textdesc}
                      text={'How large do you want the text to be?'}
                    />
                  </View>
                  <View style={styles.fontChangeView}>
                    <View>
                      <CustomButton
                        btnStyle={styles.customButton}
                        IconUrl={require('../../assets/Images/Arrow_drop_up.png')}
                        text={'Larger'}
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
                        IconUrl={require('../../assets/Images/Arrow_drop_down.png')}
                        text={'Smaller'}
                        textStyle={styles.buttonText}
                        onClick={handleDecreaseFont}
                      />
                    </View>
                  </View>
                  <View style={styles.viewTxt}>
                    <CustomText
                      txtStyle={styles.textdesc}
                      text={'How large do you want the icons to be?'}
                    />
                  </View>
                  <View style={styles.iconChangeView}>
                    <View>
                      <CustomButton
                        btnStyle={styles.customButton}
                        IconUrl={require('../../assets/Images/Arrow_drop_up.png')}
                        text={'Larger'}
                        textStyle={styles.buttonText}
                        onClick={handleIncreaseIcon}
                      />
                    </View>
                    <View>
                      <Image
                        source={require('../../assets/Images/SpacingFrame.png')}
                        style={styles.iconSizeStyle(iconSize)}
                      />
                    </View>
                    <View>
                      <CustomButton
                        btnStyle={styles.customButton}
                        IconUrl={require('../../assets/Images/Arrow_drop_down.png')}
                        text={'Smaller'}
                        textStyle={styles.buttonText}
                        onClick={handleDecreaseIcon}
                      />
                    </View>
                  </View>
                </View>
                <View style={styles.footerView}>
                  <View>
                    <CustomButton
                      btnStyle={styles.customBtn}
                      IconUrl={require('../../assets/Images/AddMain.png')}
                      text={'Cancel'}
                      iconStyle={styles.iconStyle}
                      textStyle={styles.buttonText}
                      onClick={handlePswdModal}
                    />
                  </View>
                  <View>
                    <CustomButton
                      btnStyle={styles.customBtn}
                      IconUrl={require('../../assets/Images/save.png')}
                      text={'Save'}
                      iconStyle={styles.iconSaveStyle}
                      textStyle={styles.buttonText}
                      onClick={handlePswdModal}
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
    height: (WINDOWHEIGHT * 30) / 100,
    width: ChangePswdModal.WIDTH,
    borderRadius: 10,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  textdesc: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
  },
  viewTxt: {
    alignSelf: alignProps.ITEMSCENTER,
  },
  headerView: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: '10%',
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
    backgroundColor: Colors.inptContainerColor,
    height: 40,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.black,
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
  },
  iconSaveStyle: {
    tintColor: Colors.black,
    width: 20,
    height: 20,
  },
});
