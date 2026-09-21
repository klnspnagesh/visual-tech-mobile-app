import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  View,
  Pressable,
  Text,
  Image,
  Linking,
  StyleSheet,
  Keyboard,
  Alert,
  Animated,
  Easing,
  Platform,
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
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import CustomText from '../../components/atoms/CustomText';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {
  equipmentAssignArr,
  FALLBACK_TYPE_OPTIONS,
  FORGET_PASSWORD,
  inputErrors,
  manufactureAssignArr,
} from '../../utils/constants';
import db from '../../sqlDatabase/SqliteMainDb';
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
import { getAllTagMaintanceData, getEquipmentTypesAndPreferences, getMaintenanceData } from '../equipment/components/EquipDropDownAPI';
import { useFontSize } from '../../components/FontSizeContext';

import {localdbMultiplePdfs} from '../../sqlDatabase/LocalDbComponents/DbMultiplePdfs';
import {
  downloadMasterFields,
  downloadPreferences,
  initialBrowseData,
} from '../../services/WorkOrderService';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import {theme} from '../../theme';
import { alignProps, SearchDimensions } from '../../utils/Values';
import DeviceInfo from 'react-native-device-info';
import insertOrReplaceBulkObjects, { WritePriority } from '../../sqlDatabase/DownloadWoData';
import { InteractionManager } from 'react-native';
import EnvSwitchModal from '../../config/EnvSwitchModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateUuiduuidv4 } from '../../services/Uuid';
import CustomCheckbox from '../../utils/CustomCheckbox';
import { login_test_ids } from '../../utils/AutomationTestId';
import { localdbAllCountries } from '../../sqlDatabase/LocalDbComponents/DbAllCountriesStatesCities';
import { storeLocalDeviceAttachments } from '../../services/LocalDeviceStorage';
import { removePassCodePin } from './pinStore';
import { useGlobalSessionStore, useLoginDetailsStore, useNoteTypeList, setRolePermissions } from '../../store/globalStore';
import UserIcon from '../../assets/Images/user.svg';
import PasswordIcon from '../../assets/Images/Password.svg'; 
import { initComPDF } from '../../utils/ComPDFService';
import { insertWorkFlowFolders } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowFolders';
import { getNotesTypes } from '../../services/NotesService';
import VtLogo from '../../assets/Images/vtLogo.png';
import useIsConnected from '../../components/atoms/useIsConnected';
import DataLoadingScreen from '../../components/organisms/DataLoadingScreen';
import { getLoggedInStatusForClockIn, isCurrentTimeWithinSchedule } from '../../services/StatusChangeService';
import { useApiLogStore, withStep } from '../../store/ApiLogStore';
import { downloadFormAttributeByWorkOrder } from '../../services/WorkFlowService';
import { showGlobalToast } from '../../utils/GlobalToast';

const API_LOGS_ENABLED_KEY = 'API_LOGS_ENABLED';
const API_LOGS_TAP_TARGET = 5;
const API_LOGS_TAP_WINDOW_MS = 2000;

