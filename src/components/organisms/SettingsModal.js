import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { VERSION } from '@env';
import {
  ENTERPASSCODE,
  RESET_PASSWORD,
  settingsTechName,
  Varaitions,
} from '../../utils/constants';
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
import { ReusalbeComponentTestIds } from '../../utils/AutomationTestId';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
  const [currentMode, setCurrentMode] = useState('production');
  const state = UseAppContext();
  const workOrderState = WorkOrderUseContext();
  const {handleSyncInProgress, handleSyncComplete} = workOrderState;
  const {logoutModalStatus, handleOpenLogoutModal, handleUsePasswordLogin, handlePinVerification,handleIsFromPinManager} =
    state;

  const orientation = HandleModeChange();

  const getUserFromStorage = async () => {
   const appMode = await AsyncStorage.getItem(Strings.APPMODE) ?? "production";
    const techId = await getUserFromStorageAsync(Strings.TECH_ID);
    const resp = await getSpecificUserDetails(techId);
    setTechData(resp);
    setCurrentMode(appMode);
  };

  React.useEffect(() => {
    getUserFromStorage();
  }, []);

  const handleLogoutModal = () => {
    setLogoutModal(true);
    // handleOpenLogoutModal();
    // handleUsePasswordLogin();
  };

  const transactionFun = () => {
    handleModal();
    navigation.navigate(Strings.DBTRANSACTION);
  };

    const reportBugFun = () => {
     handleModal();
    navigation.navigate(Strings.REPORTABUG);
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
      handleModal();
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
    <>
<Modal
  animationType={Strings.FADE}
  supportedOrientations={['portrait', 'landscape']}
  transparent={true}
  visible={ModalVisible}
  onRequestClose={handleModal}
  onDismiss={handleModal}
>
  <TouchableWithoutFeedback>
    <View style={styles.modalOverlay}>
      <View
        style={[
          styles.modalContainer,
          orientation === Varaitions.LANDSCAPE
            ? styles.modalContainerLandscape
            : styles.modalContainerPortrait,
        ]}
      >

          {/* HEADER */}
          <View style={styles.settingstxtView}>
            <CustomText
              txtStyle={styles.headertext(fontSize)}
              text={settingsTechName(
                `${techData?.first_name} ${techData?.last_name?.trim()}`,
              )}
            />
            <TouchableOpacity
              onPress={handleModal}
              style={{marginTop: 2}}
            >
              <CloseIcon width={iconSizeValue} height={iconSizeValue} />
            </TouchableOpacity>
          </View>

          {/* PROFILE INFO */}
          {techData && Object.keys(techData).length > 0 && (
            <View style={styles.profileView}>
              <Text style={styles.profileInfo(fontSize)}>
                Phone Number: {techData?.telephone}
              </Text>
              <Text style={styles.profileInfo(fontSize)}>
                Email: {techData?.email}
              </Text>
            </View>
          )}
       <ScrollView
  contentContainerStyle={styles.scrollContent}
  showsVerticalScrollIndicator={false}
  bounces={false}                    // 🔥 stops overscroll bounce in iOS
  alwaysBounceVertical={false}      // 🔥 prevents bounce even when content is smaller
>
          {/* OPTIONS */}
          <TouchableOpacity
            onPress={() => {
              handleModal();
              SubNavigation({
                to: RESET_PASSWORD,
                params: '',
                navigation: navigation,
              });
            }}
          >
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

          <TouchableOpacity onPress={reportBugFun}>
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.REPORTABUG}
              />
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setTextManagerModal(true)}>
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.TEXT_ICON_SETTING}
              />
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={handlePinManager}>
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.PIN_MANAGER_MODAL}
              />
            </View>
          </TouchableOpacity>

          {/* Sync Offline */}
          {workOrderState.transactionProcess === false ? (
            <TouchableOpacity
              onPress={() => {
                handleSyncOfflineTransactionsButtonClick();
                handleSyncInProgress();
              }}
            >
              <View
                style={[
                  styles.firstView,
                  transData.length > 0
                    ? {backgroundColor: '#ffcccb'}
                    : {backgroundColor: '#ffffff'},
                ]}
              >
                <CustomText
                  txtStyle={styles.innerTextView(fontSize)}
                  text="Sync Offline Transactions"
                />
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity disabled>
              <View style={styles.firstView}>
                <CustomText
                  txtStyle={styles.innerTextView(fontSize)}
                  text="Sync Offline in Progression"
                />
                <ActivityIndicator size="small" style={{marginLeft: 10}} />
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity testID={ReusalbeComponentTestIds.logoutButton} onPress={handleLogoutModal}>
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.LOGOUT}
              />
            </View>
          </TouchableOpacity>

          {/* VERSION */}
                <View style={styles.versionView}>
                  <Text style={styles.profileInfo(fontSize)}>
                    V{VERSION}{currentMode !== 'production' && ` - ${currentMode}`}
                  </Text>
                </View>
        </ScrollView>
      </View>
    </View>
  </TouchableWithoutFeedback>

  {/* MODALS */}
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
  {logoutModal && (
    <LogoutModal
      navigation={navigation}
      handlePswdModal={() => setLogoutModal(false)}
      handleSettingsModal={handleModal}
      visible={logoutModal}
    />
  )}
</Modal>
    </>
  );
};

export default SettingsModal;
const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: Colors.white,
    borderRadius: 10,
    padding: '3%',
    width: '88%',
    maxHeight: '85%',
  },
  modalContainerPortrait: {},
  modalContainerLandscape: {
    width: '70%',
  },
  scrollContent: {
    flexGrow: 1,
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  settingstxtView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  firstView: {
    marginTop: 5,
    alignItems: alignProps.ITEMSCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 10,
    height: 39,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#CCCCCC',
  },
  innerTextView: fontSize => ({
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
  }),
  profileInfo: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontWeight: '500',
    color: '#585A5B',
  }),
  versionView: {
    alignItems: 'flex-end',
    marginTop: 10,
    marginRight: 10,
  },
});
