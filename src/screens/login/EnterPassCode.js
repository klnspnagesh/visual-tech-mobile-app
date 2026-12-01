import React, { useState, useEffect, useRef, useContext } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  BackHandler,
  StatusBar,
  ScrollView,
  Platform,
  Pressable,
} from 'react-native';
import { CodeField } from 'react-native-confirmation-code-field';
import LoginHeader from '../../components/organisms/LoginHeader';
import {
  removeUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import { useFontSize } from '../../components/FontSizeContext';
import {theme} from '../../theme';
import { BodyColorContext } from '../../theme/SurfaceTint';
import {
  getPersistentDeviceId,
  JustifyContentProps,
} from '../../utils/Values';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { PREFERENCES, Varaitions, WINDOWWIDTH } from '../../utils/constants';
import Strings from '../../utils/Strings';
import { fetchRolePermissionBundleAsync, getModifiedWoByDate, loginAsync } from '../../services/AuthService';
import { syncDataplateAliases } from '../../services/AIServices';
import { syncUserThemeColorsAsync } from '../../services/UserService';
import Colors from '../../utils/Colors';
import { HandleModeChange } from '../../utils/OrientationChange';
import DeviceInfo from 'react-native-device-info';
import { reusable_component_test_ids, passcode_test_ids } from '../../utils/AutomationTestId';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import {  getAuthToken, getFeatureFlags, getPassCodePin, removePassCodePin } from './pinStore';
import { getAllTagMaintanceData } from '../equipment/components/EquipDropDownAPI';
import { syncTaskDropdowns } from '../../services/TaskService';
import { setPrefrences, setToken, useGlobalSessionStore, useLoginDetailsStore, setRolePermissionBundle, useSubscribedPackagesStore } from '../../store/globalStore';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { safeParse } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { generateUuiduuidv4 } from '../../services/Uuid';
import { initComPDF, isComPDFInitialized } from '../../utils/ComPDFService';
import PasscodeKeypad from './PasscodeKeypad';
import { useTimesheetClockInStore } from '../../store/TimesheetClockInStore';
import VtLogo from '../../assets/Images/vtLogo.png';
import useIsConnected from '../../components/atoms/useIsConnected';
import { applyActivityLineSyncEvents, applyAttachmentSyncEvents, withoutDeletedWorkflowRows, withoutSocketRoutedTables } from '../../services/ModifiedWoSync';
import { SocketChangesFunction } from '../../components/SocketChanges';

const EnterPassCode = ({ navigation }) => {
  const {
    handleResetAppContext,
  } = UseAppContext();
  const setLoginDetails = useLoginDetailsStore(state => state.setLoginDetails);
  const logout = useGlobalSessionStore((state)=> state.logout)
  const verifyPasscode = useGlobalSessionStore((state )=> state.verifyPasscode)
  const isChangePasscode = useGlobalSessionStore((state )=> state.isChangePasscode)
  const setNewPasscode = useGlobalSessionStore((state )=> state.setNewPasscode)
  const orientation = HandleModeChange();
  const isConnected = useIsConnected()
  const { fontSize } = useFontSize();
  // The tenant body colour while it is not white, else null (default theme looks as before).
  const tenantBody = useContext(BodyColorContext);
  const resetAllWorkOrdersFromStore = useWorkOrderListStore((state) => state.resetAllWorkOrdersFromStore);

  const [value, setValue] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [verifyFailed, setVerifyFailed] = useState(false);
  const [errText, seterrTxt] = useState('Login Passcode required');
  const [suberrText, setSubterrTxt] = useState('');
  const [storedUser, setStoredUser] = useState('');

  const codeLength = 4;

  // ── Clock-out toast (shown here since Settings logout can navigate back to EnterPassCode) ──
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
    }, 10000);

    return () => clearTimeout(clockOutTimerRef.current);
  }, [pendingClockOut, setPendingClockOutFlag]);

  const closeClockOutToast = () => {
    clearTimeout(clockOutTimerRef.current);
    setShowClockOutToast(false);
    setPendingClockOutFlag(false);
  };

  useEffect(() => {

    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => true);
  const initialLoad = async () => {
      const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
      setStoredUser(user);
    }
    initialLoad();

    return () => {
      backHandler.remove();
    };
  }, []);

 

  const refreshTokenFunction = async () => {
    try {
      const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
      const pswd = useLoginDetailsStore.getState()?.[Strings.PSWD];
      const company_Id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
      const enableTrainingValue = useLoginDetailsStore.getState()?.enabled_training;
      const tempTraingCheck = enableTrainingValue ? 1 : 0;
      if (user && pswd && company_Id) {
        const deviceToken = Platform.OS === 'ios'
          ? await getPersistentDeviceId()
          : await DeviceInfo.getUniqueId();
        const deviceName = await DeviceInfo.getDeviceName();
        const inpObj = { name: deviceName, device_id: deviceToken, longitude: 0, latitude: 0 };
        const uuidNo = await generateUuiduuidv4();
        loginAsync(user, pswd, company_Id, uuidNo, inpObj, tempTraingCheck);
      }
    } catch {}
  };

  const handleLogout = async () => {
    logout('Logged out From Enter Passcode') 
    handleResetAppContext();
    setLoginDetails({enabled_training: false,});
  };

  const getbackgroundDBdata=async ()=>{
 const res = await getModifiedWoByDate(0);
            await insertOrReplaceBulkObjects(await withoutDeletedWorkflowRows(withoutSocketRoutedTables(res?.data)));
            await applyAttachmentSyncEvents(res, event => SocketChangesFunction(event, async () => {}))
              .catch(error => console.warn('[EnterPassCode] attachment sync failed', error?.message));
            await applyActivityLineSyncEvents(res)
              .catch(error => console.warn('[EnterPassCode] activity_line sync failed', error?.message));
            await getAllTagMaintanceData();
  }
  
  const setZustandPreferences = async () => {
    const preferenceTypes = {
      equipment: PREFERENCES.Equipment,
      work_order: PREFERENCES.WorkOrder,
      customer: PREFERENCES.Customer,
      contact: PREFERENCES.Contact,
    };
    try {
      const entries = Object.entries(preferenceTypes);
      const responses = await Promise.all(
        entries.map(([, type]) =>
          getDynamicPreferences(type)
        )
      );
      const preferences = entries.reduce((acc, [key], index) => {
        const raw =
          responses[index]?.[0]?.[`${key}_preferences`];

        acc[key] = safeParse(raw);
        return acc;
      }, {});
      setPrefrences(preferences);
    } catch (error) {
      console.error(error);
    }
  };

  const setZustandRolePermissions = async () => {
    try {
      const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID];
      const permissionBundle = await fetchRolePermissionBundleAsync(userId);
      setRolePermissionBundle(permissionBundle);
    } catch (error) {
      console.error(error);
      // Still record that the attempt finished - permission-gated navigators
      // show a loader until it is, and a null payload keeps whatever was
      // persisted from the previous session.
      setRolePermissionBundle(null);
    }
  };
  // ---- Event-driven submission when 4 digits entered ----
  const submitIfComplete = async (next) => {

      const storedPassCode = await getPassCodePin(); // Keychain
      const storedAuthToken = await getAuthToken();
      setToken(storedAuthToken)
      useSubscribedPackagesStore.getState().setSubscribedPackages(await getFeatureFlags())
      const correct = storedPassCode && next === storedPassCode;
      resetAllWorkOrdersFromStore();

      if (!isChangePasscode) {
        if (correct) {
            await saveUserInLocalStorageAsync(0, 'DownloadCount');
            refreshTokenFunction();
            await removeUserFromStorageAsync(Strings.FORMATTEDLOGINDATE);
            setZustandPreferences();
            setZustandRolePermissions();
            getbackgroundDBdata();
            if (isConnected) {
              syncDataplateAliases();
              // An unlock does not log in again, so colours the user changed
              // from web since then come from usersetting/fetch instead.
              syncUserThemeColorsAsync();
              // Create Task's schedule types and landmark addresses, for offline use.
              syncTaskDropdowns();
            }
            verifyPasscode()
            if (storedAuthToken && !isComPDFInitialized()) {
              initComPDF(); // fire-and-forget
            }
            setValue('');
            setAttempts(0);
            setSubterrTxt('');
        } else {
          if (attempts === 2) {
            if (storedPassCode) {
              removePassCodePin(); // remove from Keychain
              setSubterrTxt('Number of attempts exceeded. Account is locked.');
              setVerifyFailed(true);
            } else {
              logout()
            }
            setValue('');
          } else {
            setAttempts(n => n + 1);
            setSubterrTxt(`Invalid Pin, please try again. ${3 - (attempts + 1)} Remaining.`);
            setValue('');
          }
        }
      } else {
        // From Pin Manager: verify current pin to allow reset
        if (correct) {
            await removePassCodePin();
            refreshTokenFunction();
            setNewPasscode()
        } else {
          if (attempts === 2) {
            await removePassCodePin();
            setSubterrTxt('Number of attempts exceeded. Account is locked.');
            setVerifyFailed(true);
          } else {
            setAttempts(n => n + 1);
            setSubterrTxt(`Invalid Pin, please try again. ${3 - (attempts + 1)} Remaining.`);
            setValue('');
          }
        }
        if (attempts === 0) seterrTxt('Enter your current passcode');
      }
    
  };

  const onDigitPress = (num) => {
  let completedPin = '';

  setValue(prev => {
    if (prev.length >= codeLength) return prev;

    const newValue = prev + String(num);

    if (newValue.length === codeLength) {
      completedPin = newValue;
    }

    return newValue;
  });

  if (completedPin) {
    requestAnimationFrame(() => {
      submitIfComplete(completedPin);
    });
  }
};

  const handleDelete = () => {
    setValue(prev => (prev.length ? prev.slice(0, -1) : prev));
    setSubterrTxt('');
  };

  const loginViaPasscode = () => {
    setLoginDetails({enabled_training: false,});
    logout("login via Passcode")
  };

  return (
    <View edges={['bottom','left','right']} style={styles.content}>
      {/* Scrolls in portrait too: at a large device font size the keypad
          is taller than the screen. */}
      <ScrollView
        contentContainerStyle={styles.scrollViewContainer}
        bounces={false}
      >
        <StatusBar translucent backgroundColor={Colors.blue7} barStyle={Strings.DARKCONTENT} />
        <LoginHeader />

        {verifyFailed ? (
          <View style={styles.passcodeContainer}>
            <Text style={styles.PinCodeTextTitle(fontSize)}>{errText}</Text>
            <Text style={styles.PinCodeTextSubTitle(fontSize)}>{suberrText}</Text>
            <Pressable
              testID={passcode_test_ids.login_via_password_link}
              accessible={true}
              accessibilityLabel={passcode_test_ids.login_via_password_link}
              onPress={loginViaPasscode}>
              <Text style={styles.PinCodeTextLogoutTitle(fontSize)}>Login via password</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.container}>
            <View style={styles.content}>
              <Text style={styles.PinCodeTextTitle(fontSize)}>{errText}</Text>
              <Text style={styles.PinCodeTextSubTitle(fontSize)}>{suberrText}</Text>

              <CodeField
                value={value}
                onChangeText={setValue}
                cellCount={codeLength}
                rootStyle={styles.codeFieldRoot}
                editable={false}
                keyboardType="number-pad"
                renderCell={({ index, symbol }) => (
                  <Text
                    key={index}
                    // A progress dot drawn with a glyph, not text to read.
                    allowFontScaling={false}
                    // On a tenant body colour both inks are repainted to the same contrast
                    // colour, so an empty dot is dimmed to tell it from an entered one.
                    style={[
                      styles.renderCellComponent,
                      { color: symbol ? '#000' : 'gray' },
                      !symbol && tenantBody && styles.renderCellEmptyTinted,
                    ]}
                  >
                    {'●'}
                  </Text>
                )}
                returnKeyType="done"
              />

             <PasscodeKeypad
             onDigitPress={onDigitPress}
             getTestID={passcode_test_ids.keypad_digit}
             />
            </View>

            <View
              style={[
                styles.bottomActions,
                orientation === Varaitions.LANDSCAPE ? styles.bottomLandscape : styles.bottomPortrait,
              ]}
            >
              <View style={styles.actionStart}>
                {!isChangePasscode ? (
                  <Pressable
                    testID={reusable_component_test_ids.use_password_login_1}
                    accessible={true}
                    accessibilityLabel={reusable_component_test_ids.use_password_login_1}
                    onPress={handleLogout}
                    zIndex={1}
                    style={styles.actionTouch}>
                    <Text>Use Password Login</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    testID={passcode_test_ids.back_button}
                    accessible={true}
                    accessibilityLabel={passcode_test_ids.back_button}
                    onPress={verifyPasscode} zIndex={1}
                    style={styles.actionTouch}>
                    <Text>Back</Text>
                  </Pressable>
                )}
              </View>
              <View style={styles.actionEnd}>
                <Pressable
                  testID={passcode_test_ids.delete_button}
                  accessible={true}
                  accessibilityLabel={passcode_test_ids.delete_button}
                  onPress={handleDelete}
                  style={styles.actionTouch}>
                  <Text style={styles.actionEndText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {showClockOutToast && (
        <View style={styles.clockOutToast} pointerEvents="box-none">
          <Image source={VtLogo} style={styles.clockOutToastLogo} resizeMode="contain" />
          <Text style={styles.clockOutToastText}>Clock out time has been recorded.</Text>
          <Pressable
            testID={passcode_test_ids.clock_out_toast_close}
            accessible={true}
            accessibilityLabel={passcode_test_ids.clock_out_toast_close}
            onPress={closeClockOutToast}
            style={styles.clockOutToastClose}>
            <Text style={styles.clockOutToastCloseText}>✕</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

export default EnterPassCode;

 
const styles = StyleSheet.create({
   container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
   content: {
    flex: 1,
  },
  passcodeContainer:{
    flex: 1, 
    marginTop: 10 
  },
   codeFieldRoot: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
    bottomActions: {
    paddingHorizontal: 30,
    flexDirection: 'row',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: 'center',
    // Keeps the two actions apart: at a large text size "Use Password Login"
    // and "Delete" otherwise met in the middle and read as one phrase.
    columnGap: 24,
  },
  // The left action wraps onto a second line rather than run into "Delete".
  actionStart: {
    flexShrink: 1,
  },
  actionEnd: {
    flexShrink: 0,
  },
  actionEndText: {
    textAlign: 'right',
  },
  actionTouch: {
    paddingVertical: 8,
  },
    bottomLandscape: {
    marginBottom: '8%',
    width: '80%',
  },
  renderCellComponent:{
    fontSize: theme.fontSize.px35, textAlign: 'center',
    marginHorizontal: 10,
  },
  renderCellEmptyTinted: {
    opacity: 0.35,
  },
  bottomPortrait: {
    // Was '45%': a % margin is measured against the width, so it left ~185dp
    // of blank space under the actions and made the passcode screen scroll.
    // marginBottom: '45%',
    marginBottom: 16,
    width: WINDOWWIDTH,
  },

  PinCodeTextTitle: fontSize => ({
    textAlign: 'center',
    fontSize: theme.fontSize.px25,
    fontWeight: '500',
  }),
  PinCodeTextSubTitle: fontSize => ({
    textAlign: 'center',
    fontSize: theme.fontSize.lg,
    fontWeight: '300',
    marginTop: 5,
  }),
  PinCodeTextLogoutTitle: fontSize => ({
    textAlign: 'center',
    fontSize: theme.fontSize.lg,
    fontWeight: '500',
    marginTop: 5,
  }),
    scrollViewContainer: {
      flexGrow: 1,
      position: 'relative',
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
 