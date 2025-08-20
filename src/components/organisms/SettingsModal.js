import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';

import {
  ENTERPASSCODE,
  RESET_PASSWORD,
  settingsTechName,
  Varaitions,
} from '../../utils/constants';
import ChangePasswordModal from './ChangePasswordModal';
import UpdateModal from './UpdateModal';
import LogoutModal from './LogoutModal';
import {
  FontsFamily,
  FontsValues,
  LettersSpacing,
  IconSizes,
  JustifyContentProps,
  alignProps,
  FlexProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import MessageDialog from '../../technician/profile/modals/MessageDialog';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import TextManagerModal from './TextManagerModal';
import {LogoutNavigation, SubNavigation} from '../../navigation/SubNavigation';
import {UseAppContext} from '../../screens/AppContextLogin/LoginAppContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import Settingstyles from './Orientation';
import {useFontSize} from '../FontSizeContext';
import {uploadTransactions} from '../../services/TransactionUploader';
import {WorkOrderUseContext} from '../../screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {getTransactions} from '../../services/DbInteractor';
import {getSpecificUserDetails} from '../../services/AuthService';
import {localdbAllCustomers} from '../../sqlDatabase/LocalDbComponents/DbAllCustomers';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import { CommonActions, useNavigation } from '@react-navigation/native';

const SettingsModal = ({ModalVisible, handleModal, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const naviga = useNavigation()
  const [changePswdModalVisible, setchangePswdModalVisible] =
    React.useState(false);
  const [textManagerModal, setTextManagerModal] = React.useState(false);
  const [updateModalVisible, setupdateModalVisible] = React.useState(false);
  const [messageDialogVisible, setMessageDialogVisible] = React.useState(false);
  const [logoutModal, setLogoutModal] = React.useState(false);
  const [transData, setTransData] = useState([]);
  const [techData, setTechData] = useState({});
  const [progress, setProgress] = useState(0);
  const state = UseAppContext();
  const workOrderState = WorkOrderUseContext();
  const {handleSyncInProgress, handleSyncComplete} = workOrderState;
  const {logoutModalStatus, handleOpenLogoutModal, handleUsePasswordLogin, handlePinVerification,handleIsFromPinManager} =
    state;

  const orientation = HandleModeChange();

  const getUserFromStorage = React.useCallback(async () => {
    const techId = await getUserFromStorageAsync(Strings.TECH_ID);
    const resp = await getSpecificUserDetails(techId);
    setTechData(resp);
  }, []);

  React.useEffect(() => {
    getUserFromStorage();
  }, [getUserFromStorage]);

  const handleLogoutModal = () => {
    setLogoutModal(true);
    // handleOpenLogoutModal();
    // handleUsePasswordLogin();
  };

  const transactionFun = () => {
    ModalVisible();
    navigation.navigate(Strings.DBTRANSACTION);
  };

    const reportBugFun = () => {
    ModalVisible();
    navigation.navigate(Strings.REPORTBUG);
  };

  const [isDownloading, setIsDownloading] = useState(false);

  const downloadCustomers = async () => {
    setIsDownloading(true);
    setProgress(0);

    await localdbAllCustomers(percent => {
      setProgress(percent);
    });

    setIsDownloading(false);
  };

  const handlePinManager = async () => {
    const storedPassCode = await getUserFromStorageAsync(Strings.PASSCODE);

    if (storedPassCode?.length > 0) {
      ModalVisible();
handlePinVerification(false)  
handleIsFromPinManager(true)
      naviga.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: ENTERPASSCODE, params: storedPassCode }],
        })
      );
  //      props.navigation.reset({
  //   index: 0,
  //   routes: [{name: `${props.to}`, params: props.params}],
  // });
      // LogoutNavigation({
      //   to: Strings.AUTHPAGE,
      //   params: storedPassCode,
      //   navigation: navigation,
      // });
    }
  };

  const handleSyncOfflineTransactionsButtonClick = () => {
    // Run uploadTransactions in the background
    setTimeout(async () => {
      await uploadTransactions(handleSyncComplete, handleSyncInProgress);
    }, 0);
  };

  useEffect(() => {
    getTransData();
  }, [ModalVisible]);

  const getTransData = async () => {
    const data = await getTransactions();
    setTransData(data);
  };

  const iconSizeValue = increaseIconSize(22, iconSize);
  return (
    <ScrollView
      scrollEnabled={orientation === Varaitions.LANDSCAPE ? true : false}>
      <Modal
        animationType={Strings.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <TouchableOpacity onPress={ModalVisible} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.settingsmodalView}>
              <View
                style={
                  orientation === Varaitions.LANDSCAPE
                    ? Settingstyles.settingsmodalViewLandscape
                    : Settingstyles.settingsmodalView
                }>
                <View style={styles.settingstxtView}>
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={settingsTechName(
                      `${techData?.first_name} ${techData?.last_name?.trim()}`,
                    )}
                  />
                  <View>
                    <TouchableOpacity
                      onPress={ModalVisible}
                      style={{marginTop: 2}}>
                      <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                      {/* <Image
                        source={require('../../assets/Images/CloseOverlay.png')}
                        style={styles.closeModalImage(iconSize)}
                      /> */}
                    </TouchableOpacity>
                  </View>
                </View>

                {techData && Object.keys(techData).length > 0 ? (
                  <View style={styles.profileView}>
                    <Text style={styles.profileInfo(fontSize)}>
                      Phone Number: {techData?.telephone}
                    </Text>
                    <Text style={styles.profileInfo(fontSize)}>
                      Email: {techData?.email}
                    </Text>
                  </View>
                ) : null}

                <ScrollView
                  scrollEnabled={
                    orientation === Varaitions.LANDSCAPE ? true : false
                  }>
                  <TouchableOpacity
                    onPress={() => {
                      ModalVisible();
                      SubNavigation({
                        to: RESET_PASSWORD,
                        params: '',
                        navigation: navigation,
                      });
                      ModalVisible();
                    }}>
                    <View style={styles.firstView}>
                      <CustomText
                        txtStyle={styles.innerTextView(fontSize)}
                        text={Strings.CHANGEPSWD}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={transactionFun}>
                    <View style={styles.firstView}>
                      <CustomText
                        txtStyle={styles.innerTextView(fontSize)}
                        text={Strings.TRANSACTIONLOG}
                      />
                    </View>
                  </TouchableOpacity>


                          <TouchableOpacity  onPress={reportBugFun}>
                    <View style={styles.firstView}>
                      <CustomText
                        txtStyle={styles.innerTextView(fontSize)}
                        text={Strings.REPORTABUG}
                      />
                    </View>
                  </TouchableOpacity>
                  {/* .............
                  <TouchableOpacity
                    style={styles.firstView}
                    onPress={downloadCustomers}
                    disabled={isDownloading}>
                    <View style={styles.row}>
                      <Text style={styles.innerTextView(fontSize)}>
                        Downloading Customers
                        {isDownloading ? `: ${progress}%` : ''}
                      </Text>
                      {isDownloading && (
                        <ActivityIndicator
                          size="small"
                          color="#007bff"
                          style={{marginLeft: 8}}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
............. */}

                  <TouchableOpacity onPress={() => setTextManagerModal(true)}>
                    <View style={styles.firstView}>
                      <CustomText
                        txtStyle={styles.innerTextView(fontSize)}
                        text={Strings.TEXT_ICON_SETTING}
                      />
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      handlePinManager();
                    }}>
                    <View style={styles.firstView}>
                      <CustomText
                        txtStyle={styles.innerTextView(fontSize)}
                        text={Strings.PIN_MANAGER_MODAL}
                      />
                    </View>
                  </TouchableOpacity>

                  {workOrderState.transactionProcess === false ? (
                    <TouchableOpacity
                      onPress={async () => {
                        handleSyncOfflineTransactionsButtonClick();
                        handleSyncInProgress();
                      }}>
                      <View
                        style={[
                          styles.firstView,
                          transData.length > 0
                            ? {backgroundColor: '#ffcccb'}
                            : {backgroundColor: '#ffffff'},
                        ]}>
                        {/* place a icon to show green or red such transaction syc status */}
                        <CustomText
                          txtStyle={styles.innerTextView(fontSize)}
                          text="Sync Offline Transactions"
                        />
                      </View>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity disabled={true}>
                      <View style={styles.firstView}>
                        <CustomText
                          txtStyle={styles.innerTextView(fontSize)}
                          text="Sync Offline in Progression"
                        />

                        <View style={{marginTop: 2}}>
                          <ActivityIndicator size="small" />
                        </View>
                      </View>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    onPress={() => {
                      handleLogoutModal();
                    }}>
                    <View style={styles.firstView}>
                      <CustomText
                        txtStyle={styles.innerTextView(fontSize)}
                        text={Strings.LOGOUT}
                      />
                    </View>
                  </TouchableOpacity>
                </ScrollView>

                <View style={styles.versionView}>
                  <Text style={styles.profileInfo(fontSize)}>
                    App Version : Dev-19-08-2025
                  </Text>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
        <LogoutModal
          navigation={navigation}
          handlePswdModal={() => setLogoutModal(false)}
          ModalVisible={ModalVisible}
          visible={logoutModal}
        />
        <ChangePasswordModal
          handlePswdModal={() => setchangePswdModalVisible(false)}
          handleModal={changePswdModalVisible}
          navigation={navigation}
        />
        <TextManagerModal
          handlePswdModal={() => setTextManagerModal(false)}
          handleModal={textManagerModal}
          navigation={navigation}
        />
        <UpdateModal
          handleUpdateModal={() => setupdateModalVisible(false)}
          handleModal={updateModalVisible}
          navigation={navigation}
        />
        <MessageDialog
          isVisible={messageDialogVisible}
          onClose={() => setMessageDialogVisible(false)}
          navigation={navigation}
        />
      </Modal>
    </ScrollView>
  );
};

export default SettingsModal;
const styles = StyleSheet.create({
  closeModalImage: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  modalfirst: {
    height: '110%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  firstView: {
    marginTop: 5,
    alignItems: alignProps.ITEMSCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 10,
    height: 39,
    width: '100%',
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#CCCCCC',
  },
  settingstxtView: {
    flexDirection: 'row',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  iconSize: {},
  settingsmodalView: {
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: '47%',
    width: '88%',
    padding: '5%',
    borderRadius: 10,
    overflow: 'hidden',
  },

  innerTextView: fontSize => ({
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
  }),
  centeredView: {
    display: 'flex',
    height: '53%',
    width: '95%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  profileInfo: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontWeight: '500',
    color: '#585A5B',
  }),
  versionView: {
    alignItems: 'flex-end',
    marginTop: 5,
    marginRight: 20,
  },
  profileView: {},
});
