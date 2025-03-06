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
  ChangePswdModal,
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  LettersSpacing,
  alignProps,
  increaseFontSize,
  paddingValues,
} from '../../utils/Values';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import {LogoutNavigation} from '../../navigation/SubNavigation';
import {dropqueries} from '../../sqlDatabase/Script.json';
import db from '../../sqlDatabase/SqliteMainDb';
import {UseAppContext} from '../../screens/AppContextLogin/LoginAppContext';
import {
  getUserFromStorageAsync,
  removeUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import {ENTERPASSCODE, ENTERPIN} from '../../utils/constants';
import {useFontSize} from '../FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import AsyncStorage from '@react-native-async-storage/async-storage';
import io from 'socket.io-client';

const LogoutModal = ({
  handlePswdModal,
  handleModal,
  navigation,
  when,
  ModalVisible,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const state = UseAppContext();
  const {
    handleCloseLogoutModal,
    hasPin,
    handleHideResetPin,
    usePasswordLogin,
    handleShowResetPin,
    handleClearPassword,
  } = state;

  // const logoutFun = async () => {
  //   // await removeUserFromStorageAsync('DownloadCount');
  //   await removeUserFromStorageAsync(Strings.EWWWDATE);
  //   await removeUserFromStorageAsync(Strings.LASTDATE);
  //   await removeUserFromStorageAsync(Strings.SET_SELECTED_STATUS);

  //   if (hasPin && usePasswordLogin) {
  //     SubNavigation({
  //       to: ENTERPASSCODE,
  //       params: '',
  //       navigation: navigation,
  //     });
  //     handleCloseLogoutModal();
  //     handleHideResetPin();
  //   } else {
  //     db.transaction(tx => {
  //       dropqueries.forEach(query => {
  //         tx.executeSql(query, [], (_, resultSet) => {});
  //       });
  //     });
  //     LogoutNavigation({
  //       to: Strings.AUTHPAGE,
  //       params: '',
  //       navigation: navigation,
  //     });
  //     handleCloseLogoutModal();
  //   }
  // };

  const logoutFun = async () => {
    try {
      // Delete the socket connection before logging out
      // await deleteSocketConnection();
 
      // Remove async storage data
      await removeUserFromStorageAsync(Strings.EWWWDATE);
      await removeUserFromStorageAsync(Strings.LASTDATE);
      await removeUserFromStorageAsync(Strings.SET_SELECTED_STATUS);
 
      if (hasPin && usePasswordLogin) {
        SubNavigation({
          to: ENTERPASSCODE,
          params: '',
          navigation: navigation,
        });
        handleCloseLogoutModal();
        handleHideResetPin();
      } else {
        db.transaction(tx => {
          dropqueries.forEach(query => {
            tx.executeSql(query, [], (_, resultSet) => {
              console.log('Query executed:', resultSet);
            });
          });
        });
 
        // Ensure navigation happens after cleanup
        setTimeout(() => {
          LogoutNavigation({
            to: Strings.AUTHPAGE,
            params: '',
            navigation: navigation,
          });
          handleCloseLogoutModal();
        }, 500);
      }
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };
  const deleteSocketConnection = async () => {
    return new Promise(resolve => {
      let socket = io('https://vtapi-dev.azurewebsites.net'); // Declare the socket globally
      if (socket) {
        socket.off('updateEvent'); // Remove specific event listener
        socket.disconnect(); // Disconnect from the server
        socket = null; // Reset socket variable
        console.log('Socket connection deleted');
      }
      resolve();
    });
  };

  const closeModalAndNavigateBack = () => {
    handlePswdModal(); // Close the current modal

    if (when === Strings.FORGETPASSWORD) {
      navigation.goBack(); // Navigate back if 'FORGET_PASSWORD'
    }
  };

  return (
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

                <View style={styles.ConformCancelMainView}>
                  <TouchableOpacity
                    onPress={() => {
                      handleCloseLogoutModal();
                    }}
                    style={styles.CancelView}>
                    <Text style={styles.ConformCancelText(fontSize)}>
                      {Strings.CANCEL}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      logoutFun();
                      handleShowResetPin();
                      saveUserInLocalStorageAsync(
                        true,
                        Strings.USE_PASSCODE_LOGIN,
                      );
                    }}
                    style={styles.ConformView}>
                    <Text style={styles.ConformCancelText(fontSize)}>
                      {Strings.CONFIRM}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
  );
};

export default LogoutModal;

const styles = StyleSheet.create({
  logoutView: {flex: 1, marginTop: 13, alignItems: alignProps.ITEMSCENTER},
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },

  headertextLogout: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    marginTop: 10,
    textAlign: alignProps.ITEMSCENTER,
  }),

  SubtitleLogout: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.gray1,
    textAlign: alignProps.ITEMSCENTER,
  }),

  pswdmodalView: {
    backgroundColor: Colors.white,
    height: '17%',
    width: ChangePswdModal.WIDTH,
    borderRadius: 15,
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
