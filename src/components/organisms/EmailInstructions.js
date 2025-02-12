import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import CustomButton from '../atoms/CustomButton';
import Colors from '../../utils/Colors';
import {
  ChangePswdModal,
  FontsFamily,
  FontsValues,
  LettersSpacing,
  increaseFontSize,
  paddingValues,
} from '../../utils/Values';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {LogoutNavigation} from '../../navigation/SubNavigation';
import {
  LOGIN,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../utils/constants';
import {useFontSize} from '../FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';

const logoutFun = navigation => {
  //   AsyncStorage.clear();
  LogoutNavigation({
    to: LOGIN,
    navigation: navigation,
  });
};

const Emailinstructions = ({
  handleInstructionModal,
  handleModal,
  navigation,
  when,
  userName,
}) => {
  const {fontSize, iconSize} = useFontSize();

  let orientation = HandleModeChange();

  const closeModalAndNavigateBack = () => {
    handleInstructionModal(); // Close the current modal

    if (when === Strings.FORGETPASSWORD) {
      navigation.goBack(); // Navigate back if 'FORGET_PASSWORD'
    }
  };

  return (
    <View>
      <Modal
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <TouchableOpacity
          onPress={closeModalAndNavigateBack}
          style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView(orientation)}>
              <View style={styles.pswdmodalView(orientation)}>
                <View>
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={Strings.FORGOTOTPRESET}
                  />
                </View>
                <View style={styles.viewTxt}>
                  <CustomText
                    txtStyle={styles.textdesc(fontSize)}
                    // text={Strings.FORGOTPSWDTXT}
                    text={`${Strings.FORGOTPSWDTXT} ${userName}`}
                  />
                </View>

                <View>
                  <CustomButton
                    btnStyle={styles.customButton}
                    text={Strings.RETURNHOME}
                    textStyle={styles.buttonText(fontSize)}
                    onClick={() => logoutFun(navigation)}
                  />
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default Emailinstructions;

const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingTop: 5,
    textAlign: 'center',
  }),
  pswdmodalView: orientation => ({
    margin: 20,
    // justifyContent: 'center',
    // alignItems: 'center',
    backgroundColor: Colors.white,
    // height: '20%',
    height:
      orientation === Varaitions.LANDSCAPE ? (WINDOWWIDTH * 38) / 100 : '19%',
    width: ChangePswdModal.WIDTH,
    borderRadius: 10,
  }),
  textdesc: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 1,
    color: Colors.black3,
  }),
  viewTxt: {
    padding: paddingValues.PADDING_10,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customButton: {
    width: '90%',
    alignSelf: 'center',
    backgroundColor: Colors.blue7,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.white,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: 'uppercase',
  }),
});
