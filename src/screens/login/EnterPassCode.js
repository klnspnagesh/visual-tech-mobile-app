import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  BackHandler,
  StatusBar,
  ScrollView,
  Platform,
} from 'react-native';
import { CodeField } from 'react-native-confirmation-code-field';
import { LogoutNavigation, SubNavigation } from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {
  getUserFromStorageAsync,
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
import { loginAsync } from '../../services/AuthService';
import { localdbSponsor } from '../../sqlDatabase/LocalDbComponents/DbSponsor';
import { localdbSponsorMaintanance } from '../../sqlDatabase/LocalDbComponents/DbSponsorMaintenance';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import db from '../../sqlDatabase/SqliteMainDb';
import { dropqueries } from '../../sqlDatabase/Script.json';
import Colors from '../../utils/Colors';
import { HandleModeChange } from '../../utils/OrientationChange';
import DeviceInfo from 'react-native-device-info';
import LocationService from '../../services/LocationService';
import {
  CustomisedBGActions,
  scheduleUploadTransactions,
} from '../../services/CustomisedBGActions.android';
import RNFS from 'react-native-fs';
import RNFetchBlob from 'rn-fetch-blob';
import { SafeAreaView } from 'react-native-safe-area-context';

const allTables = [
  'work_order',
  'MobileTransLog',
  'wo_details',
  'note',
  'tag',
  'attachment',
  'work_order_workflow',
  'work_order_workflow_step',
  'work_Flows',
  'workflow_step_choice',
  'work_order_equipment',
  'contact',
  'recent_view',
  'customer',
  'user',
  'technician',
  'equipment',
  'sponsor',
  'sponsor_form',
  'integration_third_party',
  'sponsor_maintenance',
  'Transactions',
  'equipment_type',
  'manufacturer',
  'workflow_step',
  'uuid',
  'assignment',
  'status',
  'call_type',
  'work_order_type',
  'master_form',
  'browse',
  'division',
];

const EnterPassCode = ({ navigation, route, routeCallBack }) => {
  const {
    handleUsePasswordLoginHide,
    isFromPinManager,
    handleIsFromPinManager,
    isPinVerified,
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

  const clearAllTableData = async () => {
    try {
      await db.transaction(async tx => {
        const deletes = allTables.map(table =>
          tx.executeSql(`DELETE FROM ${table}`),
        );
        await Promise.all(deletes);
      });
    } catch (err) { }
  };

  const handleLogout = async () => {
    await clearAllTableData();
    await AsyncStorage.clear();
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
                // just replace to Homepage
                routeCallBack(true, state);
                handleIsFromPinManager(false);
                //  navigation.reset({
                //   index: 0,
                //   routes: [{name: 'Homepage'}],
                // });
                // SubNavigation({
                //   to: 'Homepage',
                //   params: storedUser,
                //   navigation: navigation,
                // });
                setValue('');
                if (Platform.OS === 'android') {
                  CustomisedBGActions();
                  scheduleUploadTransactions();
                }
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
    // refreshTokenFunction();
    // just replace to Homepage
    routeCallBack(true, state);
    handleIsFromPinManager(false);
    // SubNavigation({
    //   to: 'Homepage',
    //   params: storedUser,
    //   navigation: navigation,
    // });
  };
  // Reset Pin to allow the user to set a new Pin

  const renderCustomNumberPad = () => {
    const rows = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
      [0], // The last row with only one number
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
              <TouchableOpacity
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
              </TouchableOpacity>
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

        const res = await loginAsync(user, pswd, company_Id, inpObj);
        //await saveUserInLocalStorageAsync(1, 'DownloadCount');
        if (network && res.success === true) {
          //const maintenanceData = await getmaintenanceData();

          const downloadcount = await getUserFromStorageAsync('DownloadCount');

          // Execute these methods in the background
          Promise.all([
            // insertWorkFlowlistFn(),
            // localdbStepSummary(),
            // localdbStepChoice(),
            // localEquipAndManufactureTypes(),
            localdbSponsor(),
            localdbSponsorMaintanance(),
          ])
            .then(() => { })
            .catch(error => { });
        }

        // Proceed with navigation immediately
        // if (res.user_name === user && res.password === pswd) {

        //   SubNavigation({
        //     to: Strings.HOMEPAGE,
        //     params: user,
        //     navigation: navigation,
        //   });
        // }
      }
    } catch (error) { }
  };

  return (
    <SafeAreaView edges={["bottom,left,right"]} style={{ flex: 1 }}>
      <ScrollView

      // contentContainerStyle={{flexGrow: 1}}
      // scrollEnabled={orientation === Varaitions.LANDSCAPE}
      >

        <StatusBar
          translucent={true}
          backgroundColor={Colors.blue7}
          barStyle={Strings.DARKCONTENT}
        />
        <View
        >
          <LoginHeader />

          {verifyFailed ? (
            <View style={{ flex: 1, marginTop: 10 }}>
              <Text style={styles.PinCodeTextTitle(fontSize)}>{errText}</Text>
              <Text style={styles.PinCodeTextSubTitle(fontSize)}>
                {suberrText}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  LogoutNavigation({
                    to: Strings.AUTHPAGE,
                    params: '',
                    navigation: navigation,
                  })
                }>
                <Text style={styles.PinCodeTextLogoutTitle(fontSize)}>
                  Login via password
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <View style={{ flex: 1, marginTop: 10 }}>
                <Text style={styles.PinCodeTextTitle(fontSize)}>{errText}</Text>
                <Text style={styles.PinCodeTextSubTitle(fontSize)}>
                  {suberrText}
                </Text>
                <CodeField
                  value={value}
                  onChangeText={setValue}
                  cellCount={codeLength}
                  rootStyle={{
                    flexDirection: 'row',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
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
                        paddingVertical: 5,
                      }}>
                      {symbol ? '●' : '●'}

                    </Text>
                  )}
                />

                {renderCustomNumberPad()}


              </View>

              <View
                style={{
                  paddingHorizontal: 30,
                  flexDirection: 'row',
                  justifyContent: JustifyContentProps.SPACEBETWEEN,
                  marginBottom: orientation === Varaitions.LANDSCAPE ? '8%' : '45%',
                  width:
                    orientation === Varaitions.LANDSCAPE
                      ? '80%'
                      : WINDOWWIDTH,
                }}>
                <View>
                  {!isFromPinManager ? (
                    <TouchableOpacity onPress={handleLogout} zIndex={1}>
                      <Text>Use Password Login</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={handleCancelButton} zIndex={1}>
                      <Text>Cancel</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <View>
                  <TouchableOpacity onPress={handleDelete}>
                    <Text>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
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
});

export default EnterPassCode;
