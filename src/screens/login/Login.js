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
} from 'react-native';
import { VERSION } from '@env';
import { ActivityIndicator } from 'react-native-paper';
import LoginStyles from '../login/LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {SubNavigation} from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import { setPendingClockIn, useTimesheetClockInStore } from '../../store/TimesheetClockInStore';
import CustomText from '../../components/atoms/CustomText';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {
  FORGET_PASSWORD,
  inputErrors,
} from '../../utils/constants';
import {applyFreshSchema} from '../../sqlDatabase/LocalDbComponents/DbSchema';
import {HandleModeChange} from '../../utils/OrientationChange';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import { LoginValidation } from './ValidateLogin';
import { useFontSize } from '../../components/FontSizeContext';
import { applyLoginResponse, downloadInitialData } from '../../services/PostLoginSync';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {theme} from '../../theme';
import { alignProps, SearchDimensions } from '../../utils/Values';
import EnvSwitchModal from '../../config/EnvSwitchModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateUuiduuidv4 } from '../../services/Uuid';
import CustomCheckbox from '../../utils/CustomCheckbox';
import { login_test_ids } from '../../utils/AutomationTestId';
import { removePassCodePin } from './pinStore';
import { useGlobalSessionStore, useLoginDetailsStore, clearRolePermissions, useSubscribedPackagesStore } from '../../store/globalStore';
import UserIcon from '../../assets/Images/user.svg';
import PasswordIcon from '../../assets/Images/Password.svg'; 
import NinePackLogo from '../../components/atoms/NinePackLogo';
import VtLogo from '../../assets/Images/vtLogo.png';
import useIsConnected from '../../components/atoms/useIsConnected';
import DataLoadingScreen from '../../components/organisms/DataLoadingScreen';
import { getLoggedInStatusForClockIn, isCurrentTimeWithinSchedule } from '../../services/StatusChangeService';
import { useApiLogStore } from '../../store/ApiLogStore';
import { showGlobalToast } from '../../utils/GlobalToast';

const API_LOGS_ENABLED_KEY = 'API_LOGS_ENABLED';
const API_LOGS_TAP_TARGET = 5;
const API_LOGS_TAP_WINDOW_MS = 2000;

let signInInFlight = false;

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
  const {handleSetInitialLogin } = UseAppContext();
  const triggerStoreLogin = useGlobalSessionStore((state) => state.login);
  const logout = useGlobalSessionStore((state) => state.logout);
  
  const orientation = HandleModeChange();
  const isConnected   = useIsConnected()
  const clearLoginDetails = useLoginDetailsStore(state => state.clearLoginDetails);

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
  useEffect(() => {
    if (!signInInFlight) {
      logout("Login UseEffect")
    }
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


  // -----------------------------
  // 3️⃣ createTable
  // -----------------------------
  const createTable = useCallback(async (userId, sponsorId) => {
    try {
      await applyFreshSchema();
    } catch (schemaError) {
      seterrTxt(inputErrors.dbSetupError);
      setisvalid(true);
      throw schemaError;
    }

    return downloadInitialData(userId, sponsorId);
  }, []);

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
  // 🔹 update context
  handleSetInitialLogin(true);
    await applyLoginResponse(responseData, password);
    setisvalid(false);

        // Run DB and inserts safely — only clock in when work orders exist
    let hasWorkOrders;
    try {
      hasWorkOrders = await createTable(userId, sponsorId);
    } catch (error) {
      // createTable failed after rolePermissions/loginDetails/isInitialLogin were
      // already committed above — undo them so a failed attempt doesn't leave
      // the app looking partially logged in.
      clearRolePermissions();
      useSubscribedPackagesStore.getState().clearSubscribedPackages();
      clearLoginDetails();
      handleSetInitialLogin(false);
      throw error;
    }
    const loginStatus = await getLoggedInStatusForClockIn(responseData?.techid);
    const isLoggedIn = loginStatus?.data?.is_logged_in
    const schedule = responseData?.user_setting?.setting_data?.schedule;
    if (isLoggedIn === false && isCurrentTimeWithinSchedule(schedule)){
            setPendingClockIn(true);
    }
    triggerStoreLogin()
    


    clearTextInputs();
  }, [handleSetInitialLogin, password, clearLoginDetails, createTable, username, navigation, clearTextInputs]);

  // -----------------------------
  // 5️⃣ handleButton
  // -----------------------------
  const handleButton = useCallback(async () => {
    if (signInInFlight) return;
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
      signInInFlight = true;
      removePassCodePin()
      setSignInLoad(true);
      const uuidNo = await generateUuiduuidv4();
      const res = await LoginValidation(
        username, password,
        0,
        uuidNo,
        traningCheck
      );
      useSubscribedPackagesStore.getState().setSubscribedPackages(res?.data?.packageAccess)
      setIsLoading(true);
      if (apiLogsEnabled) {
        useApiLogStore.getState().startCapture();
      }
      await onlineLoginHandler(res);
    } catch (error) {
    } finally {
      signInInFlight = false;
      if (apiLogsEnabled) {
        useApiLogStore.getState().stopCapture();
      }
      setIsLoading(false);
      setSignInLoad(false);
    }
  }, [username, password, isConnected, traningCheck, onlineLoginHandler, apiLogsEnabled]);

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
  const { bottom: bottomInset } = useSafeAreaInsets();
  const s = useMemo(() => ({
    contentContainer: styles.contentContainer(orientation, bottomInset),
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
  }), [fontSize, orientation, bottomInset]);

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
        bounces={false}
        showsVerticalScrollIndicator={false}
          style={styles.scroll}
          contentContainerStyle={s.contentContainer}
          keyboardShouldPersistTaps={'handled'}
          enableOnAndroid
          enableResetScrollToCoords={false}
          extraScrollHeight={orientation === 'LANDSCAPE' ? 80 : 20}
          extraHeight={orientation === 'LANDSCAPE' ? 80 : 20}>
          <LoginHeader />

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
                editable={!isLoading && !signInLoad}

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
                editable={!isLoading && !signInLoad}
              />
            </View>
          </View>

          <View style={s.pinforgot}>
            <Pressable style={styles.rowCenter}
            testID={login_test_ids.training_row}
            accessible={true}
            accessibilityLabel={login_test_ids.training_row}
            disabled={signInLoad}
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
                disabled={signInLoad}
                onValueChange={value => setTraningCheck(value ? 1 : 0)}
              />
            </Pressable>
             <Pressable
            testID={login_test_ids.forgot_password_link}
            accessible={true}
            accessibilityLabel={login_test_ids.forgot_password_link}
            disabled={isLoading || signInLoad}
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

        <View style={[LoginStyles.poweredByStyles, styles.poweredByFill]}>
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
   
            <NinePackLogo
              width={theme.iconSize.px45}
              height={theme.iconSize.giant}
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
          <Text style={styles.copyright} onPress={handleCopyrightTap} suppressHighlighting={true}>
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
        <Pressable
          testID={login_test_ids.clock_out_toast_close}
          accessible={true}
          accessibilityLabel={login_test_ids.clock_out_toast_close}
          onPress={closeClockOutToast}
          style={styles.clockOutToastClose}>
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
  // Clears the home indicator, so the version and copyright footer is fully
  // visible at the bottom of the scroll - it sat underneath it on iPhone, and
  // ran to the very edge once the text size was large.
  contentContainer: (orientation, bottomInset = 0) => ({
    flexGrow: 1,
    paddingBottom: (orientation === 'LANDSCAPE' ? 40 : 16) + bottomInset,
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
  poweredByFill: {
    minHeight: 0,
    flexGrow: 1,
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

