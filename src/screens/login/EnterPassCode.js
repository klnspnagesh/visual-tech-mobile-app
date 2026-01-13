import React, { useState, useEffect } from 'react';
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getModifiedWoByDate, getSpecificUserDetails, loginAsync} from '../../services/AuthService';
import {localdbSponsor} from '../../sqlDatabase/LocalDbComponents/DbSponsor';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import db from '../../sqlDatabase/SqliteMainDb';
import { dropqueries } from '../../sqlDatabase/Script.json';
import Colors from '../../utils/Colors';
import { HandleModeChange } from '../../utils/OrientationChange';
import DeviceInfo from 'react-native-device-info';
import LocationService from '../../services/LocationService';
import RNFS from 'react-native-fs';
import RNFetchBlob from 'rn-fetch-blob';
import { clearAllTableData, clearAsyncStorageExceptMode } from '../../sqlDatabase/LocalDbComponents/ClearAllData';
import { ReusalbeComponentTestIds } from '../../utils/AutomationTestId';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
 
 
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
  const [attempts, setAttempts] = useState(0); // Track number of incorrect attempts
  const [verifyFailed, setVerifyFailed] = useState(false);
  const [errText, seterrTxt] = useState('Login Passcode required');
  const [suberrText, setSubterrTxt] = useState('');
  const [storedUser, setStoredUser] = React.useState('');
 
  const codeLength = 4;
 
  useEffect(() => {
    const backAction = () => {
      return true;
    };
 
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );
    return () => backHandler.remove();
  }, []);
 
 
  const handleLogout = async () => {
    await clearAllTableData();
    await clearAsyncStorageExceptMode()
     await handleEnabledTraining(false);
    await LogoutNavigation({
      to: Strings.AUTHPAGE,
      params: '',
      navigation: navigation,
    });
    await RNFetchBlob.fs.unlink(RNFS.CachesDirectoryPath).then(data => { });
    Platform.OS === 'ios'
      ? await RNFetchBlob.fs
        .unlink(RNFS.DocumentDirectoryPath + '/ninepack')
        .then(data => { })
      : await RNFetchBlob.fs
        .unlink(RNFS.ExternalDirectoryPath + '/ninepack')
        .then(data => { });
    handleUsePasswordLoginHide();
    await routeCallBack(false, undefined);
    await handleIsFromPinManager(false);
  };
  useEffect(() => {
    const getUserId = async () => {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const techId = await getUserFromStorageAsync(Strings.TECH_ID);
      const resp = await getSpecificUserDetails(techId);
      const value = await getUserFromStorageAsync('communication_enable'); 
      const isPartsHide = await getUserFromStorageAsync('parts_enable'); 
      handleCommunicationTab(value)
      handlePartsTab(isPartsHide)

      setUserDetails(resp);
      setStoredUser(user);
    };
    getUserId();
  }, []);
 
  useEffect(() => {
    const handlePinCodeText = async () => {
      try {
        const storedPassCode = await getUserFromStorageAsync(Strings.PASSCODE);
        if (!isFromPinManager) {
          if (value.length === codeLength) {
            if (storedPassCode.length > 0 && value === storedPassCode) {
              try {
                await saveUserInLocalStorageAsync(0, 'DownloadCount');
                const state = await getUserFromStorageAsync(
                  Strings.PERSISTENCE_KEY,
                );
                refreshTokenFunction();
                await removeUserFromStorageAsync(Strings.FORMATTEDLOGINDATE);
                const res = await getModifiedWoByDate(0);
                await insertOrReplaceBulkObjects(res);
                routeCallBack(true, state);
                handleIsFromPinManager(false);
                setValue('');
              } catch (error) { }
            } else {
              if (attempts === 2) {
                if (storedPassCode.length > 0) {
                  await AsyncStorage.removeItem(Strings.PASSCODE);
                  setSubterrTxt(
                    `Number of attempts exceeded. Account is locked.`,
                  );
                  setVerifyFailed(true);
                } else {
                  db.transaction(tx => {
                    dropqueries.forEach(query => {
                      tx.executeSql(query, [], (_, resultSet) => { });
                    });
                  });
                  LogoutNavigation({
                    to: Strings.AUTHPAGE,
                    params: '',
                    navigation: navigation,
                  });
                }
              } else {
                setAttempts(prevAttemts => prevAttemts + 1);
                setSubterrTxt(
                  `Invalid Pin, please try again. ${3 - (attempts + 1)
                  } Remaining.`,
                );
              }
              setValue('');
            }
          } else {
            setValue(value);
          }
        } else {
          if (value.length === codeLength) {
            if (storedPassCode.length > 0 && value === storedPassCode) {
              try {
                await AsyncStorage.removeItem(Strings.PASSCODE);
                refreshTokenFunction();
                SubNavigation({
                  to: 'PinLogin',
                  params: storedUser,
                  navigation: navigation,
                });
              } catch (error) { }
            } else {
              if (attempts === 2) {
                await AsyncStorage.removeItem(Strings.PASSCODE);
                setSubterrTxt(
                  `Number of attempts exceeded. Account is locked.`,
                );
                setVerifyFailed(true);
              } else {
                setAttempts(prevAttemts => prevAttemts + 1);
                setSubterrTxt(
                  `Invalid Pin, please try again. ${3 - (attempts + 1)
                  } Remaining.`,
                );
                setValue('');
              }
            }
          } else {
            if (attempts === 0) {
              seterrTxt('Enter your current passcode');
            }
            setValue(value);
          }
        }
      } catch (error) { }
    };
 
    handlePinCodeText();
  }, [value]);
  // Clear the last entered character
  const handleDelete = () => {
    setValue(prev => prev.slice(0, -1)); // Remove the last character
  };
 
  const handleCancelButton = async () => {
     const state = await getUserFromStorageAsync(Strings.PERSISTENCE_KEY);
                routeCallBack(true,state)
                handleIsFromPinManager(false)
  };
  // Reset Pin to allow the user to set a new Pin
 
  const renderCustomNumberPad = () => {
    const rows = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
      [0],
    ];
 
    return (
      <View style={{ marginTop: 5 }}>
        {rows.map((row, rowIndex) => (
          <View
            key={rowIndex}
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
            }}>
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
                onPress={() => setValue(prev => prev + num.toString())}>
                <Text style={{ fontSize: 24, color: '#000', fontWeight: 'bold' }}>
                  {num}
                </Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    );
  };
 
  const refreshTokenFunction = async () => {
    try {
      const network = await InternetConnectionCheck();
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const pswd = await getUserFromStorageAsync(Strings.PSWD);
      const company_Id = await getUserFromStorageAsync(Strings.SPONSOR);
 
      if (user && pswd && company_Id) {
        const deviceToken = Platform.OS === 'ios' ? await getPersistentDeviceId() : await DeviceInfo.getUniqueId();
        // const location = await LocationService.getCurrentLocation();
        const deviceName = await DeviceInfo.getDeviceName();
 
        const inpObj = {
          name: deviceName,
          device_id: deviceToken,
          longitude: 0,
          latitude: 0,
        };
 
        const res = loginAsync(user, pswd, company_Id, inpObj);
        //await saveUserInLocalStorageAsync(1, 'DownloadCount');
        // if (network && res.success === true) {
        //   //const maintenanceData = await getmaintenanceData();
 
        //   const downloadcount = await getUserFromStorageAsync('DownloadCount');
 
        //   // Execute these methods in the background
        //   Promise.all([
        //     // insertWorkFlowlistFn(),
        //     // localdbStepSummary(),
        //     // localdbStepChoice(),
        //     // localEquipAndManufactureTypes(),
        //     localdbSponsor(),
        //     localdbSponsorMaintanance(),
        //   ])
        //     .then(() => {})
        //     .catch(error => {});
        // }
      }
    } catch (error) { }
  };


  const loginViaPasscode = () => {
    handleEnabledTraining(false);
    LogoutNavigation({
      to: Strings.AUTHPAGE,
      params: '',
      navigation: navigation,
    })
  };
 
  return (
    <View  edges={["bottom,left,right"]} style={{flex:1}}>
    <ScrollView 
     scrollEnabled={orientation === Varaitions.LANDSCAPE}
        contentContainerStyle={
          styles.scrollViewContainer
        }
        bounces={false}
    >

      <StatusBar
        translucent={true}
        backgroundColor={Colors.blue7}
        barStyle={Strings.DARKCONTENT}
      />
   
        <LoginHeader />
 
          {verifyFailed ? (
            <View style={{ flex: 1, marginTop: 10 }}>
              <Text style={styles.PinCodeTextTitle(fontSize)}>{errText}</Text>
              <Text style={styles.PinCodeTextSubTitle(fontSize)}>
                {suberrText}
              </Text>
              <Pressable
                onPress={loginViaPasscode}>
                <Text style={styles.PinCodeTextLogoutTitle(fontSize)}>
                  Login via password
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.container}>
              <View style={styles.content}>
                <Text style={styles.PinCodeTextTitle(fontSize)}>{errText}</Text>
                <Text style={styles.PinCodeTextSubTitle(fontSize)}>
                  {suberrText}
                </Text>
                <CodeField
                  value={value}
                  onChangeText={setValue}
                  cellCount={codeLength}
                  rootStyle={styles.codeFieldRoot}
                  editable={false}
                  keyboardType="number-pad"
                  renderCell={({ index, symbol, isFocused }) => (
                    <Text
                      key={index}
                      style={{
                        fontSize: 35,
                        textAlign: 'center',
                        color: symbol ? '#000' : 'gray',
                        marginHorizontal: 10,

                      }}
                      >
                      {symbol ? '●' : '●'}
 
                    </Text>
                  )}
                  returnKeyType='done'
                />
 
                {renderCustomNumberPad()}
 
 
              </View>
 
              <View
                style={[
                  styles.bottomActions,
                  orientation === Varaitions.LANDSCAPE
                    ? styles.bottomLandscape
                    : styles.bottomPortrait,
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
 
export default EnterPassCode;