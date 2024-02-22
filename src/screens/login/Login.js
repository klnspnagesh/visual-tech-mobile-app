import React, {useEffect} from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import LoginStyles from '../login/LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {SubNavigation} from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {
  loginAsync,
  loginUserData,
  loginUserDataAsync,
} from '../../services/AuthService';
/** Required for offline sync */
import {
  getUserFromStorageAsync,
  saveLoginTimeStampAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import CustomText from '../../components/atoms/CustomText';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {
  FORGET_PASSWORD,
  TOKEN_EXP_TIME,
  Varaitions,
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
import {
  resetPinCodeInternalStates,
  deleteUserPinCode,
} from '@haskkor/react-native-pincode';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import insertUser from '../../sqlDatabase/LocalDbComponents/DbLoginUser';

const CompanyImg = '../../assets/Images/company.png';

const Login = ({navigation, EsLintIssues}) => {
  const [username, setUsername] = React.useState('');
  const [companyId, setCompanyId] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [storedUser, setStoredUser] = React.useState('');
  const [storedPswd, setStoredPswd] = React.useState('');
  const [storedCompanyId, setStoredCompanyId] = React.useState('');
  const [pwdEye, setPwdEye] = React.useState(true);
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [internetConnection, setinternetConnection] = React.useState(false);
  const [isChecked, setIsChecked] = React.useState(false); // Initialize isChecked state
  const state = UseAppContext();
  const {hasPin, usePasswordLogin, handleHideResetPin, handleClearPassword} =
    state;
  let orientation = HandleModeChange();

  EsLintIssues &&
    setIsChecked(false) &&
    storedUser &&
    storedPswd &&
    storedCompanyId;

  useEffect(() => {
    const getUserId = async () => {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const pswd = await getUserFromStorageAsync('pswd');
      const company_Id = await getUserFromStorageAsync('companyId');

      setStoredUser(user);
      setStoredPswd(pswd);
      setStoredCompanyId(company_Id);
    };
    getUserId();
  }, []);

  const clearTextInputs = () => {
    setCompanyId('');
    setUsername('');
    setPassword('');
    setisvalid(false);
    seterrTxt('');
  };

  const clearPin = async () => {
    await deleteUserPinCode();
    await resetPinCodeInternalStates();
    handleClearPassword();
  };

  NetInfo.fetch().then(source => {
    setinternetConnection(source.isConnected);
  });

  useEffect(() => {
    UserData();
  }, []);

  const UserData = async () => {
    try {
      const response = await loginUserDataAsync();
      insertUser(response.data); // Call the insertUser function with the response data
      console.log(response, 'line106');
    } catch (error) {
      console.error('Error in UserData:', error);
      // Handle errors here if needed
    }
  };

  // const userofflineLoginFun = () => {
  //   db.transaction(tx => {
  //     tx.executeSql(
  //       'SELECT * FROM users',
  //       [],
  //       (_, {rows}) => {
  //         if (rows.length > 0) {
  //           const userData = rows.item(0);
  //           console.log(userData, 'line133');
  //           // onSuccess(userData); // Callback with user data on successful retrieval
  //         } else {
  //           // onError('User not found'); // Callback if user not found
  //         }
  //       },
  //       error => {
  //         // onError(error); // Callback on SQL error
  //       },
  //     );
  //   });
  // };

  const createTable = async () => {
    try {
      await new Promise((resolve, reject) => {
        db.transaction(tx => {
          const executeQuery = query => {
            return new Promise((resolveQuery, rejectQuery) => {
              tx.executeSql(
                query,
                [],
                (_, resultSet) => {
                  console.log(`Query executed successfully: ${query}`);
                  resolveQuery();
                },
                (_, error) => {
                  console.error(`Error executing query: ${query}`, error);
                  rejectQuery(error);
                },
              );
            });
          };

          const queryPromises = [];

          // Execute maintenance queries
          maintenancequeries.forEach(query => {
            queryPromises.push(executeQuery(query));
          });

          // Execute transaction queries
          for (const query of transactionqueries) {
            queryPromises.push(executeQuery(query));
          }
          console.log(maintenancequeries, 'scripts');
          // Wait for all queries to complete
          Promise.all(queryPromises)
            .then(() => {
              insertWorkFlowlistFn();
              localdbStepSummary();
              localdbStepChoice();
              UserData();

              if (!hasPin) {
                SubNavigation({
                  to: 'PinLogin',
                  params: username,
                  navigation: navigation,
                });
              } else if (usePasswordLogin === true && hasPin === true) {
                clearPin();
                SubNavigation({
                  to: 'PinLogin',
                  params: username,
                  navigation: navigation,
                });
              } else {
                SubNavigation({
                  to: Strings.HOMEPAGE,
                  params: username,
                  navigation: navigation,
                });
              }
              resolve(); // Resolve the outer promise to indicate completion
            })
            .catch(error => {
              reject(error); // Reject the outer promise if any query fails
            });
        });
      });
    } catch (error) {
      console.error('Error in createTable:', error);
    }
  };

  const handleButton = async () => {
    if (
      companyId.length === 0 ||
      username.length === 0 ||
      password.length === 0
    ) {
      setisvalid(true);
    } else {
      try {
        setIsLoading(true);
        if (internetConnection) {
          const res = await loginAsync(username, password, companyId);
          const timestamp = Date.now();
          const timestampString = timestamp.toString();
          if (res.success === true) {
            await saveUserInLocalStorageAsync(true, Strings.PREAUTH);
            await saveUserInLocalStorageAsync(
              res?.data?.tokenExpTime,
              TOKEN_EXP_TIME,
            );
            await saveUserInLocalStorageAsync(password, Strings.PASWD);
            await saveUserInLocalStorageAsync(companyId, Strings.COMPANYID2);
            await saveLoginTimeStampAsync(
              timestampString,
              Strings.LOGIN_TIME_STAMP,
            );
            setisvalid(false);
            const jsonValue = res.data.techcode;
            await saveUserInLocalStorageAsync(isChecked, Strings.ISCHECKED);
            await saveUserInLocalStorageAsync(jsonValue, Strings.EMPID);
            createTable();
            clearTextInputs();
          } else {
            setisvalid(true);
            seterrTxt(res.reason);
          }
        } else {
          // userofflineLoginFun();
          /** Required for offline sync */
          // const user = await getUserFromStorageAsync(Strings.EMPID);
          // const pswd = await getUserFromStorageAsync(Strings.PASWD);
          // const company_Id = await getUserFromStorageAsync(Strings.COMPANYID2);
          // console.log(user, pswd, company_Id, Strings.OFFLINEDATA);
          SubNavigation({
            to: Strings.HOMEPAGE,
            params: username,
            navigation: navigation,
          });
        }
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handlePwdEyeIcon = () => {
    setPwdEye(!pwdEye);
  };

  return (
    <ScrollView
      scrollEnabled={orientation === Varaitions.LANDSCAPE ? true : false}>
      <KeyboardAvoidingView
        style={LoginStyles.mainView}
        behavior={Strings.PADDINGS}>
        <StatusBar
          translucent={true}
          backgroundColor={Colors.blue7}
          barStyle={Strings.DARKCONTENT}
        />
        <View style={LoginStyles.container}>
          <LoginHeader />
          <View style={LoginStyles.bodyContainer}>
            <CustomText
              txtStyle={LoginStyles.welcomeText}
              text={Strings.WELCOME}
            />
            <CustomText
              txtStyle={LoginStyles.signintocontinue}
              text={Strings.SIGININTOCONTINUE}
            />
            <View />

            {isvalid === true &&
            (companyId.length === 0 ||
              username.length === 0 ||
              password.length === 0) ? (
              <View style={LoginStyles.errorTextView}>
                <CustomText
                  txtStyle={LoginStyles.errorText}
                  text={Strings.PLEASEENTERVALIDCREDENTIALS}
                />
              </View>
            ) : (
              <View style={LoginStyles.errorTextView}>
                <CustomText txtStyle={LoginStyles.errorText} text={errTxt} />
              </View>
            )}
            <View>
              <View style={LoginStyles.inputContainer}>
                <View>
                  <CustomTextInput
                    style={LoginStyles.customTIstyle}
                    placeholder={Strings.COMPANYID}
                    value={companyId}
                    inputStyle={LoginStyles.inputStyle}
                    onChangeText={text => {
                      setCompanyId(text);
                      setisvalid(false);
                    }}
                    imageurl={require(CompanyImg)}
                  />
                  <CustomTextInput
                    style={LoginStyles.customTIstyle}
                    placeholder={Strings.USERNAMEEMAIL}
                    value={username}
                    inputStyle={LoginStyles.inputStyle}
                    onChangeText={text => {
                      setUsername(text);
                      setisvalid(false);
                    }}
                    imageurl={require('../../assets/Images/user.png')}
                  />

                  <CustomTextInput
                    style={LoginStyles.customTIPswdstyle(orientation)}
                    placeholder={Strings.PASSWORD}
                    value={password}
                    inputStyle={LoginStyles.inputStyle}
                    onChangeText={text => {
                      setPassword(text);
                      setisvalid(false);
                    }}
                    imageurl={require('../../assets/Images/lock.png')}
                    secureText={pwdEye}
                    pwdIcon={pwdEye === false ? Strings.EYE : Strings.EYE_OFF}
                    pwdSize={20}
                    pwdIconColor={Colors.gray3}
                    handlePwdSecure={handlePwdEyeIcon}
                  />
                </View>
              </View>
              {!isLoading ? (
                <View style={LoginStyles.signinbutton}>
                  <CustomButton
                    btnStyle={LoginStyles.customButton}
                    text={Strings.SIGNIN}
                    textStyle={LoginStyles.buttonText}
                    onClick={handleButton}
                  />
                </View>
              ) : (
                <View
                  style={[LoginStyles.rememberView, LoginStyles.checkBoxView]}>
                  <ActivityIndicator
                    size={Strings.LARGE}
                    color={Colors.blue7}
                  />
                </View>
              )}

              {/* <View style={[LoginStyles.rememberView, LoginStyles.checkBoxView]}>
              <View
                style={[LoginStyles.rememberView, LoginStyles.checkBoxView]}>
                <CustomText
                  txtStyle={LoginStyles.remembertxt}
                  text={Strings.REMEMBERME}
                />
                <Checkbox
                  status={isChecked ? Strings.CHECKED : Strings.UNCHECKED}
                  onPress={() => setIsChecked(!isChecked)}
                  style={LoginStyles.checkboxStyle}
                />
              </View> */}

              <View style={LoginStyles.pinforgot}>
                {/* {storedPswd && storedCompanyId && storedUser && (<View>
                  {hasPin ? <TouchableOpacity
                    onPress={() => {
                      SubNavigation({
                        to: 'EnterPin',
                        params: '',
                        navigation: navigation,
                      });
                    }}>

                    <CustomText txtStyle={LoginStyles.pin} text='Enter Pin' />
                  </TouchableOpacity> :
                    <TouchableOpacity
                      onPress={() => {
                        SubNavigation({
                          to: 'PinLogin',
                          params: '',
                          navigation: navigation,
                        });
                      }}>

                      <CustomText txtStyle={LoginStyles.pin} text={Strings.PINLOGIN} />
                    </TouchableOpacity>
                  }
                </View>)} */}

                {usePasswordLogin && (
                  <View>
                    <TouchableOpacity
                      onPress={() => {
                        handleHideResetPin();
                        SubNavigation({
                          to: 'EnterPin',
                          params: '',
                          navigation: navigation,
                        });
                      }}>
                      <CustomText
                        txtStyle={LoginStyles.pin}
                        text={Strings.PINLOGIN}
                      />
                    </TouchableOpacity>
                  </View>
                )}

                <TouchableOpacity
                  onPress={() => {
                    SubNavigation({
                      to: FORGET_PASSWORD,
                      params: '',
                      navigation: navigation,
                    });
                  }}>
                  <CustomText
                    txtStyle={LoginStyles.fogotpasTxt}
                    text={Strings.FORGOTPASSWORD}
                  />
                </TouchableOpacity>
              </View>

              <View style={LoginStyles.copyrightView}>
                <CustomText
                  txtStyle={LoginStyles.copyright}
                  text={Strings.COPYRIGHT}
                />
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScrollView>
  );
};

export default Login;
