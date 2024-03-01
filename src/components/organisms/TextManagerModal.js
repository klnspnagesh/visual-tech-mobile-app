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
import CustomText from '../atoms/CustomText';
import CustomButton from '../atoms/CustomButton';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {
  ChangePswdModal,
  FontsFamily,
  LettersSpacing,
  increaseFontSize,
  paddingValues,
  FontsValues,
  IconSizes,
  increaseIconSize,
} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import {useFontSize} from '../FontSizeContext';
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';

const TextManagerModal = ({handlePswdModal, handleModal, navigation, when}) => {
  const {fontSize, iconSize, updateFontSize, updateIconSize} = useFontSize();

  const handleIncreaseFont = () => {
    updateFontSize(fontSize + 2);
  };

  const handleIncreaseIcon = () => {
    updateIconSize(iconSize + 2);
  };

  const handleDecreaseFont = () => {
    updateFontSize(fontSize - 2);
  };

  const handleDecreaseIcon = () => {
    updateIconSize(iconSize - 2);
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
                  <View
                    style={{
                      flexDirection: 'row',
                      width: '70%',
                      alignSelf: 'center',
                      alignItems: 'center',
                      justifyContent: 'space-around',
                    }}>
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
                  <View
                    style={{
                      flexDirection: 'row',
                      width: '70%',
                      alignSelf: 'center',
                      alignItems: 'center',
                      justifyContent: 'space-around',
                    }}>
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
  modalfirst: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },
  headertext: {
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    textAlign: 'center',
    fontSize: FontsValues.MEDIUM,
  },
  pswdmodalView: {
    backgroundColor: Colors.white,
    height: (WINDOWHEIGHT * 30) / 100,
    width: ChangePswdModal.WIDTH,
    borderRadius: 10,
    justifyContent: 'space-around',
  },
  textdesc: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
  },
  viewTxt: {
    alignSelf: 'center',
  },
  headerView: {
    flexDirection: 'row',
    height: '10%',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  footerView: {
    flexDirection: 'row',
    height: '20%',
    width: '100%',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customButton: {
    flexDirection: 'row',
    width: 90,
    alignSelf: 'center',
    backgroundColor: Colors.inptContainerColor,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.black,
    paddingRight: 5,
  },
  customBtn: {
    flexDirection: 'row',
    width: (WINDOWWIDTH * 40) / 100,
    alignSelf: 'center',
    backgroundColor: Colors.inptContainerColor,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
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
    alignItems: 'center',
    justifyContent: 'center',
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
    justifyContent: 'space-around',
    alignItems: 'center',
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
