import React, { useState } from 'react';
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

import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import LogoutIcon from '../../assets/Images/logout.svg';
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import CheckRingIcon from '../../assets/Images/CheckRing.svg';
import TimeLogIcon from '../../assets/Images/TimeLog.svg';
import {CommonActions, useNavigation} from '@react-navigation/native';
import DynamicButton from '../DynamicButton';
import { clearLicenseCache, removeAllLicenseKeys } from '../../screens/login/pinStore';
import { clockInOut } from '../../services/StatusChangeService';
import { setPendingClockOut } from '../../store/TimesheetClockInStore';
import { clearGlobalSearchState } from '../../store/GlobalSearchStore';
import { settings_modal_test_ids } from '../../utils/AutomationTestId';


const LogoutModal = ({
  handlePswdModal,
  navigation,
  when,
  visible,
  handleSettingsModal,
  isclockedIn,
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
  const [clockOutLoading, setClockOutLoading] = useState(false);
  const logoutFun = async (withClockOut = false) => {
    try {
      if (withClockOut) {
        try { await clockInOut('Clock Out'); } catch (err) {}
        setPendingClockOut(true);
      }
      await removeUserFromStorageAsync(Strings.EWWWDATE);
      await removeUserFromStorageAsync(Strings.LASTDATE);
      await removeUserFromStorageAsync(Strings.SET_SELECTED_STATUS);
      await removeUserFromStorageAsync(Strings.PERSISTENCE_KEY);
      clearGlobalSearchState();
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

  const handleClockOutPress = async () => {
    if (clockOutLoading) return;
    setClockOutLoading(true);
    try {
      await logoutFun(true);
      handleSettingsModal?.();
      handleShowResetPin();
    } finally {
      setClockOutLoading(false);
    }
  };

  const closeModalAndNavigateBack = () => {
    handlePswdModal();

    if (when === Strings.FORGETPASSWORD) {
      navigation.goBack();
    }
  };

  const closeModal = () => {
    handlePswdModal();
    handleCloseLogoutModal();
  }

  const hadleLogout = async () => {
    await logoutFun(false);
    handleSettingsModal?.();
    handleShowResetPin();
  }

  const handleLeftButton = async () => {
    if(isclockedIn){
      hadleLogout();
    } else {
      closeModal();
    }
  }

  const handleRightButton = async () => {
    if(isclockedIn){
      handleClockOutPress();
    } else {
      hadleLogout();
    }
  }

  return (
    <View>
      <Modal
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={visible}>
        <Pressable
          testID={settings_modal_test_ids.logout_modal_backdrop}
          accessible={true}
          accessibilityLabel={settings_modal_test_ids.logout_modal_backdrop}
          onPress={closeModalAndNavigateBack}
          style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView(orientation)}>
              <View style={styles.pswdmodalView(orientation)}>
                <View style={styles.headerRow}>
                  <CustomText
                    txtStyle={styles.headertextLogout(fontSize)}
                    text={Strings.LOGOUT}
                  />
                  <Pressable
                    onPress={closeModal}
                    disabled={clockOutLoading}
                    hitSlop={styles.closeHitSlop}
                    style={styles.closeButton}>
                    <CloseIcon width={20} height={20} />
                  </Pressable>
                </View>

                <View style={styles.logoutView}>
                  <CustomText
                    txtStyle={styles.SubtitleLogout(fontSize)}
                    text={
                      isclockedIn
                      ? 'Would you like to clock out before logging out?'
                      : 'Are you sure you want to logout?'
                    }
                  />
                </View>
                <View style={styles.buttonsView}>

                  <DynamicButton
                    title={isclockedIn ? 'Logout' : 'Cancel'}
                    Icon={isclockedIn ? LogoutIcon : CloseMainIcon}
                    testID={settings_modal_test_ids.logout_modal_logout_button}
                    btnSizeValue={iconSizeValue}
                    disabled={clockOutLoading}
                    onPress={handleLeftButton}
                  />
                  <DynamicButton
                    title={isclockedIn ? "Clock Out" : 'Confirm'}
                    Icon={isclockedIn ? TimeLogIcon : CheckRingIcon}
                    testID={settings_modal_test_ids.logout_modal_clockout_button}
                    btnSizeValue={iconSizeValue}
                    loading={clockOutLoading}
                    onPress={handleRightButton}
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
  headerRow: {
    justifyContent: 'center',
    marginBottom: 4,
  },
  closeButton: {
    position: 'absolute',
    top: 0,
    right: 0,
    zIndex: 1,
  },
  closeHitSlop: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },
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
    marginTop: 16,
  },

  pswdmodalView: orientation => ({
    backgroundColor: Colors.white,
    height: 'auto',
    width: '85%',
    paddingVertical: 20,
    paddingHorizontal: 18,
    // height:
    //   orientation === Varaitions.LANDSCAPE
    //     ? (WINDOWHEIGHT * 17) / 100
    //     : (WINDOWWIDTH * 35) / 100,
    borderRadius: 15,
    position: 'relative',
  }),
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
});
