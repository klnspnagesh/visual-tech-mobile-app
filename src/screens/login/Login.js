import React, {useEffect} from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  ActivityIndicator,
  ScrollView,
  Alert,
  Text,
} from 'react-native';
import LoginStyles from '../login/LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {SubNavigation} from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {getMultiplePdfs, loginUserDataAsync} from '../../services/AuthService';

import {
  getUserFromStorageAsync,
  saveLoginTimeStampAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import CustomText from '../../components/atoms/CustomText';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {
  ENTERPIN,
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
import {LoginValidation} from './ValidateLogin';
import {localdbAllCustomers} from '../../sqlDatabase/LocalDbComponents/DbAllCustomers';
import {localdbAllTechnicians} from '../../sqlDatabase/LocalDbComponents/DbAllTechnicians';
import {localdbSponsor} from '../../sqlDatabase/LocalDbComponents/DbSponsor';
import {localdbSponsorMaintanance} from '../../sqlDatabase/LocalDbComponents/DbSponsorMaintenance';
import {localEquipAndManufactureTypes} from '../equipment/components/EquipDropDownAPI';
import {useFontSize} from '../../components/FontSizeContext';
import {FontsFamily} from '../../utils/Values';
import {StackActions} from '@react-navigation/native';
import {localdbAllStatus} from '../../sqlDatabase/LocalDbComponents/DbAllStatus';
import {localdbAllCallTypes} from '../../sqlDatabase/LocalDbComponents/DbAllCallTypes';
import {localdbMultiplePdfs} from '../../sqlDatabase/LocalDbComponents/DbMultiplePdfs';
import moment from 'moment';

const CompanyImg = '../../assets/Images/company1.png';

const Login = ({navigation, EsLintIssues}) => {
  const {fontSize, iconSize} = useFontSize();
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
      const company_Id = await getUserFromStorageAsync(Strings.SPONSOR);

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

  useEffect(() => {
    const fetchNetInfo = async () => {
      const source = await NetInfo.fetch();
      setinternetConnection(source.isConnected);
    };
    fetchNetInfo();
  }, []);

  useEffect(() => {
    UserData();
  }, []);

  const UserData = async () => {
    try {
      const response = await loginUserDataAsync();

      const resinsert = insertUser(response.data);
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const createTable = async () => {
    try {
      // Execute table creation queries
      await new Promise((resolve, reject) => {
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

      // Main functions (run sequentially)
      await insertWorkFlowlistFn();
      await localdbStepSummary();

      // Navigate based on conditions after critical operations are done
      if (!hasPin) {
        SubNavigation({to: 'PinLogin', params: username, navigation});
      } else if (usePasswordLogin && hasPin) {
        clearPin();
        SubNavigation({to: 'PinLogin', params: username, navigation});
      } else {
        SubNavigation({to: Strings.HOMEPAGE, params: username, navigation});
      }

      // Background tasks (run concurrently)
      Promise.all([
        localdbAllTechnicians(),
        localEquipAndManufactureTypes(undefined),
        localdbStepChoice(undefined),
        UserData(),
        // localdbAllCallTypes(),
        localdbAllCustomers(),
        localdbSponsor(),
        localdbSponsorMaintanance(),

        localdbMultiplePdfs(), // No need for setImmediate
      ])
        .then(() => {
          console.log('Background tasks completed successfully.');
        })
        .catch(error => {
          console.error('Error during background tasks:', error);
        });
    } catch (error) {
      console.error(
        'Error during table creation or main function execution:',
        error,
      );
    }
  };

  const handleButton = async () => {
    if (
      // companyId.length === 0 ||
      username.length === 0 ||
      password.length === 0
    ) {
      setisvalid(true);
    } else {
      try {
        setIsLoading(true);

        const res = await LoginValidation(
          internetConnection ? username : storedUser,
          internetConnection ? password : storedPswd,
          0, // internetConnection ? companyId : storedCompanyId,
        );

        if (internetConnection) {
          const timestamp = Date.now();
          const Logindate = new Date();

          // Format Logindate using moment
          const formattedLoginDate = moment(Logindate)
            .utcOffset('+05:30') // Set the offset for IST (India Standard Time)
            .format('YYYY-MM-DD HH:mm:ss'); // Desired format

          await saveUserInLocalStorageAsync(
            formattedLoginDate,
            Strings.FORMATTEDLOGINDATE,
          );
          const timestampString = timestamp.toString();

          if (res.success === true) {
            await saveUserInLocalStorageAsync(true, Strings.PREAUTH);
            await saveUserInLocalStorageAsync(
              res?.data?.tokenExpTime,
              TOKEN_EXP_TIME,
            );
            await saveUserInLocalStorageAsync(password, Strings.PASWD);
            await saveUserInLocalStorageAsync(companyId, Strings.COMPANYID2);
            //keep tech date
            await saveUserInLocalStorageAsync(
              res?.data?.viewLimit,
              Strings.VIEWLIMIT,
            );
            await saveUserInLocalStorageAsync(
              res?.data?.sponsor,
              Strings.SPONSOR,
            );
            await saveUserInLocalStorageAsync(
              res?.data?.techid,
              Strings.TECH_ID,
            );
            await saveLoginTimeStampAsync(
              timestampString,
              Strings.LOGIN_TIME_STAMP,
            );
            setisvalid(false);
            const jsonValue = res.data.techcode;
            await saveUserInLocalStorageAsync(isChecked, Strings.ISCHECKED);
            await saveUserInLocalStorageAsync(jsonValue, Strings.EMPID);
            await createTable();
            clearTextInputs();
          } else {
            setisvalid(true);
            seterrTxt(res.reason);
          }
        } else {
          if (res.user_name === storedUser && password === storedPswd) {
            SubNavigation({
              to: 'PinLogin',
              params: username,
              navigation: navigation,
            });
          } else {
            setisvalid(true);
            seterrTxt('Invalid credentials');
          }
        }
      } catch (error) {
        console.error('Login error:', error);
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
        <LoginHeader />
        <View style={LoginStyles.container}>
          <View style={LoginStyles.bodyContainer}>
            <View style={LoginStyles.Welcome_view}>
              <CustomText
                txtStyle={LoginStyles.welcomeText(fontSize)}
                text={Strings.WELCOME}
              />
              <CustomText
                txtStyle={LoginStyles.signintocontinue(fontSize)}
                text={Strings.SIGININTOCONTINUE}
              />
            </View>
            <View />
            {isvalid === true &&
            // companyId.length === 0 ||
            (username.length === 0 || password.length === 0) ? (
              <View style={LoginStyles.errorTextView}>
                <CustomText
                  txtStyle={LoginStyles.errorText(fontSize)}
                  text={Strings.PLEASEENTERVALIDCREDENTIALS}
                />
              </View>
            ) : (
              <View style={LoginStyles.errorTextView}>
                <CustomText
                  txtStyle={LoginStyles.errorText(fontSize)}
                  text={errTxt}
                />
              </View>
            )}
            <View>
              <View style={LoginStyles.inputContainer}>
                <View style={LoginStyles.inputContainerShadow}>
                  {/* <CustomTextInput
                    style={LoginStyles.customTIstyle(fontSize)}
                    placeholder={Strings.COMPANYID}
                    isCompanyIcon={true}
                    value={companyId}
                    inputStyle={LoginStyles.inputStyle(fontSize)}
                    onChangeText={text => {
                      setCompanyId(text);
                      setisvalid(false);
                    }}
                    imageurl={require(CompanyImg)}
                  /> */}
                  <CustomTextInput
                    style={LoginStyles.customTIstyle(fontSize)}
                    placeholder={Strings.USERNAMEEMAIL}
                    value={username}
                    isUserIcon={true}
                    inputStyle={LoginStyles.inputStyle(fontSize)}
                    onChangeText={text => {
                      setUsername(text);
                      setisvalid(false);
                    }}
                    imageurl={require('../../assets/Images/User_main_fill.png')}
                  />

                  <CustomTextInput
                    style={LoginStyles.customTIPswdstyle(orientation, fontSize)}
                    placeholder={Strings.PASSWORD}
                    value={password}
                    inputStyle={LoginStyles.inputStyle(fontSize)}
                    onChangeText={text => {
                      setPassword(text);
                      setisvalid(false);
                    }}
                    imageurl={require('../../assets/Images/lock1.png')}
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
                    textStyle={LoginStyles.buttonText(fontSize)}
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

              <View
                style={LoginStyles.pinforgot(orientation, usePasswordLogin)}>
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
                          to: ENTERPIN,
                          params: '',
                          navigation: navigation,
                        });
                      }}>
                      <CustomText
                        txtStyle={LoginStyles.pin(fontSize)}
                        text={Strings.PINLOGIN}
                      />
                    </TouchableOpacity>
                  </View>
                )}

                <TouchableOpacity
                  onPress={() => {
                    try {
                      SubNavigation({
                        to: FORGET_PASSWORD,
                        params: '',
                        navigation: navigation,
                      });
                    } catch (error) {
                      console.error('Navigation error:', error); // Logs the error for debugging purposes
                    }
                  }}>
                  <CustomText
                    txtStyle={LoginStyles.fogotpasTxt(fontSize)}
                    text={Strings.FORGOTPASSWORD}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={LoginStyles.copyrightView}>
              <CustomText
                txtStyle={LoginStyles.copyright(fontSize)}
                text={Strings.COPYRIGHT}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScrollView>
  );
};

export default Login;
