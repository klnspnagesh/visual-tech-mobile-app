import React from 'react';
import {
  View,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
  StyleSheet,
  Text,
} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  LettersSpacing,
  alignProps,
  increaseFontSize,
  increaseIconSize,
  paddingValues,
} from '../../utils/Values';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import {UseAppContext} from '../../screens/AppContextLogin/LoginAppContext';
import {
  removeUserFromStorageAsync,
} from '../../services/LocalStorage';
import {
  ENTERPASSCODE,
  WINDOWWIDTH,
} from '../../utils/constants';
import {useFontSize} from '../FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';

import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import CheckRingIcon from '../../assets/Images/CheckRing.svg';
import {CommonActions, useNavigation} from '@react-navigation/native';
import DynamicButton from '../DynamicButton';
import { scale } from '../../utils/Responsive';
import { clearLicenseCache, removeAllLicenseKeys } from '../../screens/login/pinStore';


const LogoutModal = ({
  handlePswdModal,
  navigation,
  when,
  visible,
  handleSettingsModal,
}) => {
  const naviga = useNavigation();
  const {fontSize, iconSize} = useFontSize();
  const state = UseAppContext();
  const {
    handleCloseLogoutModal,
    hasPin,
    handleHideResetPin,
    usePasswordLogin,
    handleShowResetPin,
    handleClearPassword,
    handlePinVerification,
  } = state;
  const orientation = HandleModeChange();
  const iconSizeValue = increaseIconSize(20, iconSize);
  const logoutFun = async () => {
    try {
      await removeUserFromStorageAsync(Strings.EWWWDATE);
      await removeUserFromStorageAsync(Strings.LASTDATE);
      await removeUserFromStorageAsync(Strings.SET_SELECTED_STATUS);
      await removeUserFromStorageAsync(Strings.PERSISTENCE_KEY);
//  await removeAllLicenseKeys();   

    // clearLicenseCache();
      handlePinVerification(false);
      naviga.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{name: ENTERPASSCODE}],
        }),
      );

      handleCloseLogoutModal();
      handleHideResetPin();
      // if (hasPin && usePasswordLogin) {

      //   // SubNavigation({
      //   //   to: ENTERPASSCODE,
      //   //   params: '',
      //   //   navigation: navigation,
      //   // });

      // } else {
      //   // db.transaction(tx => {
      //   //   dropqueries.forEach(query => {
      //   //     tx.executeSql(query, [], (_, _resultSet) => {});
      //   //   });
      //   // });

      //   setTimeout(() => {
      //     LogoutNavigation({
      //       to: Strings.AUTHPAGE,
      //       params: '',
      //       navigation: navigation,
      //     });
      //     handleCloseLogoutModal();
      //   }, 500);
      // }
    } catch (error) {}
  };
  const deleteSocketConnection = async () => {
    return new Promise(resolve => {
      let socket = io('https://vtapi-dev.azurewebsites.net'); // Declare the socket globally
      if (socket) {
        socket.off('updateEvent'); // Remove specific event listener
        socket.disconnect(); // Disconnect from the server
        socket = null; // Reset socket variable
      }
      resolve();
    });
  };

  const closeModalAndNavigateBack = () => {
    handlePswdModal();

    if (when === Strings.FORGETPASSWORD) {
      navigation.goBack();
    }
  };

  return (
    <View>
      <Modal
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={visible}>
        <Pressable
          onPress={closeModalAndNavigateBack}
          style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView(orientation)}>
              <View style={styles.pswdmodalView(orientation)}>
                <View>
                  <CustomText
                    txtStyle={styles.headertextLogout(fontSize)}
                    text={Strings.LOGOUT}
                  />
                </View>

                <View style={styles.logoutView}>
                  <CustomText
                    txtStyle={styles.SubtitleLogout(fontSize)}
                    text={Strings.SUBTITLELOGOUT}
                  />
                </View>
                <View style={styles.buttonsView}>

                  <DynamicButton
                    title={'Cancel'}
                    Icon={CloseMainIcon}
                    btnSizeValue={iconSizeValue}
                    onPress={() => {
                      handlePswdModal();
                      handleCloseLogoutModal();
                    }}
                  />
                  <DynamicButton
                    title="Confirm"
                    Icon={CheckRingIcon}
                    btnSizeValue={iconSizeValue}
                    onPress={() => {
                      handleSettingsModal?.();
                      logoutFun();
                      handleShowResetPin();
                    }}
                  />
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default LogoutModal;

const styles = StyleSheet.create({
  // logoutView: {flex: 1, marginTop: 13, alignItems: alignProps.ITEMSCENTER},
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  rowStyle: {flexDirection: FlexProps.DIRECTIONROW},
  headertextLogout: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    // marginTop: 10,
    textAlign: alignProps.ITEMSCENTER,
  }),

  SubtitleLogout: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.gray1,
    textAlign: alignProps.ITEMSCENTER,
    marginTop: 8,
  }),
  buttonsView: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingVertical:scale(4)
  },

  pswdmodalView: orientation => ({
    backgroundColor: Colors.white,
    height: 'auto',
    paddingVertical: 20,
    // height:
    //   orientation === Varaitions.LANDSCAPE
    //     ? (WINDOWHEIGHT * 17) / 100
    //     : (WINDOWWIDTH * 35) / 100,
    // width: (WINDOWWIDTH * 82) / 100,
    borderRadius: 15,
  }),
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
});
