import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Text,
  Platform,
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
import {SubNavigation, LogoutNavigation} from '../../navigation/SubNavigation';
import {dropqueries} from '../../sqlDatabase/Script.json';
import db from '../../sqlDatabase/SqliteMainDb';
import {UseAppContext} from '../../screens/AppContextLogin/LoginAppContext';
import {
  getUserFromStorageAsync,
  removeUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import {
  ENTERPASSCODE,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../utils/constants';
import {useFontSize} from '../FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import Icon from 'react-native-vector-icons/Ionicons';
import {WoDetailsStyles} from '../../screens/workorderdetails/WoDetailsStyles';

import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import CheckRingIcon from '../../assets/Images/CheckRing.svg';
import {CommonActions, useNavigation} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
    // handleEnabledTraining
  } = state;
  const orientation = HandleModeChange();
  const iconSizeValue = increaseIconSize(20, iconSize);
  const logoutFun = async () => {
    try {
      await removeUserFromStorageAsync(Strings.EWWWDATE);
      await removeUserFromStorageAsync(Strings.LASTDATE);
      await removeUserFromStorageAsync(Strings.SET_SELECTED_STATUS);
      await removeUserFromStorageAsync(Strings.PERSISTENCE_KEY);

      handlePinVerification(false);
      naviga.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{name: ENTERPASSCODE}],
        }),
      );

      handleCloseLogoutModal();
      handleHideResetPin();
      // handleEnabledTraining(false)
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
        <TouchableOpacity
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
                  <View
                    style={{alignItems: 'center', justifyContent: 'center'}}>
                    <TouchableOpacity
                      style={styles.cancelView}
                      onPress={() => {
                        handlePswdModal();
                        handleCloseLogoutModal();
                      }}>
                      <View style={styles.rowStyle}>
                        <Text style={styles.cancelTxt}>Cancel</Text>

                        <CloseMainIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </View>
                    </TouchableOpacity>
                  </View>
                  <View>
                    <TouchableOpacity
                      style={styles.cancelView}
                      onPress={() => {
                        handleSettingsModal?.();
                        logoutFun();
                        handleShowResetPin();
                      }}>
                      <View style={styles.rowStyle}>
                        <Text style={styles.cancelTxt}>Confirm</Text>
                        <CheckRingIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </View>
                    </TouchableOpacity>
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
    marginTop: 20,
  },

  pswdmodalView: orientation => ({
    backgroundColor: Colors.white,
    height: 'auto',
    paddingVertical: 20,
    // height:
    //   orientation === Varaitions.LANDSCAPE
    //     ? (WINDOWHEIGHT * 17) / 100
    //     : (WINDOWWIDTH * 35) / 100,
    width: (WINDOWWIDTH * 82) / 100,
    borderRadius: 15,
  }),
  cancelView: {
    height: 40,
    width: 100,
    borderRadius: 8,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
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
    width: '90%',
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.blue7,
    height: 20,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  cancelTxt: {
    fontSize: 14,
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  ConformCancelMainView: {
    display: FlexProps.FLEX,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    alignItems: alignProps.ITEMSCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    position: 'absolute',
    borderTopColor: 'rgb(194,194,194)',
    borderTopWidth: 1,
    width: '100%',
    bottom: 3,
  },

  CancelView: {
    width: '50%',
    padding: 10,
  },

  ConformView: {
    borderLeftColor: 'rgb(194,194,194)',
    borderLeftWidth: 1,
    width: '50%',
    padding: 10,
  },

  ConformCancelText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
  }),
});
