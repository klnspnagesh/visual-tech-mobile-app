import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Pressable,
  Text,
  Image,
  Linking,
  StyleSheet,
  Keyboard,
} from 'react-native';
import { VERSION } from '@env';
import { ActivityIndicator } from 'react-native-paper';
import LoginStyles from '../login/LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {SubNavigation} from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {loginUserDataAsync, workorderListAsync, fetchRolePermissionsAsync} from '../../services/AuthService';
import { syncAllAttachmentsAfterLogin } from '../../services/AttachmentServices';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { setPendingClockIn, useTimesheetClockInStore } from '../../store/TimesheetClockInStore';
import {
  removeUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import CustomText from '../../components/atoms/CustomText';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {
  ENTERPASSCODE,
  equipmentAssignArr,
  FALLBACK_TYPE_OPTIONS,
  FORGET_PASSWORD,
  inputErrors,
  loadingMessages,
  manufactureAssignArr,
} from '../../utils/constants';
import db from '../../sqlDatabase/SqliteMainDb';
import NetInfo from '@react-native-community/netinfo';
import {
  transactionqueries,
  maintenancequeries,
} from '../../sqlDatabase/Script.json';
import {insertWorkFlowlistFn} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import {localdbStepSummary} from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import localdbStepChoice from '../../sqlDatabase/LocalDbComponents/DbWorkFlowStepChoice';
import {HandleModeChange} from '../../utils/OrientationChange';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import insertUser from '../../sqlDatabase/LocalDbComponents/DbLoginUser';
import { LoginValidation } from './ValidateLogin';
import { localdbAllTechnicians } from '../../sqlDatabase/LocalDbComponents/DbAllTechnicians';
import { localdbSponsor } from '../../sqlDatabase/LocalDbComponents/DbSponsor';
import { getAllTagMaintanceData, getEquipmentTypesAndPreferences, getMaintenanceData, localEquipAndManufactureTypes } from '../equipment/components/EquipDropDownAPI';
import { useFontSize } from '../../components/FontSizeContext';

import {localdbMultiplePdfs} from '../../sqlDatabase/LocalDbComponents/DbMultiplePdfs';
import {
  downloadMasterFields,
  downloadPreferences,
  initialBrowseData,
} from '../../services/WorkOrderService';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { alignProps, FontsFamily, SearchDimensions } from '../../utils/Values';
import DeviceInfo from 'react-native-device-info';
import insertOrReplaceBulkObjects, { WritePriority } from '../../sqlDatabase/DownloadWoData';
import { InteractionManager } from 'react-native';
import EnvSwitchModal from '../../config/EnvSwitchModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateUuiduuidv4 } from '../../services/Uuid';
import CustomCheckbox from '../../utils/CustomCheckbox';
import { login_test_ids } from '../../utils/AutomationTestId';
import {localdbAllCities, localdbAllCountries, localdbAllStates } from '../../sqlDatabase/LocalDbComponents/DbAllCountriesStatesCities';
import { storeLocalDeviceAttachments } from '../../services/LocalDeviceStorage';
import { removePassCodePin } from './pinStore';
import { useLoginDetailsStore, useNoteTypeList, setRolePermissions } from '../../store/globalStore';
import UserIcon from '../../assets/Images/user.svg';
import PasswordIcon from '../../assets/Images/Password.svg'; 
import { initComPDF } from '../../utils/ComPDFService';
import { insertWorkFlowFolders } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowFolders';
import { getNotesTypes } from '../../services/NotesService';
import VtLogo from '../../assets/Images/vtLogo.png';
import { getLoggedInStatusForClockIn, isCurrentTimeWithinSchedule } from '../../services/StatusChangeService';

const Login = ({ navigation }) => {

  const { fontSize } = useFontSize();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [storedUser, setStoredUser] =useState('');
  const [storedPswd, setStoredPswd] =useState('');
    const [traningCheck, setTraningCheck] = useState(0);
  const [pwdEye, setPwdEye] =useState(true);
  const [isvalid, setisvalid] =useState(false);
  const [errTxt, seterrTxt] =useState('');
  const [isLoading, setIsLoading] =useState(false);
  const [signInLoad, setSignInLoad] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [currentMode, setCurrentMode] = useState('');
  const {
  setNoteTypeList,
} = useNoteTypeList();
  const { hasPin, usePasswordLogin, handleClearPassword,handleSetInitialLogin,
    setUserDetails, handleSubscribedPackages } =
    UseAppContext();
    const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const orientation = HandleModeChange();
  const setLoginDetails = useLoginDetailsStore(state => state.setLoginDetails);

  // ── Clock-out toast (shown here since logout navigates back to Login) ──
  const pendingClockOut = useTimesheetClockInStore(state => state.pendingClockOut);
  const setPendingClockOutFlag = useTimesheetClockInStore(state => state.setPendingClockOut);
  const [showClockOutToast, setShowClockOutToast] = useState(false);
  const clockOutTimerRef = useRef(null);

  useEffect(() => {
    if (!pendingClockOut) return;
    setShowClockOutToast(true);
    clockOutTimerRef.current = setTimeout(() => {
      setShowClockOutToast(false);
      setPendingClockOutFlag(false);
    }, 30000);

    return () => clearTimeout(clockOutTimerRef.current);
  }, [pendingClockOut, setPendingClockOutFlag]);

  const closeClockOutToast = () => {
    clearTimeout(clockOutTimerRef.current);
    setShowClockOutToast(false);
    setPendingClockOutFlag(false);
  };

  useEffect(() => {
    getUserId();
    createQueryTables();
    AsyncStorage.getItem('APP_MODE').then(mode => {
      setCurrentMode(mode || 'production');
    });
    
    
  }, []);

  useEffect(() => {
    if (!isLoading) return; // exit early if not loading
  
    const interval = setInterval(() => {
      setLoadingTextIndex(prev => (prev + 1) % loadingMessages.length);
    }, 3000); // change text every 3 seconds
  
    return () => clearInterval(interval); // clean up on unmount or when isLoading changes
  }, [isLoading]);

  const handleSelectMode = async (mode) => {
    setCurrentMode(mode);
  };


  const createQueryTables = () => {
    new Promise((resolve, reject) => {
      db.transaction(tx => {
        const executeQuery = query =>
          new Promise((resolveQuery, rejectQuery) => {
            tx.executeSql(
              query,
              [],
              (_, resultSet) => resolveQuery(resultSet),
              (_, error) => rejectQuery(error),
            );
          });

        const queryPromises = [
          ...maintenancequeries.map(executeQuery),
          ...transactionqueries.map(executeQuery),
        ];
        Promise.all(queryPromises).then(resolve).catch(reject);
      });
    });
  };


  const UserData = async (userId, sponsorId) => {
    try {
      const response = await loginUserDataAsync(userId, sponsorId);
      setUserDetails(response.data);
      insertUser(response.data);
    } catch (error) {}
  };

  const getNoteTypeListHandler = async () => {
    const allNotesTypes = await getNotesTypes();
    if(allNotesTypes?.data?.length > 0){
      setNoteTypeList(allNotesTypes?.data)
    } else {
      setNoteTypeList(FALLBACK_TYPE_OPTIONS || [])
    }
    
  }

  const getUserId = async () => {
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
    const pswd = useLoginDetailsStore.getState()?.[Strings.PSWD];
    const appVersion = DeviceInfo.getVersion();
    setStoredUser(user);
    setStoredPswd(pswd);
    await saveUserInLocalStorageAsync(appVersion, 'APP_VERSION');
  };

  // -----------------------------
  // 1️⃣ onLoginSuccessApiHandlers
  // -----------------------------
  const onLoginSuccessApiHandlers = async (userId, sponsorId) => {

    try {
       await UserData(userId, sponsorId);
       insertWorkFlowFolders();
       insertWorkFlowlistFn();
       localdbStepSummary();
       getNoteTypeListHandler()

      // const equipAndManufacture = await localEquipAndManufactureTypes(undefined);
      const equipAndManufacture = await getMaintenanceData();
      const equipTypes = await getEquipmentTypesAndPreferences();
      equipmentAssignArr(equipTypes?.objects);
      manufactureAssignArr(equipAndManufacture?.data[0]?.objects);
      InteractionManager.runAfterInteractions(()=>{
        // localdbMultiplePdfs(1);
        localdbMultiplePdfs(2);
      })
      await Promise.all([
        localdbMultiplePdfs(1),
        localdbAllTechnicians(),
        localdbStepChoice(undefined),
        downloadPreferences(),
        downloadMasterFields(),
        localdbSponsor(),
        initialBrowseData(),
        localdbAllCountries(),
        getAllTagMaintanceData(),
        // initializeLicenses(),
        // initComPDF(),
      ]);

      // Fetch and sync all attachments for sponsor (background task)
      InteractionManager.runAfterInteractions(async () => {
        if (sponsorId) {
          const result = await syncAllAttachmentsAfterLogin(sponsorId).catch(() => ({ success: false, attachments: [] }));
          // Store API attachments in Zustand for instant display (with online URLs)
          if (result?.success && Array.isArray(result.attachments)) {
            useWorkOrderListStore.getState().setAttachmentsFromApi(result.attachments);
            console.log('[LOGIN] Stored', result.attachments.length, 'attachments in store for instant display');
          }
        }
      });

      initComPDF(); // background — no await needed
    } catch (err) {
      throw err;
    }
  };

  // -----------------------------
  // 2️⃣ Run login tasks directly (no background fetch)
  // -----------------------------

  // -----------------------------
  // 3️⃣ createTable
  // -----------------------------
  const createTable = async (userId, sponsorId) => {
    try {
      await onLoginSuccessApiHandlers(userId, sponsorId);

      const res = await workorderListAsync();
      if (!res?.data) throw new Error('workorderListAsync returned no data');

      // Navigation is held on this write, so it goes in ahead of the background
      // sync (workflows, PDFs, note types) that login kicked off without
      // awaiting. The work order screen hydrates its store straight from these
      // tables, so an early navigation shows an empty list.
      await insertOrReplaceBulkObjects(res.data, {
        priority: WritePriority.HIGH,
      });

      const woTable = Array.isArray(res.data)
        ? res.data.find(t => t.tableName === 'work_order')
        : null;
      return Array.isArray(woTable?.objects) && woTable.objects.length > 0;
    } catch (error) {
      throw error;
    }
  };

  // -----------------------------
  // 4️⃣ onlineLoginHandler
  // -----------------------------
  const onlineLoginHandler = async (res) => {
    if (!res.success) {
      setisvalid(true);
      // seterrTxt(res.reason);
      seterrTxt(inputErrors.loginError);
      return;
    }

    const responseData = res?.data;
    const userId = responseData?.user_id;
    const sponsorId = responseData?.sponsor;
    const rolePerms = await fetchRolePermissionsAsync(userId);
    setRolePermissions(rolePerms);
  // 🔹 update context
  handleSetInitialLogin(true);
    const storageData = {
      create_work_order: responseData?.create_work_order === '1',
      create_equipment: responseData?.create_equipment === '1',
      create_contact: responseData?.create_contact === '1',
      enabled_training:  responseData?.enabled_training === '1',
      [Strings.TECHEMAIL]: responseData?.email,
      [Strings.VIEWLIMIT]: responseData?.viewLimit,
      [Strings.SPONSOR]: responseData?.sponsor,
      [Strings.TECH_ID]: responseData?.techid,
      [Strings.PSWD]: password,
      [Strings.COMPANYID]: responseData?.company_id,
      [Strings.EMPID]: responseData?.techcode,
      [Strings.DIVISION_ID]: responseData?.company_id,
      [Strings.TECH_AVATAR]: responseData?.technician_avatar,
      [Strings.TECH_NAME]: responseData?.technician_name,
      [Strings.USER_ID]: responseData?.user_id,
      [Strings.WAREHOUSECODE]: responseData?.warehouse_code,
      [Strings.USERINTERFACENUMBER]: responseData?.user_interface_number,
      [Strings.DIVISION_COUNTRY]: responseData?.division_country,
      [Strings.SPONSOR_COUNTRY]: responseData?.country,
      [Strings.DEVICE_ID]: responseData?.transLog?.device_id,
      [Strings.PHONENBR]: responseData?.contact_number
    };
   setLoginDetails(storageData);

    const ClogoBase64 = responseData?.logo?.length > 0 ? responseData?.logo?.split(',')[1] : null;
    if(ClogoBase64){
      const verdorImage = await storeLocalDeviceAttachments('CompanyLogo.jpg', ClogoBase64);
      await saveUserInLocalStorageAsync(verdorImage, 'companyLogo');
    }
    setisvalid(false);

    // Run DB and inserts safely — only clock in when work orders exist
    const hasWorkOrders = await createTable(userId, sponsorId);
    const loginStatus = await getLoggedInStatusForClockIn(responseData?.techid);
    const isLoggedIn = loginStatus?.data?.is_logged_in
    const schedule = responseData?.user_setting?.setting_data?.schedule;
    if (hasWorkOrders && isLoggedIn === false && isCurrentTimeWithinSchedule(schedule)) {
      setPendingClockIn(true);
    }

    // Navigation
    if (!hasPin) {
      SubNavigation({ to: 'PinLogin', params: username, navigation });
    } else if (usePasswordLogin && hasPin) {
      handleClearPassword();
      SubNavigation({ to: 'PinLogin', params: username, navigation });
    } else {
      SubNavigation({ to: Strings.HOMEPAGE, params: username, navigation });
    }

    clearTextInputs();
  };

  // -----------------------------
  // 5️⃣ handleButton
  // -----------------------------
  const handleButton = async () => {
    Keyboard.dismiss();
    if (!username || !password) {
      setisvalid(true);
      return;
    }

    try {
      removePassCodePin()
      setSignInLoad(true);
      const uuidNo = await generateUuiduuidv4();
      const { isConnected }  = await NetInfo.fetch();
      const res = await LoginValidation(
        isConnected ? username : storedUser,
        isConnected ? password : storedPswd,
        0,
        uuidNo,
        traningCheck
      );
      handleSubscribedPackages(res?.data?.packageAccess)
      setIsLoading(true);
      if (isConnected) {
        await onlineLoginHandler(res);
      } else {
        offlinePinLoginHandler(res);
      }
    } catch (error) {
    } finally {
      setIsLoading(false);
      setSignInLoad(false);
    }
  };

  const offlinePinLoginHandler = res => {
    if (res.user_name === storedUser && password === storedPswd) {
      SubNavigation({
        to: 'PinLogin',
        params: username,
        navigation: navigation,
      });
    } else {
      setisvalid(true);
      seterrTxt(inputErrors.loginError);
    }
  };

  const handlePwdEyeIcon = () => {
    setPwdEye(!pwdEye);
  };

  const clearTextInputs = () => {
    setUsername('');
    setPassword('');
    setisvalid(false);
    seterrTxt('');
  };

  const clearPin = async () => {
    handleClearPassword();
  };

  const onChangeUserName = (text) => {
    setUsername(text.replace(/\s/g, ''));
    handleemptyErrors();
  };

  const onChangePassword = (text) => {
    setPassword(text.replace(/\s/g, ''));
    handleemptyErrors();
  };

  const handleemptyErrors = () =>{
    setisvalid(false);
    seterrTxt('');
  };
 const handleForgotPassword = () => {
  SubNavigation({
                to: FORGET_PASSWORD,
                params: '',
                navigation: navigation,
              });
 }
  return (
    <View style={styles.container} edges={['left', 'right',]}>
      {!isLoading ? (
        <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
          style={{flex: 1}}
          contentContainerStyle={styles.contentContainer(orientation)}
          keyboardShouldPersistTaps={'handled'}
          enableOnAndroid
          enableResetScrollToCoords={false}
          extraScrollHeight={orientation === 'LANDSCAPE' ? 80 : 20}
          extraHeight={orientation === 'LANDSCAPE' ? 80 : 20}>
          <LoginHeader />

        <View style={LoginStyles.welcomeStyles}>
          <CustomText
            
            txtStyle={LoginStyles.welcomeText(fontSize)}
            text={Strings.WELCOME}
          />
          <CustomText
            txtStyle={LoginStyles.signintocontinue(fontSize)}
            text={Strings.SIGININTOCONTINUE}
          />
        </View>
        {isvalid === true &&
        (username.length === 0 || password.length === 0) ? (
          <View style={LoginStyles.errorTextView}>
            <CustomText
              txtStyle={LoginStyles.errorText(fontSize)}
              text={Strings.PLEASEENTERVALIDCREDENTIALS}
            />
          </View>
        ) : (
          <View style={LoginStyles.errorTextView}>
            <CustomText
              txtStyle={LoginStyles.errorText(fontSize)}
              text={errTxt}
            />
          </View>
        )}
        <View style={styles.formWrapper}>
          <View style={LoginStyles.inputContainer}>
            <View style={LoginStyles.inputContainerShadow}>
              <CustomTextInput
              testID={login_test_ids.user_name_input}
                accessibilityLabel={login_test_ids.user_name_input}
                accessible={true}
                style={LoginStyles.customTIstyle(fontSize)}
                placeholder={Strings.USERNAMEEMAIL}
                value={username}
                isUserIcon={true}
                inputStyle={LoginStyles.inputStyle(fontSize)}
                onChangeText={onChangeUserName}
                imageurl={<UserIcon width={24} height={24} color={Colors.gray3} />}
                editable={!isLoading}

              />

              <CustomTextInput
              testID={login_test_ids.password_input}
               accessibilityLabel={login_test_ids.password_input}
                accessible={true}
                style={LoginStyles.customTIPswdstyle(orientation, fontSize)}
                placeholder={Strings.PASSWORD}
                value={password}
                inputStyle={LoginStyles.inputStyle(fontSize)}
                onChangeText={onChangePassword}
                imageurl={<PasswordIcon width={24} height={24} color={Colors.gray3} />}
                secureText={pwdEye}
                pwdIcon={pwdEye === false ? Strings.EYE : Strings.EYE_OFF}
                pwdSize={24}
                pwdIconColor={Colors.gray3}
                handlePwdSecure={handlePwdEyeIcon}
                editable={!isLoading}
              />
            </View>
          </View>

          <View style={LoginStyles.pinforgot(orientation, true)}>
            <Pressable style={styles.rowCenter} 
            onPress={() => setTraningCheck(traningCheck === 1 ? 0 : 1)}>
              <CustomText
                txtStyle={LoginStyles.pin(fontSize)}
                text={Strings.TRAINING}
              />
              <CustomCheckbox
                value={traningCheck === 1}
                onValueChange={value => setTraningCheck(value ? 1 : 0)}
              />
            </Pressable>
            {/* {true && (
              <View>
                <Pressable
                  disabled={isLoading}
                  onPress={() => {
                    handleHideResetPin();
                    SubNavigation({
                      to: ENTERPASSCODE,
                      params: '',
                      navigation: navigation,
                    });
                  }}>
                  <CustomText
                    txtStyle={LoginStyles.pin(fontSize)}
                    text={Strings.PINLOGIN}
                  />
                </Pressable>
              </View>
            )} */}
             <Pressable
            disabled={isLoading}
            onPress={handleForgotPassword}>
            <Text style={LoginStyles.fogotpasTxt(fontSize)}>
              {Strings.FORGOTPASSWORD}
            </Text>
          </Pressable>
          </View>
            <View style={LoginStyles.signinbutton}>
              {!signInLoad ? (
                <CustomButton
                  btnStyle={LoginStyles.customButton}
                  text={Strings.SIGNIN}
                  textStyle={LoginStyles.buttonText(fontSize)}
                  onClick={handleButton}
                />
              ) : (
                <ActivityIndicator
                  size={Strings.SMALL}
                  color={Colors.white}
                  backgroundColor={Colors.blue7}
                  width={SearchDimensions.WIDTH100}
                  height={40}
                  borderRadius={8}
                />
              )}
            </View>

         
        </View>

        <View style={LoginStyles.poweredByStyles}>
          <Text style={{textAlign: 'center'}}>Powered By</Text>
          <View style={LoginStyles.imageStyles}>
          <Pressable
            testID={login_test_ids.nine_pack_logo}
            accessible={true}
            accessibilityLabel={login_test_ids.nine_pack_logo}
            onPress={() => Linking.openURL('https://www.9packsoftware.com')}
            onLongPress={() => setShowModal(true)}
            delayLongPress={2000} // 10 seconds
          >
            <Image
              source={require('../../assets/Images/nlogo.png')}
              size={10}
              style={{height: 80, width: 100}}
              resizeMode="contain"
            />
            </Pressable>
          </View>
        </View>
          <View style={styles.versionContainer}>
          <Text
            style={styles.versionText}>
               V{VERSION}{currentMode !== 'production' && ` - ${currentMode}`}
          </Text>
        </View>
        <View>
          <Text
            style={{
              textAlign: alignProps.ITEMSCENTER,
              alignItems: alignProps.ITEMSCENTER,
              fontFamily: FontsFamily.SOFIAPROREGULAR,
              color: Colors.grey12,
            }}>
            {Strings.COPYRIGHT}
          </Text>
        </View>
      </KeyboardAwareScrollView>
    ) : (
      <View style={LoginStyles.overlay} pointerEvents="auto">
        <ActivityIndicator animating={true} size={48} color={Colors.blue7} />

        <Text style={LoginStyles.loadingTextt}>
          {loadingMessages[loadingTextIndex]}
        </Text>

            <View style={styles.overlayFooter}>
              <Text style={styles.overlayFooterText}>
                {Strings.COPYRIGHT}
              </Text>
            </View>
          </View>
    )}
    {showModal && (
      <EnvSwitchModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSelectMode={handleSelectMode}
      />
    )}
    {showClockOutToast && (
      <View style={styles.clockOutToast} pointerEvents="box-none">
        <Image source={VtLogo} style={styles.clockOutToastLogo} resizeMode="contain" />
        <Text style={styles.clockOutToastText}>Clock out time has been recorded.</Text>
        <Pressable onPress={closeClockOutToast} style={styles.clockOutToastClose}>
          <Text style={styles.clockOutToastCloseText}>✕</Text>
        </Pressable>
      </View>
    )}
    </View>
  );
};

export default Login;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  
  contentContainer: (orientation) => ({
    flexGrow: 1,
    paddingBottom: orientation === 'LANDSCAPE' ? 40 : 0,
  }),

  formWrapper: {
    alignSelf: 'center',
    width: '95%',
  },

  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  poweredByContainer: {
    alignItems: 'center',
    marginTop: 20,
  },

  poweredByText: {
    textAlign: 'center',
  },

  versionContainer: {
    padding: 10,
    alignItems: alignProps.ITEMSCENTER,
  },

  versionText: {
    textAlign: 'center',
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.grey12,
  },

  copyrightText: {
    textAlign: 'center',
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.grey12,
  },

  overlayFooter: {
    position: 'absolute',
    bottom: '8%',
    width: '100%',
    alignItems: 'center',
  },

  overlayFooterText: {
    textAlign: 'center',
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.grey12,
    fontSize: 11,
  },

  clockOutToast: {
    position: 'absolute',
    bottom: 32,
    left: 12,
    right: 12,
    backgroundColor: '#333',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowOffset: {width: 0, height: 2},
    shadowRadius: 4,
  },
  clockOutToastLogo: {
    width: 22,
    height: 22,
    marginRight: 8,
  },
  clockOutToastText: {
    flex: 1,
    color: Colors.white,
    fontSize: 13,
    fontWeight: '500',
  },
  clockOutToastClose: {
    paddingLeft: 6,
  },
  clockOutToastCloseText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
});

