import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  Alert,
  TouchableOpacity,
  StyleSheet,
  BackHandler,
  StatusBar,
  ScrollView,
} from 'react-native';
import {CodeField, Cursor} from 'react-native-confirmation-code-field';
import {LogoutNavigation, SubNavigation} from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {
  getLoginTimeStampStorageAsync,
  getUserFromStorageAsync,
} from '../../services/LocalStorage';
import {useFontSize} from '../../components/FontSizeContext';
import {
  FontsValues,
  increaseFontSize,
  JustifyContentProps,
} from '../../utils/Values';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import {TOKEN} from '../../utils/constants';
// import {hasUserSetPinCode} from '@haskkor/react-native-pincode';
import Strings from '../../utils/Strings';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getmaintenanceData, loginAsync} from '../../services/AuthService';
import {insertWorkFlowlistFn} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import {localdbStepSummary} from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import localdbStepChoice from '../../sqlDatabase/LocalDbComponents/DbWorkFlowStepChoice';
import {localEquipAndManufactureTypes} from '../equipment/components/EquipDropDownAPI';
import {localdbSponsor} from '../../sqlDatabase/LocalDbComponents/DbSponsor';
import {localdbSponsorMaintanance} from '../../sqlDatabase/LocalDbComponents/DbSponsorMaintenance';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import db from '../../sqlDatabase/SqliteMainDb';
import {dropqueries} from '../../sqlDatabase/Script.json';
import {jsiConfigureProps} from 'react-native-reanimated/lib/typescript/core';
import Colors from '../../utils/Colors';

