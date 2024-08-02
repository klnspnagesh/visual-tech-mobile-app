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
  removeUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import {ENTERPIN, Varaitions, WINDOWWIDTH} from '../../utils/constants';
import {useFontSize} from '../FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LogoutModal = ({handlePswdModal, handleModal, navigation, when}) => {
  const {fontSize, iconSize} = useFontSize();
  const state = UseAppContext();
  const {
    handleCloseLogoutModal,
    hasPin,
    handleHideResetPin,
    usePasswordLogin,
    handleShowResetPin,
    handleClearPassword
  } = state;

  const clearAsyncStorage = async () => {
    try {
      await AsyncStorage.clear();
    } catch (e) {
      // handle error
    }
  }; 
  
  const logoutFun = async () => {
    console.log('lsdjflksjdflkj');
    await removeUserFromStorageAsync('DownloadCount');
    await removeUserFromStorageAsync(Strings.EWWWDATE);
    await removeUserFromStorageAsync(Strings.LASTDATE);
    await removeUserFromStorageAsync(Strings.SET_SELECTED_STATUS);
if(Platform.OS === 'ios')
{
  handleClearPassword();
  clearAsyncStorage();
}
    if (hasPin && usePasswordLogin) {
      SubNavigation({
        to: ENTERPIN,
        params: '',
        navigation: navigation,
      });
      handleCloseLogoutModal();
      handleHideResetPin();
    } else {
      db.transaction(tx => {
        dropqueries.forEach(query => {
          tx.executeSql(query, [], (_, resultSet) => {});
        });
      });
      LogoutNavigation({
        to: Strings.AUTHPAGE,
        navigation: navigation,
      });
      handleCloseLogoutModal();
    }
  };

  const closeModalAndNavigateBack = () => {
    handlePswdModal(); // Close the current modal

    if (when === Strings.FORGETPASSWORD) {
      navigation.goBack(); // Navigate back if 'FORGET_PASSWORD'
    }
  };

  let orientation = HandleModeChange();

  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <TouchableOpacity
          onPress={closeModalAndNavigateBack}
          style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView}>
              <View style={styles.pswdmodalView(orientation)}>
                <View style={{flex: 0.8}}>
                  <CustomText
                    txtStyle={styles.headertextLogout(fontSize)}
                    text={Strings.LOGOUT}
                  />
                </View>

                <View style={styles.logoutView(orientation)}>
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
    </View>
  );
};

export default LogoutModal;

const styles = StyleSheet.create({
  logoutView: orientation => ({
    flex: 1.5,
    // marginTop: orientation === Varaitions.LANDSCAPE ? 0 : 10,
    alignItems: alignProps.ITEMSCENTER,
  }),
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

  pswdmodalView: orientation => ({
    backgroundColor: Colors.white,
    height: orientation === Varaitions.LANDSCAPE ? '30%' : '17%',
    width: (WINDOWWIDTH * 84) / 100,
    borderRadius: 15,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  }),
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
    flex: 1,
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
