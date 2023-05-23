import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Dimensions,
} from 'react-native';
import CustomButton from '../atoms/CustomButton';
import Colors from '../../utils/Colors';
import {FontsFamily, FontsValues, LettersSpacing} from '../../utils/Values';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LogoutNavigation } from '../../navigation/SubNavigation';
import {LOGIN} from '../../utils/constants';

const windowWidth = Dimensions.get('window').width;

const logoutFun = (navigation) => {
  AsyncStorage.clear();
  LogoutNavigation({
    to: LOGIN,
    navigation: navigation,
  });
};

const ChangePasswordModal = ({handlePswdModal, handleModal,navigation}) => {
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
                <View>
                  <CustomText
                    txtStyle={styles.headertext}
                    text={Strings.passwordReset}
                  />
                </View>
                <View style={styles.viewTxt}>
                  <CustomText
                    txtStyle={styles.textdesc}
                    text={Strings.pswdtxt}
                  />
                </View>

                <View>
                  <CustomButton
                    btnStyle={styles.customButton}
                    text={Strings.retrnhome}
                    textStyle={styles.buttonText}
                    onPress={() => logoutFun(navigation)}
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
  headertext: {
    fontSize: FontsValues.SEMIMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingTop: 5,
    textAlign: 'center',
  },
  pswdmodalView: {
    margin: 20,
    backgroundColor: Colors.white,
    height: '25%',
    width: (windowWidth * 89) / 100,
    borderRadius: 10,
  },
  textdesc: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
  },
  viewTxt: {
    padding: 10,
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
  buttonText: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.white,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: 'uppercase',
  },
});
