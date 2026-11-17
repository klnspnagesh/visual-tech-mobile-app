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
import {theme} from '../../theme';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
  paddingValues,
  scaleIconBox,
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
import { useGlobalSessionStore } from '../../store/globalStore';
import { clockInOut } from '../../services/StatusChangeService';
import { setPendingClockOut } from '../../store/TimesheetClockInStore';
import { clearGlobalSearchState } from '../../store/GlobalSearchStore';
import { settings_modal_test_ids } from '../../utils/AutomationTestId';
import ModalHeader from '../molecules/ModalHeader';

const LogoutModal = ({
  handlePswdModal,
  navigation,
  when,
  visible,
  handleSettingsModal,
  isclockedIn,
}) => {
  const naviga = useNavigation();
  const {fontSize} = useFontSize();
  const lockPasscode = useGlobalSessionStore((state)=> state.lockPasscode)
  const orientation = HandleModeChange();
  const iconSizeValue = 20;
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
      lockPasscode();

    } catch (error) {}
  };

  const handleClockOutPress = async () => {
    if (clockOutLoading) return;
    setClockOutLoading(true);
    try {
      await logoutFun(true);
      handleSettingsModal?.();
      // handleShowResetPin();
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

  const hadleLogout = async () => {
    await logoutFun(false);
    handleSettingsModal?.();
    handleShowResetPin();
  }

  const handleLeftButton = async () => {
    if(isclockedIn){
      hadleLogout();
    } else {
     handlePswdModal()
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
                {/* <View style={styles.headerRow}> */}
                  {/* <CustomText */}
                    {/* txtStyle={styles.headertextLogout(fontSize)} */}
                    {/* text={Strings.LOGOUT} */}
                  {/* /> */}
                  {/* <Pressable */}
                    {/* testID={settings_modal_test_ids.logout_modal_close} */}
                    {/* accessible={true} */}
                    {/* accessibilityLabel={settings_modal_test_ids.logout_modal_close} */}
                    {/* onPress={handlePswdModal} */}
                    {/* disabled={clockOutLoading} */}
                    {/* hitSlop={styles.closeHitSlop} */}
                    {/* style={styles.closeButton}> */}
                    {/* <CloseIcon width={theme.iconSize.sm} height={theme.iconSize.sm} /> */}
                  {/* </Pressable> */}
                {/* </View> */}
                <ModalHeader
                  title={Strings.LOGOUT}
                  centerTitle
                  titleStyle={styles.headerTitleSpacing}
                  // Balances the close icon so the title stays centred.
                  // Width computed per render so it follows the icon size setting.
                  left={
                    <View
                      style={[
                        styles.headerCloseSpacer,
                        {width: scaleIconBox(theme.iconSize.sm) - 8},
                      ]}
                    />
                  }
                  onClose={handlePswdModal}
                  closeTestID={settings_modal_test_ids.logout_modal_close}
                  closeDisabled={clockOutLoading}
                  closeIcon={
                    <CloseIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
                  }
                  inset={{top: 20, horizontal: 18}}
                  radius={15}
                />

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
    // marginBottom: 4,
    // Keeps the centred title clear of the close icon floating at the right.
    // paddingHorizontal: theme.iconSize.sm + 4,
    // backgroundColor: Colors.modalHeaderBg,
    // Cancel the pswdmodalView padding so the red bar runs edge to edge.
    marginTop: -20,
    marginHorizontal: -18,
    marginBottom: 8,
    paddingHorizontal: theme.iconSize.sm + 16,
    paddingVertical: 8,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
  },
  closeButton: {
    position: 'absolute',
    top: 0,
    // right: 0,
    // Sit inside the red bar, vertically centred.
    bottom: 0,
    right: 12,
    justifyContent: 'center',
    zIndex: 1,
  },
  headerTitleSpacing: {
    letterSpacing: theme.letterSpacing.wide,
  },
  // Same width as the close icon minus the left slot's 8px margin.
  headerCloseSpacer: {
    // Same width as the close icon minus the left slot's 8px margin; the
    // scaled width is applied inline in the JSX.
    width: theme.iconSize.sm - 8,
  },
  closeHitSlop: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },
  headertextLogout: fontSize => ({
    fontSize: theme.fontSize.lg,
    letterSpacing: theme.letterSpacing.wide,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
    // marginTop: 10,
    textAlign: alignProps.ITEMSCENTER,
  }),

  SubtitleLogout: fontSize => ({
    fontSize: theme.fontSize.px17,
    letterSpacing: theme.letterSpacing.wide,
    fontFamily: theme.fontFamily.medium,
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
