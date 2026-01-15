import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  BackHandler,
  StatusBar,
  ScrollView,
  Platform,
  Dimensions,
  Pressable
} from 'react-native';
import { CodeField } from 'react-native-confirmation-code-field';
import { LogoutNavigation, SubNavigation } from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {
  getUserFromStorageAsync,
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
import { TOKEN, Varaitions, WINDOWWIDTH } from '../../utils/constants';
import Strings from '../../utils/Strings';
import { getModifiedWoByDate, getSpecificUserDetails, loginAsync } from '../../services/AuthService';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import db from '../../sqlDatabase/SqliteMainDb';
import { dropqueries } from '../../sqlDatabase/Script.json';
import Colors from '../../utils/Colors';
import { HandleModeChange } from '../../utils/OrientationChange';
import DeviceInfo from 'react-native-device-info';
import RNFS from 'react-native-fs';
import RNFetchBlob from 'rn-fetch-blob';
import { clearAllTableData, clearAsyncStorageExceptMode } from '../../sqlDatabase/LocalDbComponents/ClearAllData';
import { ReusalbeComponentTestIds } from '../../utils/AutomationTestId';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { getPassCodePin, removePassCodePin } from './pinStore';

const EnterPassCode = ({ navigation, route, routeCallBack }) => {
  const {
    handleUsePasswordLoginHide,
    isFromPinManager,
    handleIsFromPinManager,
    isPinVerified,
    handleEnabledTraining,
    setUserDetails,
    handleCommunicationTab,
    handlePartsTab
  } = UseAppContext();
  const orientation = HandleModeChange();
  const { fontSize } = useFontSize();

  const [value, setValue] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [verifyFailed, setVerifyFailed] = useState(false);
  const [errText, seterrTxt] = useState('Login Passcode required');
  const [suberrText, setSubterrTxt] = useState('');
  const [storedUser, setStoredUser] = useState('');
  const [isLandscape, setIsLandscape] = useState(
    Dimensions.get('window').width > Dimensions.get('window').height
  );

  const codeLength = 4;
  const runningRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => true);
    const onDim = () => {
      setIsLandscape(Dimensions.get('window').width > Dimensions.get('window').height);
    };
    const sub = Dimensions.addEventListener('change', onDim);

    (async () => {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const techId = await getUserFromStorageAsync(Strings.TECH_ID);
      const resp = await getSpecificUserDetails(techId);
      const comm = await getUserFromStorageAsync('communication_enable');
            const isPartsHide = await getUserFromStorageAsync('parts_enable'); 

      handleCommunicationTab(comm);
      setUserDetails(resp);
      setStoredUser(user);
      handlePartsTab(isPartsHide)
    })();

    return () => {
      mountedRef.current = false;
      backHandler.remove();
      sub?.remove();
    };
  }, []);


 

  const refreshTokenFunction = async () => {
    try {
      const network = await InternetConnectionCheck();
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const pswd = await getUserFromStorageAsync(Strings.PSWD);
      const company_Id = await getUserFromStorageAsync(Strings.SPONSOR);
      if (user && pswd && company_Id) {
        const deviceToken = Platform.OS === 'ios'
          ? await getPersistentDeviceId()
          : await DeviceInfo.getUniqueId();
        const deviceName = await DeviceInfo.getDeviceName();
        const inpObj = { name: deviceName, device_id: deviceToken, longitude: 0, latitude: 0 };
        loginAsync(user, pswd, company_Id, inpObj);
      }
    } catch {}
  };

  const handleLogout = async () => {
    await clearAllTableData();
    await clearAsyncStorageExceptMode();
    await handleEnabledTraining(false);
    await LogoutNavigation({ to: Strings.AUTHPAGE, params: '', navigation });
    try { await RNFetchBlob.fs.unlink(RNFS.CachesDirectoryPath); } catch {}
    try {
      if (Platform.OS === 'ios') await RNFetchBlob.fs.unlink(RNFS.DocumentDirectoryPath + '/ninepack');
      else await RNFetchBlob.fs.unlink(RNFS.ExternalDirectoryPath + '/ninepack');
    } catch {}
    handleUsePasswordLoginHide();
    await routeCallBack(false, undefined);
    await handleIsFromPinManager(false);
  };

  // ---- Event-driven submission when 4 digits entered ----
  const submitIfComplete = async (next) => {
    if (next.length !== codeLength || runningRef.current) return;
    runningRef.current = true;

    try {
      const storedPassCode = await getPassCodePin(); // Keychain
      const correct = storedPassCode && next === storedPassCode;

      if (!isFromPinManager) {
        if (correct) {
          try {
            await saveUserInLocalStorageAsync(0, 'DownloadCount');
            const state = await getUserFromStorageAsync(Strings.PERSISTENCE_KEY);
            refreshTokenFunction();
            await removeUserFromStorageAsync(Strings.FORMATTEDLOGINDATE);
            const res = await getModifiedWoByDate(0);
            await insertOrReplaceBulkObjects(res);
            routeCallBack(true, state);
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
    const state = await getUserFromStorageAsync(Strings.PERSISTENCE_KEY);
    routeCallBack(true, state);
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
    handleEnabledTraining(false);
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
                  <Pressable testID={ReusalbeComponentTestIds.usePassLogin1} onPress={handleLogout} zIndex={1}>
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
    scrollViewContainerLandscape: {
      flexGrow: 1,
      // flexDirection: FlexProps.DIRECTIONROW,
      // justifyContent: JustifyContentProps.CONTENTCENTER,
      // alignItems: alignProps.ITEMSCENTER,
    },
});
 