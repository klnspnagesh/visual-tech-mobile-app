import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  BackHandler,
  StatusBar,
  ScrollView,
  Platform,
  Pressable,
  Alert
} from 'react-native';
import { CodeField } from 'react-native-confirmation-code-field';
import {  SubNavigation } from '../../navigation/SubNavigation';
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
import {  passcodeKeyPad, PREFERENCES, Varaitions, WINDOWWIDTH } from '../../utils/constants';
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
import { setPrefrences, setToken, useGlobalSessionStore, useLoginDetailsStore, setRolePermissions } from '../../store/globalStore';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { safeParse } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { generateUuiduuidv4 } from '../../services/Uuid';
import { initComPDF, isComPDFInitialized } from '../../utils/ComPDFService';
import PasscodeKeypad from './PasscodeKeypad';

const EnterPassCode = ({ navigation }) => {
  const {
    handleSubscribedPackages,
    handleResetAppContext,
  } = UseAppContext();
  const setLoginDetails = useLoginDetailsStore(state => state.setLoginDetails);
  const logout = useGlobalSessionStore((state)=> state.logout)
  const verifyPasscode = useGlobalSessionStore((state )=> state.verifyPasscode)
  const isChangePasscode = useGlobalSessionStore((state )=> state.isChangePasscode)
  const setNewPasscode = useGlobalSessionStore((state )=> state.setNewPasscode)
  const orientation = HandleModeChange();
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
            await insertOrReplaceBulkObjects(res);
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
      setRolePermissions(rolePerms);
    } catch (error) {
      console.error(error);
    }
  };
  // ---- Event-driven submission when 4 digits entered ----
  const submitIfComplete = async (next) => {

      const storedPassCode = await getPassCodePin(); // Keychain
      const storedAuthToken = await getAuthToken();
      setToken(storedAuthToken)
      handleSubscribedPackages(storedPackages)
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
      <ScrollView
        scrollEnabled={orientation === Varaitions.LANDSCAPE}
        contentContainerStyle={styles.scrollViewContainer}
        bounces={false}
      >
        <StatusBar translucent backgroundColor={Colors.blue7} barStyle={Strings.DARKCONTENT} />
        <LoginHeader />

        {verifyFailed ? (
          <View style={styles.passcodeContainer}>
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
                cellCount={codeLength}
                rootStyle={styles.codeFieldRoot}
                editable={false}
                keyboardType="number-pad"
                renderCell={({ index, symbol }) => (
                  <Text
                    key={index}
                    style={[styles.renderCellComponent,{ color: symbol ? '#000' : 'gray', }]}
                  >
                    {'●'}
                  </Text>
                )}
                returnKeyType="done"
              />

             <PasscodeKeypad
             onDigitPress={onDigitPress}
             />
            </View>

            <View
              style={[
                styles.bottomActions,
                orientation === Varaitions.LANDSCAPE ? styles.bottomLandscape : styles.bottomPortrait,
              ]}
            >
              <View>
                {!isChangePasscode ? (
                  <Pressable
                    testID={reusable_component_test_ids.use_password_login_1}
                    accessible={true}
                    accessibilityLabel={reusable_component_test_ids.use_password_login_1}
                    onPress={handleLogout}
                    zIndex={1}>
                    <Text>Use Password Login</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={verifyPasscode} zIndex={1}>
                    <Text>Back</Text>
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
  },
    bottomLandscape: {
    marginBottom: '8%',
    width: '80%',
  },
  renderCellComponent:{
    fontSize: 35, textAlign: 'center',
    marginHorizontal: 10,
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
});
 