const EnterPassCode = ({navigation, route}) => {
  const {
    handleClearPassword,
    handleShowResetPin,
    resetPin,
    handleUsePasswordLogin,
    handleUsePasswordLoginHide,
  } = UseAppContext();

  const {fontSize, iconSize} = useFontSize();
  const [value, setValue] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [isPinSet, setIsPinSet] = useState(false); // To check if Pin is already set
  const [storedPin, setStoredPin] = useState(''); // Store the previously entered Pin
  const [attempts, setAttempts] = useState(0); // Track number of incorrect attempts
  const [showNewPinMessage, setShowNewPinMessage] = useState(false); // To control
  const [verifyFailed, setVerifyFailed] = useState(false);
  const [errText, seterrTxt] = useState('Login Passcode required');
  const [suberrText, setSubterrTxt] = useState('');
  // showing the message

  const [storedUser, setStoredUser] = React.useState('');
  const [storedPswd, setStoredPswd] = React.useState('');
  const [storedCompanyId, setStoredCompanyId] = React.useState('');
  const [timeStamp, setTimeStamp] = React.useState();
  const [tokenAsync, setTokenAsync] = React.useState();
  const [usePswLogin, setUsePswLogin] = React.useState(false);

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
    await AsyncStorage.clear();
    handleUsePasswordLoginHide();
    LogoutNavigation({
      to: Strings.AUTHPAGE,
      params: '',
      navigation: navigation,
    });
  };
  useEffect(() => {
    const getUserId = async () => {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const use_passcode = await getUserFromStorageAsync(
        Strings.USE_PASSCODE_LOGIN,
      );

      const pswd = await getUserFromStorageAsync(Strings.PSWD);

      const company_Id = await getUserFromStorageAsync(Strings.SPONSOR);
      const token = await getUserFromStorageAsync(TOKEN);

      const timeStampAsync = await getLoginTimeStampStorageAsync(
        Strings.LOGIN_TIME_STAMP,
      );
      setStoredPswd(pswd);
      setStoredCompanyId(company_Id);
      setStoredUser(user);
      setTimeStamp(timeStampAsync);
      setTokenAsync(token);
      setUsePswLogin(use_passcode);
    };
    getUserId();
  }, []);

  // Handle Pin entry and verification
  // useEffect(() => {
  //   const handlePinCodeText = async () => {
  //     try {
  //       const storedPassCode = await getUserFromStorageAsync(Strings.PASSCODE);

  //       if (value.length === codeLength) {
  //         if (storedPassCode.length > 0 && value === storedPassCode) {
  //           setStoredPin(value);
  //           setIsPinSet(true);
  //           setShowNewPinMessage(true);
  //           refreshTokenFunction();
  //           SubNavigation({
  //             to: 'Homepage',
  //             params: storedUser,
  //             navigation: navigation,
  //           });
  //           setValue('');
  //         } else {
  //           if (attempts === 3) {
  //             if (storedPswd && storedCompanyId) {
  //               await AsyncStorage.removeItem(Strings.PASSCODE);
  //               refreshTokenFunction();
  //               SubNavigation({
  //                 to: 'PinLogin',
  //                 params: storedUser,
  //                 navigation: navigation,
  //               });
  //             } else {
  //               navigation.navigate('Login');
  //             }
  //           }
  //           setAttempts(prevAttemts => prevAttemts + 1);
  //           seterrTxt('Invalid Pin, please try again');
  //           setTimeout(() => {
  //             seterrTxt('');
  //           }, 5000);

  //           // seterrTxt('Passcode did not match');
  //           // Set timeout for 2 seconds (2000ms)
  //           // setTimeout(() => {
  //           //   seterrTxt('Enter new passcode');
  //           // }, 2000);

  //           setIsPinSet(false); // Reset Pin set flag, prompting the user to set a new Pin
  //           setValue('');
  //         }
  //       } else {
  //         setValue(value);
  //       }
  //     } catch (error) {
  //       console.error('Error in handlePinCodeText:', error);
  //       // Optionally, you can set an error state or display a user-friendly message
  //       // Example:
  //       // setError('An error occurred. Please try again.');
  //     }
  //   };

  //   handlePinCodeText();
  // }, [value]);
  useEffect(() => {
    const handlePinCodeText = async () => {
      try {
        const storedPassCode = await getUserFromStorageAsync(Strings.PASSCODE);

        if (!route?.params?.route?.length > 0) {
          if (value.length === codeLength) {
            if (storedPassCode.length > 0 && value === storedPassCode) {
              try {
                setStoredPin(value);
                setIsPinSet(true);
                setShowNewPinMessage(true);
                refreshTokenFunction();
                SubNavigation({
                  to: 'Homepage',
                  params: storedUser,
                  navigation: navigation,
                });
                setValue('');
              } catch (error) {}
            } else {
              if (attempts === 2) {
                if (storedPassCode.length > 0) {
                  // await AsyncStorage.removeItem(Strings.PASSCODE);
                  // refreshTokenFunction();
                  // SubNavigation({
                  //   to: 'PinLogin',
                  //   params: storedUser,
                  //   navigation: navigation,
                  // });
                  await AsyncStorage.removeItem(Strings.PASSCODE);
                  setSubterrTxt(
                    `Number of attempts exceeded. Account is locked.`,
                  );
                  setVerifyFailed(true);
                } else {
                  db.transaction(tx => {
                    dropqueries.forEach(query => {
                      tx.executeSql(query, [], (_, resultSet) => {});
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
                  `Invalid Pin, please try again. ${
                    3 - (attempts + 1)
                  } Remaining.`,
                );
                // setTimeout(() => {
                //   seterrTxt('');
                // }, 5000);

                // seterrTxt('Passcode did not match');
                // Set timeout for 2 seconds (2000ms)
                // setTimeout(() => {
                //   seterrTxt('Enter new passcode');
                // }, 2000);
              }
              setIsPinSet(false); // Reset Pin set flag, prompting the user to set a new Pin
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
              } catch (error) {}
            } else {
              if (attempts === 2) {
                // const techEmail = await getUserFromStorageAsync(
                //   Strings.TECHEMAIL,
                // );
                await AsyncStorage.removeItem(Strings.PASSCODE);
                setSubterrTxt(
                  `Number of attempts exceeded. Account is locked.`,
                );
                setVerifyFailed(true);
                // navigation.navigate('Login');
              } else {
                setAttempts(prevAttemts => prevAttemts + 1);
                setSubterrTxt(
                  `Invalid Pin, please try again. ${
                    3 - (attempts + 1)
                  } Remaining.`,
                );
                setIsPinSet(false); // Reset Pin set flag, prompting the user to set a new Pin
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
      } catch (error) {
        console.error('Error in handlePinCodeText:', error);
        // Optionally, you can set an error state or display a user-friendly message
        // Example:
        // setError('An error occurred. Please try again.');
      }
    };

    handlePinCodeText();
  }, [value]);
  // Clear the last entered character
  const handleDelete = () => {
    setValue(prev => prev.slice(0, -1)); // Remove the last character
  };

  const handleCancelButton = () => {
    SubNavigation({
      to: 'Homepage',
      params: storedUser,
      navigation: navigation,
    });
  };
  // Reset Pin to allow the user to set a new Pin
  const handleSetNewPin = () => {
    seterrTxt('Enter new passcode');
    setIsPinSet(false); // Reset Pin set flag, prompting the user to set a new Pin
    setValue(''); // Clear the value input
    setShowNewPinMessage(false); // Hide the "Input new passcode" message
  };

  const renderCustomNumberPad = () => {
    const rows = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
      [0], // The last row with only one number
    ];

    return (
      <View style={{marginTop: 5}}>
        {rows.map((row, rowIndex) => (
          <View
            key={rowIndex}
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              // marginBottom: 10,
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
                  shadowOffset: {width: 0, height: 4},
                  shadowOpacity: 0.2,
                  shadowRadius: 5,
                }}
                onPress={() => setValue(prev => prev + num.toString())}>
                <Text style={{fontSize: 24, color: '#000', fontWeight: 'bold'}}>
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
        const res = await loginAsync(user, pswd, company_Id);
        // const loginTime = await getUserFromStorageAsync(
        //   Strings.LOGIN_TIME_STAMP,
        // );

        if (network && res.success === true) {
          const maintenanceData = await getmaintenanceData();

          // Execute these methods in the background
          Promise.all([
            insertWorkFlowlistFn(maintenanceData?.workflows),
            localdbStepSummary(maintenanceData?.workflowSteps),
            localdbStepChoice(maintenanceData?.workflowStepsChoices),
            localEquipAndManufactureTypes(maintenanceData?.maintenanceData),
            localdbSponsor(),
            localdbSponsorMaintanance(),
          ])
            .then(() => {})
            .catch(error => {
              console.error('Error in background tasks:', error);
            });
        }

        // Proceed with navigation immediately
        if (res.user_name === user && res.password === pswd) {
          SubNavigation({
            to: Strings.HOMEPAGE,
            params: user,
            navigation: navigation,
          });
        }
        console.log('refreshTokenFunctionnSubNavigation', res);
      }
    } catch (error) {
      console.error('Error in refreshTokenFunction:', error);
    }
  };

  // const handlePinCodeText = async text => {
  //   try {
  //     const storedPassCode = await getUserFromStorageAsync(Strings.PASSCODE);

  //     if (text.length === codeLength) {
  //       if (storedPassCode.length > 0 && text === storedPassCode) {
  //         setStoredPin(text);
  //         setIsPinSet(true);
  //         setShowNewPinMessage(true);
  //         refreshTokenFunction();
  //         SubNavigation({
  //           to: 'Homepage',
  //           params: storedUser,
  //           navigation: navigation,
  //         });
  //         setValue('');
  //       } else if (storedPswd && storedCompanyId) {
  //         await AsyncStorage.removeItem(Strings.PASSCODE);
  //         refreshTokenFunction();
  //         SubNavigation({
  //           to: 'PinLogin',
  //           params: storedUser,
  //           navigation: navigation,
  //         });
  //       } else {
  //         navigation.navigate('Login');
  //       }
  //     } else {
  //       setValue(text);
  //     }
  //   } catch (error) {
  //     console.error('Error in handlePinCodeText:', error);
  //     // Optionally, you can set an error state or display a user-friendly message
  //     // Example:
  //     // setError('An error occurred. Please try again.');
  //   }
  // };

  return (
    <View style={{flex: 1}}>
      {/* LoginHeader at the top */}
      <StatusBar
        translucent={true}
        backgroundColor={Colors.blue7}
        barStyle={Strings.DARKCONTENT}
      />
      <LoginHeader />

      {/* Pin-related UI below */}
      {verifyFailed ? (
        <View style={{marginTop: 5}}>
          <Text style={styles.PinCodeTextTitle(fontSize)}>
            {errText}
            {/* {isPinSet ? 'Verify your new passcode' : 'Enter new passcode'} */}
          </Text>
          <Text style={styles.PinCodeTextSubTitle(fontSize)}>
            {suberrText}
            {/* {isPinSet ? 'Verify your new passcode' : 'Enter new passcode'} */}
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
        <View>
          <View style={{marginTop: 5}}>
            <Text style={styles.PinCodeTextTitle(fontSize)}>
              {errText}
              {/* {isPinSet ? 'Verify your new passcode' : 'Enter new passcode'} */}
            </Text>
            <Text style={styles.PinCodeTextSubTitle(fontSize)}>
              {suberrText}
              {/* {isPinSet ? 'Verify your new passcode' : 'Enter new passcode'} */}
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
              keyboardType="number-pad"
              renderCell={({index, symbol, isFocused}) => (
                <Text
                  key={index}
                  style={{
                    fontSize: 35,
                    textAlign: 'center',
                    color: symbol ? '#000' : 'gray', // Black for entered Pin, gray for placeholder
                    marginHorizontal: 10,
                    paddingVertical: 5,
                  }}>
                  {symbol ? '●' : '●'}
                  {/* Always show a dot; black if entered, gray if not */}
                </Text>
              )}
            />

            {renderCustomNumberPad()}

            {isVerified && (
              <Text style={styles.successMessage}>Pin Verified!</Text>
            )}

            {/* Delete button at the bottom right */}
          </View>

          <View
            style={{
              paddingHorizontal: 30,
              flexDirection: 'row',
              justifyContent: JustifyContentProps.SPACEBETWEEN,
            }}>
            <View>
              {!route?.params?.route?.length > 0 ? (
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
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  header: {
    fontSize: 24,
    marginBottom: 20,
  },
  codeFieldRoot: {
    marginBottom: 20,
    paddingHorizontal: 30,
  },
  cell: {
    width: 50,
    height: 50,
    borderWidth: 1,
    borderColor: '#000',
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  focusedCell: {
    borderColor: '#007BFF',
  },
  cellText: {
    fontSize: 24,
  },
  numberPad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 20,
    width: 240,
  },
  numberButton: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    margin: 5,
    borderRadius: 30,
  },
  numberText: {
    fontSize: 24,
  },
  successMessage: {
    marginTop: 20,
    fontSize: 18,
    color: 'green',
  },
  deleteButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    borderRadius: 30,
    paddingVertical: 10,
    paddingHorizontal: 20,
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
  deleteButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  newPinMessage: {
    position: 'absolute',
    bottom: 20,
    // left: 20,
    backgroundColor: '#4CAF50',
    padding: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  newPinMessageText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default EnterPassCode;