const Login = ({ navigation }) => {

  const { fontSize } = useFontSize();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [traningCheck, setTraningCheck] = useState(0);
  const [pwdEye, setPwdEye] =useState(true);
  const [isvalid, setisvalid] =useState(false);
  const [errTxt, seterrTxt] =useState('');
  const [isLoading, setIsLoading] =useState(false);
  const [signInLoad, setSignInLoad] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [currentMode, setCurrentMode] = useState('');
  const { setNoteTypeList, } = useNoteTypeList();
  const {handleSetInitialLogin, handleSubscribedPackages } = UseAppContext();
  const triggerStoreLogin = useGlobalSessionStore((state) => state.login);
  const logout = useGlobalSessionStore((state) => state.logout);
  
  const orientation = HandleModeChange();
  const isConnected   = useIsConnected()
  const setLoginDetails = useLoginDetailsStore(state => state.setLoginDetails);

  // ── Clock-out toast (shown here since logout navigates back to Login) ──
  const pendingClockOut = useTimesheetClockInStore(state => state.pendingClockOut);
  const setPendingClockOutFlag = useTimesheetClockInStore(state => state.setPendingClockOut);
  const [showClockOutToast, setShowClockOutToast] = useState(false);
  const clockOutTimerRef = useRef(null);

  const [apiLogsEnabled, setApiLogsEnabled] = useState(false);
  const copyrightTapCountRef = useRef(0);
  const copyrightTapTimerRef = useRef(null);

  useEffect(() => {
    if (!pendingClockOut) return;
    setShowClockOutToast(true);
    clockOutTimerRef.current = setTimeout(() => {
      setShowClockOutToast(false);
      setPendingClockOutFlag(false);
    }, 10000);

    return () => clearTimeout(clockOutTimerRef.current);
  }, [pendingClockOut, setPendingClockOutFlag]);

  const closeClockOutToast = () => {
    clearTimeout(clockOutTimerRef.current);
    setShowClockOutToast(false);
    setPendingClockOutFlag(false);
  };
  // 1 = header fully expanded, 0 = collapsed (keyboard open)
  const headerProgress = useRef(new Animated.Value(1)).current;


  useEffect(() => {
    getUserId();
    createQueryTables();
    logout("Login UseEffect")
    AsyncStorage.getItem('APP_MODE').then(mode => {
      setCurrentMode(mode || 'production');
    });
    AsyncStorage.getItem(API_LOGS_ENABLED_KEY).then(value => {
      setApiLogsEnabled(value === 'true');
    });
  }, []);

  const handleCopyrightTap = useCallback(() => {
    copyrightTapCountRef.current += 1;
    clearTimeout(copyrightTapTimerRef.current);

    if (copyrightTapCountRef.current >= API_LOGS_TAP_TARGET) {
      copyrightTapCountRef.current = 0;
      setApiLogsEnabled(prev => {
        const next = !prev;
        AsyncStorage.setItem(API_LOGS_ENABLED_KEY, String(next));
        showGlobalToast(next ? 'API logs enabled' : 'API logs disabled');
        return next;
      });
      return;
    }

    copyrightTapTimerRef.current = setTimeout(() => {
      copyrightTapCountRef.current = 0;
    }, API_LOGS_TAP_WINDOW_MS);
  }, []);

  useEffect(() => {
    const animateHeader = (toValue, duration) => {
      Animated.timing(headerProgress, {
        toValue,
        // Match the keyboard's own animation so the shrink/grow stays in sync.
        duration: duration || 250,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false, // animating layout height/size
      }).start();
    };

    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvt, e =>
      animateHeader(0, e?.duration),
    );
    const hideSub = Keyboard.addListener(hideEvt, e =>
      animateHeader(1, e?.duration),
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [headerProgress]);

  const handleSelectMode = useCallback((mode) => {
    logout('ENV Select')
    setCurrentMode(mode);
  }, []);

  const handleemptyErrors = useCallback(() => {
    setisvalid(false);
    seterrTxt('');
  }, []);

  const clearTextInputs = useCallback(() => {
    setUsername('');
    setPassword('');
    setisvalid(false);
    seterrTxt('');
  }, []);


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


  const UserData = useCallback(async (userId, sponsorId) => {
    try {
      const response = await loginUserDataAsync(userId, sponsorId);
      // Exclude the (large) user_image before persisting into the login store.
      const { user_image, user_signature, ...userDetails } = response.data ?? {};
      setLoginDetails({ userDetails });
      insertUser(response.data);
    } catch (error) {}
  }, [setLoginDetails]);

  const getNoteTypeListHandler = useCallback(async () => {
    const allNotesTypes = await getNotesTypes();
    if(allNotesTypes?.data?.length > 0){
      setNoteTypeList(allNotesTypes?.data)
    } else {
      setNoteTypeList(FALLBACK_TYPE_OPTIONS || [])
    }

  }, [setNoteTypeList])

  const getUserId = async () => {
    const appVersion = DeviceInfo.getVersion();
    await saveUserInLocalStorageAsync(appVersion, 'APP_VERSION');
  };

  const storeLogo = async (logo) => {
        const ClogoBase64 = logo?.length > 0 ? logo?.split(',')[1] : null;
    if(ClogoBase64){
      const verdorImage = await storeLocalDeviceAttachments('CompanyLogo.jpg', ClogoBase64);
      await saveUserInLocalStorageAsync(verdorImage, 'companyLogo');
    }
  }

  // -----------------------------
  // 1️⃣ onLoginSuccessApiHandlers
  // -----------------------------
  const onLoginSuccessApiHandlers = useCallback(async (userId, sponsorId) => {

    try {
       await withStep('Fetch & store user data', () => UserData(userId, sponsorId));
       withStep('Insert workflow folders', () => insertWorkFlowFolders());
       withStep('Insert workflow list', () => insertWorkFlowlistFn());
       withStep('Insert step summary', () => localdbStepSummary());
       withStep('Fetch note types', () => getNoteTypeListHandler());

      // const equipAndManufacture = await localEquipAndManufactureTypes(undefined);
      const equipAndManufacture = await withStep('Fetch maintenance data', () => getMaintenanceData());
      const equipTypes = await withStep('Fetch equipment types & preferences', () => getEquipmentTypesAndPreferences());
      equipmentAssignArr(equipTypes?.objects);
      manufactureAssignArr(equipAndManufacture?.data[0]?.objects);
      InteractionManager.runAfterInteractions(()=>{
        // localdbMultiplePdfs(1);
        withStep('Sync PDFs (batch 2)', () => localdbMultiplePdfs(2));
      })
      await Promise.all([
        withStep('Sync PDFs (batch 1)', () => localdbMultiplePdfs(1)),
        withStep('Sync technicians', () => localdbAllTechnicians()),
        withStep('Sync step choices', () => localdbStepChoice(undefined)),
        withStep('Download preferences', () => downloadPreferences()),
        withStep('Download master fields', () => downloadMasterFields()),
        withStep('Sync sponsor data', () => localdbSponsor()),
        withStep('Fetch initial browse data', () => initialBrowseData()),
        withStep('Sync countries/states/cities', () => localdbAllCountries()),
        withStep('Fetch tag maintenance data', () => getAllTagMaintanceData()),
        // initializeLicenses(),
        // initComPDF(),
      ]);

      // Fetch and sync all attachments for sponsor (background task)
      InteractionManager.runAfterInteractions(async () => {
        if (sponsorId) {
          let result;
          try {
            result = await withStep('Sync attachments', () => syncAllAttachmentsAfterLogin(sponsorId));
          } catch (err) {
            result = { success: false, attachments: [] };
          }
          // Store API attachments in Zustand for instant display (with online URLs)
          if (result?.success && Array.isArray(result.attachments)) {
            useWorkOrderListStore.getState().setAttachmentsFromApi(result.attachments);
          }
        }
      });

      withStep('Initialize ComPDF', () => initComPDF()); // background — no await needed
    } catch (err) {
      throw err;
    }
  }, [UserData, getNoteTypeListHandler]);

  // -----------------------------
  // 2️⃣ Run login tasks directly (no background fetch)
  // -----------------------------

  // -----------------------------
  // 3️⃣ createTable
  // -----------------------------
  const createTable = useCallback(async (userId, sponsorId) => {
    try {
      await onLoginSuccessApiHandlers(userId, sponsorId);

      const res = await workorderListAsync();
      if (!res?.data) throw new Error('workorderListAsync returned no data');

      // Navigation is held on this write, so it goes in ahead of the background
      // sync (workflows, PDFs, note types) that login kicked off without
      // awaiting. The work order screen hydrates its store straight from these
      // tables, so an early navigation shows an empty list.
      await withStep('Save work orders to local DB', () => insertOrReplaceBulkObjects(res.data, {
        priority: WritePriority.HIGH,
      }));

      const woTable = Array.isArray(res.data)
        ? res.data.find(t => t.tableName === 'work_order')
        : null;
      const woIds = woTable?.objects?.map(wo => wo?.work_order_id) ?? [];

      // background — no await needed
      woIds.forEach(woId => {
        downloadFormAttributeByWorkOrder(woId).catch(() => {});
      });

      return Array.isArray(woTable?.objects) && woTable.objects.length > 0;
    } catch (error) {
      throw error;
    }
  }, [onLoginSuccessApiHandlers]);

  // -----------------------------
  // 4️⃣ onlineLoginHandler
  // -----------------------------
  const onlineLoginHandler = useCallback(async (res) => {
    if (!res.success) {
      setisvalid(true);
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

    withStep('Store company logo', () => storeLogo(responseData?.logo));
    setisvalid(false);

        // Run DB and inserts safely — only clock in when work orders exist
    const hasWorkOrders = await createTable(userId, sponsorId);
    const loginStatus = await getLoggedInStatusForClockIn(responseData?.techid);
    const isLoggedIn = loginStatus?.data?.is_logged_in
    const schedule = responseData?.user_setting?.setting_data?.schedule;
    if (isLoggedIn === false && isCurrentTimeWithinSchedule(schedule)){
            setPendingClockIn(true);
    }
    triggerStoreLogin()
    


    clearTextInputs();
  }, [handleSetInitialLogin, password, setLoginDetails, createTable, username, navigation, clearTextInputs]);

  // -----------------------------
  // 5️⃣ handleButton
  // -----------------------------
  const handleButton = useCallback(async () => {
    Keyboard.dismiss();
    if (!username || !password) {
      setisvalid(true);
      return;
    }
    if(!isConnected) {
      seterrTxt('Please check your internet connection');
      return;
    }

    try {
      removePassCodePin()
      setSignInLoad(true);
      const uuidNo = await generateUuiduuidv4();
      const res = await LoginValidation(
        username, password,
        0,
        uuidNo,
        traningCheck
      );
      handleSubscribedPackages(res?.data?.packageAccess)
      setIsLoading(true);
      if (apiLogsEnabled) {
        useApiLogStore.getState().startCapture();
      }
      await onlineLoginHandler(res);
    } catch (error) {
    } finally {
      if (apiLogsEnabled) {
        useApiLogStore.getState().stopCapture();
      }
      setIsLoading(false);
      setSignInLoad(false);
    }
  }, [username, password, isConnected, traningCheck, handleSubscribedPackages, onlineLoginHandler, apiLogsEnabled]);

  const handlePwdEyeIcon = useCallback(() => {
    setPwdEye(prev => !prev);
  }, []);

  const onChangeUserName = useCallback((text) => {
    setUsername(text.replace(/\s/g, ''));
    handleemptyErrors();
  }, [handleemptyErrors]);

  const onChangePassword = useCallback((text) => {
    setPassword(text.replace(/\s/g, ''));
    handleemptyErrors();
  }, [handleemptyErrors]);

  const handleForgotPassword = useCallback(() => {
    navigation.navigate(FORGET_PASSWORD)
  }, [navigation]);

  // Memoized styles — recomputed only when fontSize / orientation change,
  // so typing in the inputs doesn't allocate new style objects each keystroke.
  const s = useMemo(() => ({
    contentContainer: styles.contentContainer(orientation),
    welcomeText: LoginStyles.welcomeText(fontSize),
    signintocontinue: LoginStyles.signintocontinue(fontSize),
    errorText: LoginStyles.errorText(fontSize),
    customTIstyle: LoginStyles.customTIstyle(fontSize),
    customTIPswdstyle: LoginStyles.customTIPswdstyle(orientation, fontSize),
    inputStyle: LoginStyles.inputStyle(fontSize),
    pinforgot: LoginStyles.pinforgot(orientation),
    pin: LoginStyles.pin(fontSize),
    fogotpasTxt: LoginStyles.fogotpasTxt(fontSize),
    buttonText: LoginStyles.buttonText(fontSize),
  }), [fontSize, orientation]);

  // Stable icon elements so the memoized CustomTextInput isn't invalidated each render.
  const userIconEl = useMemo(
    () => <UserIcon width={theme.iconSize.base} height={theme.iconSize.base} color={Colors.gray3} />,
    [],
  );
  const passwordIconEl = useMemo(
    () => <PasswordIcon width={theme.iconSize.base} height={theme.iconSize.base} color={Colors.gray3} />,
    [],
  );

  return (
    <View style={styles.container} edges={['left', 'right',]}>
      {!isLoading ? (
        <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
          style={styles.scroll}
          contentContainerStyle={s.contentContainer}
          keyboardShouldPersistTaps={'handled'}
          enableOnAndroid
          enableResetScrollToCoords={false}
          extraScrollHeight={orientation === 'LANDSCAPE' ? 80 : 20}
          extraHeight={orientation === 'LANDSCAPE' ? 80 : 20}>
          <LoginHeader progress={headerProgress} />

        <View style={LoginStyles.welcomeStyles}>
          <CustomText

            txtStyle={s.welcomeText}
            text={Strings.WELCOME}
          />
          <CustomText
            txtStyle={s.signintocontinue}
            text={Strings.SIGININTOCONTINUE}
          />
        </View>
        {isvalid &&
        (username.length === 0 || password.length === 0) ? (
          <View style={LoginStyles.errorTextView}>
            <CustomText
              txtStyle={s.errorText}
              text={Strings.PLEASEENTERVALIDCREDENTIALS}
            />
          </View>
        ) : (
          <View style={LoginStyles.errorTextView}>
            <CustomText
              txtStyle={s.errorText}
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
                style={s.customTIstyle}
                placeholder={Strings.USERNAMEEMAIL}
                value={username}
                isUserIcon={true}
                inputStyle={s.inputStyle}
                onChangeText={onChangeUserName}
                imageurl={userIconEl}
                editable={!isLoading}

              />

              <CustomTextInput
              testID={login_test_ids.password_input}
               accessibilityLabel={login_test_ids.password_input}
                accessible={true}
                style={s.customTIPswdstyle}
                placeholder={Strings.PASSWORD}
                value={password}
                inputStyle={s.inputStyle}
                onChangeText={onChangePassword}
                imageurl={passwordIconEl}
                secureText={pwdEye}
                pwdIcon={pwdEye === false ? Strings.EYE : Strings.EYE_OFF}
                pwdSize={24}
                pwdIconColor={Colors.gray3}
                handlePwdSecure={handlePwdEyeIcon}
                editable={!isLoading}
              />
            </View>
          </View>

          <View style={s.pinforgot}>
            <Pressable style={styles.rowCenter}
            onPress={() => setTraningCheck(traningCheck === 1 ? 0 : 1)}>
              <CustomText
                txtStyle={s.pin}
                text={Strings.TRAINING}
              />
              <CustomCheckbox
                testID={login_test_ids.training_checkbox}
                 accessible={true}
                 accessibilityLabel={login_test_ids.training_checkbox}
                value={traningCheck === 1}
                onValueChange={value => setTraningCheck(value ? 1 : 0)}
              />
            </Pressable>
             <Pressable
            testID={login_test_ids.forgot_password_link}
            accessible={true}
            accessibilityLabel={login_test_ids.forgot_password_link}
            disabled={isLoading}
            onPress={handleForgotPassword}>
            <Text style={s.fogotpasTxt}>
              {Strings.FORGOTPASSWORD}
            </Text>
          </Pressable>
          </View>
            <View style={LoginStyles.signinbutton}>
              {!signInLoad ? (
                <CustomButton
                  testID={login_test_ids.sign_in_button}
                  accessible={true}
                  accessibilityLabel={login_test_ids.sign_in_button}
                  btnStyle={LoginStyles.customButton}
                  text={Strings.SIGNIN}
                  textStyle={s.buttonText}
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
          <Text style={styles.poweredByText}>Powered By</Text>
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
              style={styles.nlogo}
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
          <Text style={styles.copyright} onPress={handleCopyrightTap}>
            {Strings.COPYRIGHT}
          </Text>
        </View>
      </KeyboardAwareScrollView>
    ) : (
      <DataLoadingScreen isLoading={isLoading}/>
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
  scroll: {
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
  poweredByText: {
    textAlign: 'center',
  },
  nlogo: {
    height: 80,
    width: 100,
  },
  versionContainer: {
    padding: 10,
    alignItems: alignProps.ITEMSCENTER,
  },
  versionText: {
    textAlign: 'center',
    fontFamily: theme.fontFamily.regular,
    color: Colors.grey12,
  },
  copyright: {
    textAlign: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    fontFamily: theme.fontFamily.regular,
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
    fontFamily: theme.fontFamily.regular,
    color: Colors.grey12,
    fontSize: theme.fontSize.px11,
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
    fontSize: theme.fontSize.px13,
    fontWeight: '500',
  },
  clockOutToastClose: {
    paddingLeft: 6,
  },
  clockOutToastCloseText: {
    color: Colors.white,
    fontSize: theme.fontSize.base,
    fontWeight: '600',
  },
});

