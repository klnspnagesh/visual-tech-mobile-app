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
import {LOGIN} from '../../utils/constants';
import {useFontSize} from '../FontSizeContext';
import {stopBackgroundTasks} from '../../services/CustomisedBGActions.android';

const logoutFun = navigation => {
  AsyncStorage.clear();
  stopBackgroundTasks();
  LogoutNavigation({
    to: LOGIN,
    navigation: navigation,
  });
};

const ChangePasswordModal = ({
  handlePswdModal,
  handleModal,
  navigation,
  when,
}) => {
  const {fontSize} = useFontSize();

  const closeModalAndNavigateBack = () => {
    handlePswdModal(); // Close the current modal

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
            <TouchableWithoutFeedback style={styles.pswdmodalView}>
              <View style={styles.pswdmodalView}>
                <View>
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={Strings.PASSWORDRESET}
                  />
                </View>
                <View style={styles.viewTxt}>
                  <CustomText
                    txtStyle={styles.textdesc(fontSize)}
                    text={Strings.PSWDTXT}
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

export default ChangePasswordModal;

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
  pswdmodalView: {
    margin: 20,
    backgroundColor: Colors.white,
    height: ChangePswdModal.HEIGHT,
    width: ChangePswdModal.WIDTH,
    borderRadius: 10,
  },
  textdesc: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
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
