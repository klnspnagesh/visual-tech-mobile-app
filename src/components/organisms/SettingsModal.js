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
  EMP_NAME,
  ENTERPIN,
  ENTERPASSCODE,
  FORGET_PASSWORD,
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
  IconNames,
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
// import {hasUserSetPinCode} from '@haskkor/react-native-pincode';
import Settingstyles from './Orientation';
import {useFontSize} from '../FontSizeContext';
import {uploadTransactions} from '../../services/TransactionUploader';
import {WorkOrderUseContext} from '../../screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {getTransactions} from '../../services/DbInteractor';
import db from '../../sqlDatabase/SqliteMainDb';
import EnterPassCode from '../../screens/login/EnterPassCode';
// import db from '../../utils/SqliteDb';

const SettingsModal = ({ModalVisible, handleModal, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [changePswdModalVisible, setchangePswdModalVisible] =
    React.useState(false);
  const [textManagerModal, setTextManagerModal] = React.useState(false);
  const [updateModalVisible, setupdateModalVisible] = React.useState(false);
  const [messageDialogVisible, setMessageDialogVisible] = React.useState(false);
  const [techname, settechName] = React.useState('');
  const [techid, settechid] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [transData, setTransData] = useState([]);
  const [techData, setTechData] = useState([]);
  const state = UseAppContext();
  const workOrderState = WorkOrderUseContext();
  const {handleSyncInProgress, handleSyncComplete} = workOrderState;
  const {logoutModalStatus, handleOpenLogoutModal, handleUsePasswordLogin} =
    state;

  let orientation = HandleModeChange();

  const getUserFromStorage = React.useCallback(async () => {
    const name = await getUserFromStorageAsync(EMP_NAME);
    settechName(name);
    const id = await getUserFromStorageAsync(Strings.TECH_ID);
    settechid(id);
    getSpecificUserDetails(id); // Pass `id` to the function
    const phonenbr = await getUserFromStorageAsync(Strings.PHONENBR);
    setPhone(phonenbr);
    const mail = await getUserFromStorageAsync(Strings.EMAILSTRING);
    setEmail(mail);
  }, []);

  const getSpecificUserDetails = React.useCallback(id => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM user where technician_code=?',
        [id],
        (_, results) => {
          if (results.rows.length > 0) {
            let techDetails = [];
            for (let i = 0; i < results.rows.length; i++) {
              techDetails.push(results.rows.item(i));
            }
            setTechData(techDetails[0]);
          } else {
          }
        },
        (_, error) => {},
      );
    });
  }, []);

  React.useEffect(() => {
    getUserFromStorage();
  }, [getUserFromStorage]);

  const handleLogoutModal = () => {
    handleOpenLogoutModal();
    handleUsePasswordLogin();
  };

  const transactionFun = () => {
    ModalVisible();
    navigation.navigate(Strings.DBTRANSACTION);
  };

  // const handleProfile = () => {
  //   setMessageDialogVisible(true);
  // };

  const handlePinManager = async () => {
    // const hasPinApp = await hasUserSetPinCode();
    // if (hasPinApp) {
    //   SubNavigation({
    //     to: ENTERPASSCODE,
    //     params: Strings.PINMANAGER,
    //     navigation: navigation,
    //   });
    // }

    const storedPassCode = await getUserFromStorageAsync(Strings.PASSCODE);

    if (storedPassCode?.length > 0) {
      ModalVisible();

      LogoutNavigation({
        to: Strings.AUTHPAGE,
        params: storedPassCode,
        navigation: navigation,
      });
    }
  };

  const handleSyncOfflineTransactionsButtonClick = () => {
    // Run uploadTransactions in the background
    setTimeout(async () => {
      await uploadTransactions(handleSyncComplete, handleSyncInProgress);
    }, 0);
  };

  const DeleteFromTransaction = () => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `DELETE FROM transactions`, // Fixed query
          [],
          (_tx, results) => {
            resolve(results);
          },
          (_tx, error) => {
            reject(error);
          },
        );
      });
    });
  };

  useEffect(() => {
    getTransData();
  }, [ModalVisible]);

  const getTransData = async () => {
    const data = await getTransactions();
    setTransData(data);
  };
  return (
    <ScrollView
      scrollEnabled={orientation === Varaitions.LANDSCAPE ? true : false}>
      <Modal
        animationType={Strings.FADE}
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
                    // text={settingsTechName(techname)}
                    text={settingsTechName(
                      `${techData?.first_name} ${techData?.last_name?.trim()}`,
                    )}
                  />
                  <View>
                    <TouchableOpacity
                      onPress={ModalVisible}
                      style={{marginTop: 2}}>
                      <Image
                        source={require('../../assets/Images/CloseOverlay.png')}
                        style={styles.closeModalImage(iconSize)}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* {techData &&
                Object.keys(techData).length > 0 &&
                techData.phone ? (
                  <View style={styles.profileView}>
                    <Text style={styles.profileInfo(fontSize)}>
                      Phone Number: {techData?.phone}
                    </Text>
                    <Text style={styles.profileInfo(fontSize)}>
                      Email: {techData?.email}
                    </Text>
                  </View>
                ) : null} */}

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
                    // onPress={() => setchangePswdModalVisible(true)}>
                    onPress={() => {
                      ModalVisible();
                      SubNavigation({
                        to: RESET_PASSWORD,
                        params: '',
                        navigation: navigation,
                      });
                    }}>
                    <View style={styles.firstView}>
                      <CustomText
                        txtStyle={styles.innerTextView(fontSize)}
                        text={Strings.CHANGEPSWD}
                      />
                      {/* <Icon
                        name={Strings.ICONAFO}
                        size={IconSizes.SMALL}
                        style={styles.iconSize}
                        color={Colors.shadow}
                      /> */}
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={transactionFun}>
                    <View style={styles.firstView}>
                      <CustomText
                        txtStyle={styles.innerTextView(fontSize)}
                        text={Strings.TRANSACTIONLOG}
                      />
                      {/* <Icon
                        name={IconNames.ARROWFORWARD}
                        size={IconSizes.SMALL}
                        style={styles.iconSize}
                        color={Colors.shadow}
                      /> */}
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setTextManagerModal(true)}>
                    <View style={styles.firstView}>
                      <CustomText
                        txtStyle={styles.innerTextView(fontSize)}
                        text={Strings.TEXT_ICON_SETTING}
                      />
                      {/* <Icon
                        name={Strings.ICONAFO}
                        size={IconSizes.SMALL}
                        style={styles.iconSize}
                        color={Colors.shadow}
                      /> */}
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
                      {/* <Icon
                        name={IconNames.ARROWFORWARD}
                        size={IconSizes.SMALL}
                        style={styles.iconSize}
                        color={Colors.shadow}
                      /> */}
                    </View>
                  </TouchableOpacity>

                  {workOrderState.transactionProcess === false ? (
                    <TouchableOpacity
                      onPress={async () => {
                        handleSyncOfflineTransactionsButtonClick();
                        handleSyncInProgress();
                        // DeleteFromTransaction();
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
                      {/* <Icon
                        name={IconNames.ARROWFORWARD}
                        size={IconSizes.SMALL}
                        style={styles.iconSize}
                        color={Colors.shadow}
                      /> */}
                    </View>
                  </TouchableOpacity>
                </ScrollView>

                <View style={styles.versionView}>
                  <Text style={styles.profileInfo(fontSize)}>
                    App Version : Live-10-03-2025-New Version1
                  </Text>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>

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

      {logoutModalStatus && (
        <LogoutModal
          navigation={navigation}
          handlePswdModal={() => setchangePswdModalVisible(false)}
        />
      )}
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
    height: '105%',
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
    // paddingHorizontal: 10,
  }),
  firstView: {
    marginTop: 5,
    alignItems: alignProps.ITEMSCENTER,
    // alignSelf: alignProps.ITEMSCENTER,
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
    // padding: 5,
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
    // marginTop: 10,
    // marginLeft: 5,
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
