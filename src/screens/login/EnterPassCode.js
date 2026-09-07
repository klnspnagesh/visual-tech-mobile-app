import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  BackHandler,
  StatusBar,
  ScrollView,
  Platform,
  Dimensions,
  Pressable,
} from 'react-native';
import { CodeField } from 'react-native-confirmation-code-field';
import { LogoutNavigation, SubNavigation } from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {
  removeUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import { useFontSize } from '../../components/FontSizeContext';
import {
  FontsValues,
  getPersistentDeviceId,
  increaseFontSize,
  JustifyContentProps,
} from '../../utils/Values';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import {  PREFERENCES, Varaitions, WINDOWWIDTH } from '../../utils/constants';
import Strings from '../../utils/Strings';
import { fetchRolePermissionsAsync, getModifiedWoByDate, getSpecificUserDetails, loginAsync } from '../../services/AuthService';
import db from '../../sqlDatabase/SqliteMainDb';
import { dropqueries } from '../../sqlDatabase/Script.json';
import Colors from '../../utils/Colors';
import { HandleModeChange } from '../../utils/OrientationChange';
import DeviceInfo from 'react-native-device-info';
import RNFS from 'react-native-fs';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { clearAllTableData, clearAsyncStorageExceptMode } from '../../sqlDatabase/LocalDbComponents/ClearAllData';
import { reusable_component_test_ids } from '../../utils/AutomationTestId';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { clearLicenseCache, getAuthToken, getPassCodePin, removeAllLicenseKeys, removePassCodePin, useFeatureFlags } from './pinStore';
import { getAllTagMaintanceData } from '../equipment/components/EquipDropDownAPI';
import { setPrefrences, setRolePermissions, setToken, useLoginDetailsStore, useRolePermissionsStore } from '../../store/globalStore';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { safeParse } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { generateUuiduuidv4 } from '../../services/Uuid';
import { initComPDF, isComPDFInitialized } from '../../utils/ComPDFService';
import { useTimesheetClockInStore } from '../../store/TimesheetClockInStore';
import VtLogo from '../../assets/Images/vtLogo.png';
import useIsConnected from '../../components/atoms/useIsConnected';

const EnterPassCode = ({ navigation }) => {
  const {
    handleUsePasswordLoginHide,
    isFromPinManager,
    handleIsFromPinManager,
    setUserDetails,
    handleSubscribedPackages,
    handlePinVerification,
    handleResetAppContext,
  } = UseAppContext();
      const setLoginDetails = useLoginDetailsStore(
    state => state.setLoginDetails
  );
  const orientation = HandleModeChange();
  const isConnected = useIsConnected()
  const { fontSize } = useFontSize();
  const storedPackages = useFeatureFlags();
  const resetAllWorkOrdersFromStore = useWorkOrderListStore((state) => state.resetAllWorkOrdersFromStore);

  const [value, setValue] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [verifyFailed, setVerifyFailed] = useState(false);
  const [errText, seterrTxt] = useState('Login Passcode required');
  const [suberrText, setSubterrTxt] = useState('');
  const [storedUser, setStoredUser] = useState('');

  const codeLength = 4;
  const runningRef = useRef(false);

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
      const techId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
      const resp = await getSpecificUserDetails(techId);
      setUserDetails(resp);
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
    await clearAllTableData();
    await clearAsyncStorageExceptMode();
    handleResetAppContext();
    resetAllWorkOrdersFromStore();
    // handleUsePasswordLoginHide();
    await setLoginDetails({enabled_training: false,});
    LogoutNavigation({ to: Strings.AUTHPAGE, params: '', navigation });
    try { await ReactNativeBlobUtil.fs.unlink(RNFS.CachesDirectoryPath); } catch {}
    try {
      if (Platform.OS === 'ios') await ReactNativeBlobUtil.fs.unlink(RNFS.DocumentDirectoryPath + '/ninepack');
      else await ReactNativeBlobUtil.fs.unlink(RNFS.ExternalDirectoryPath + '/ninepack');
    } catch {}
    handleUsePasswordLoginHide();
     await removeAllLicenseKeys();   

    clearLicenseCache();
     handlePinVerification(false);
    await handleIsFromPinManager(false);
    resetAllWorkOrdersFromStore();
  };

  const getbackgroundDBdata=async ()=>{
 const res = await getModifiedWoByDate(0);
            await insertOrReplaceBulkObjects(res?.data);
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
      const rolePerms = await fetchRolePermissionsAsync(userId);
      console.log('[RolePermissions] fetch for user_id:', userId);
      console.log(
        '[RolePermissions] api payload:',
        JSON.stringify(rolePerms, null, 2)
      );
      setRolePermissions(rolePerms);
      const stored = useRolePermissionsStore.getState();
      console.log(
        '[RolePermissions] in store (loaded:',
        stored?.rolePermissionsLoaded,
        '):',
        JSON.stringify(stored?.rolePermissions, null, 2)
      );
    } catch (error) {
      console.log('[RolePermissions] fetch failed:', error?.message ?? error);
      console.error(error);
      // Still record that the attempt finished - permission-gated navigators
      // show a loader until it is, and a null payload keeps whatever was
      // persisted from the previous session.
      setRolePermissions(null);
    }
  };
  // ---- Event-driven submission when 4 digits entered ----
  const submitIfComplete = async (next) => {
    if (next.length !== codeLength || runningRef.current) return;
    runningRef.current = true;

    try {
      const storedPassCode = await getPassCodePin(); // Keychain
      const storedAuthToken = await getAuthToken();
      setToken(storedAuthToken)
      handleSubscribedPackages(storedPackages)
      const correct = storedPassCode && next === storedPassCode;
      resetAllWorkOrdersFromStore();

      if (!isFromPinManager) {
        if (correct) {
          try {
            await saveUserInLocalStorageAsync(0, 'DownloadCount');
            refreshTokenFunction();
            await removeUserFromStorageAsync(Strings.FORMATTEDLOGINDATE);
            setZustandPreferences();
            setZustandRolePermissions();
            getbackgroundDBdata();
            handlePinVerification(true);
            if (storedAuthToken && !isComPDFInitialized()) {
              initComPDF(); // fire-and-forget
            }
            handleIsFromPinManager(false);
            setValue('');
            setAttempts(0);
            setSubterrTxt('');
          } catch {}
        } else {
          if (attempts === 2) {
            if (storedPassCode) {
              await removePassCodePin(); // remove from Keychain
              setSubterrTxt('Number of attempts exceeded. Account is locked.');
              setVerifyFailed(true);
            } else {
              db.transaction(tx => {
                dropqueries.forEach(q => tx.executeSql(q, [], () => {}, () => {}));
              });
              LogoutNavigation({ to: Strings.AUTHPAGE, params: '', navigation });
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
          try {
            await removePassCodePin();
            refreshTokenFunction();
            SubNavigation({ to: 'PinLogin', params: storedUser, navigation });
          } catch {}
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
    } finally {
      runningRef.current = false;
    }
  };

  const onDigitPress = (num) => {
    setValue(prev => {
      if (prev.length >= 4) return prev;
      const next = prev + String(num);
      return next;
    });
  };

  useEffect(() => {
    if (value.length === codeLength) {
      submitIfComplete(value);
    }
  }, [value]);

  const handleDelete = () => {
    setValue(prev => (prev.length ? prev.slice(0, -1) : prev));
    setSubterrTxt('');
  };

  const handleCancelButton = async () => {
    handlePinVerification(true);
    handleIsFromPinManager(false);
  };

  const renderCustomNumberPad = () => {
    const rows = [[1,2,3],[4,5,6],[7,8,9],[0]];
    return (
      <View style={{ marginTop: 5 }}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={{ flexDirection: 'row', justifyContent: 'center' }}>
            {row.map(num => (
              <Pressable
                key={num}
                style={{
                  width: 60,
                  height: 60,
                  justifyContent: 'center',
                  alignItems: 'center',
                  margin: 10,
                  backgroundColor: 'transparent', // No background color
                  borderRadius: 30,
                  borderWidth: 2, // Add a border
                  borderColor: 'gray', // Set border color
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.2,
                  shadowRadius: 5,
                }}
                onPress={() => onDigitPress(num)}
              >
                <Text style={{ fontSize: 24, color: '#000', fontWeight: 'bold' }}>{num}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    );
  };

  const loginViaPasscode = () => {
    setLoginDetails({enabled_training: false,});
    LogoutNavigation({ to: Strings.AUTHPAGE, params: '', navigation });
  };

  return (
    <View edges={['bottom','left','right']} style={{flex:1}}>
      <ScrollView
        scrollEnabled={orientation === Varaitions.LANDSCAPE}
        contentContainerStyle={styles.scrollViewContainer}
        bounces={false}
      >
        <StatusBar translucent backgroundColor={Colors.blue7} barStyle={Strings.DARKCONTENT} />
        <LoginHeader />

        {verifyFailed ? (
          <View style={{ flex: 1, marginTop: 10 }}>
            <Text style={styles.PinCodeTextTitle(fontSize)}>{errText}</Text>
            <Text style={styles.PinCodeTextSubTitle(fontSize)}>{suberrText}</Text>
            <Pressable onPress={loginViaPasscode}>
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
                cellCount={4}
                rootStyle={styles.codeFieldRoot}
                editable={false}
                keyboardType="number-pad"
                renderCell={({ index, symbol }) => (
                  <Text
                    key={index}
                    style={{
                      fontSize: 35, textAlign: 'center',
                      color: symbol ? '#000' : 'gray',
                      marginHorizontal: 10,
                    }}
                  >
                    {'●'}
                  </Text>
                )}
                returnKeyType="done"
              />

              {renderCustomNumberPad()}
            </View>

            <View
              style={[
                styles.bottomActions,
                orientation === Varaitions.LANDSCAPE ? styles.bottomLandscape : styles.bottomPortrait,
              ]}
            >
              <View>
                {!isFromPinManager ? (
                  <Pressable
                    testID={reusable_component_test_ids.use_password_login_1}
                    accessible={true}
                    accessibilityLabel={reusable_component_test_ids.use_password_login_1}
                    onPress={handleLogout}
                    zIndex={1}>
                    <Text>Use Password Login</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={handleCancelButton} zIndex={1}>
                    <Text>Cancel</Text>
                  </Pressable>
                )}
              </View>
              <View>
                <Pressable onPress={handleDelete}>
                  <Text>Delete</Text>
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
          <Pressable onPress={closeClockOutToast} style={styles.clockOutToastClose}>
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
   codeFieldRoot: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
    bottomActions: {
    paddingHorizontal: 30,
    flexDirection: 'row',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
    bottomLandscape: {
    marginBottom: '8%',
    width: '80%',
  },

  bottomPortrait: {
    marginBottom: '45%',
    width: WINDOWWIDTH,
  },

  PinCodeTextTitle: fontSize => ({
    textAlign: 'center',
    fontSize: increaseFontSize(FontsValues.SIZE25, fontSize),
    fontWeight: '500',
  }),
  PinCodeTextSubTitle: fontSize => ({
    textAlign: 'center',
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: '300',
    marginTop: 5,
  }),
  PinCodeTextLogoutTitle: fontSize => ({
    textAlign: 'center',
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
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
 